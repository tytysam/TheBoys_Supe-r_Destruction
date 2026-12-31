// =======================================================================================
//  HUD: everything on screen except the dialog box: sprites, HP/SP bars, the enemy +
//  intel panel, the turn-order strip, and the command menu (moves / target picker).
//  The HUD keeps its own copy of HP/SP/KO so it can animate event by event, even though
//  the engine state has already jumped to the end of the turn.
// =======================================================================================

import { BALANCE } from "../data/balance.js";
import { ENEMY, turnOrder } from "../engine/battle.js";
import { createPopup } from "./popup.js";

const $ = (id) => document.getElementById(id);
const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

export function createHud() {
  const units = new Map(); // id -> { name, short, hp, maxHp, sp, maxSp, ko, sprite, row }
  const popup = createPopup(); // explains the nameplate's badges on hover / focus / tap
  let supeName = "";
  let intel = null; // what Hughie has found out (null until he does)
  let hint = null; // this Supe's hint line
  let hintsOn = false;
  let shownMoves = null; // the move menu on screen, so toggling Hints can redraw it (★ on/off)
  let order = []; // unit ids in turn order (the enemy included)

  const commandList = $("command-list");
  const commandHelp = $("command-help");
  const commandTitle = $("command-title");
  const commandBack = $("command-back");

  // -------------------------------------------------------------------------------------
  //  BUILD
  // -------------------------------------------------------------------------------------

  function build(state, { floorCount } = {}) {
    units.clear();
    order = turnOrder(state);
    const supe = state.enemy.def;
    supeName = state.enemy.name;
    popup.hide();

    // This floor's look: background art + a recolor (sprites aren't affected)
    const field = $("battlefield");
    // (absolute URL: a relative one inside a CSS variable resolves against css/, not the page)
    const art = new URL(supe.background.image, document.baseURI).href;
    field.style.setProperty("--bg-image", `url("${art}")`);
    field.style.setProperty("--bg-filter", supe.background.filter);
    field.dataset.floor = supe.floor;

    // Enemy sprite + panel
    const enemySide = $("enemy-side");
    enemySide.replaceChildren();
    const enemySprite = makeSprite(ENEMY, state.enemy.def.sprite, state.enemy.name);
    enemySprite.classList.add("enemy-sprite", `supe-${state.enemy.def.id}`);
    enemySide.append(enemySprite);
    $("enemy-name").textContent = state.enemy.name.toUpperCase();
    $("floor-number").textContent = floorCount ? `${supe.floor} / ${floorCount}` : supe.floor;

    const badges = $("enemy-badges");
    badges.replaceChildren();
    if (state.enemy.armor < 1) {
      const badge = makeBadge("armored", "ARMORED");
      popup.attach(badge, `Takes ${Math.round(state.enemy.armor * 100)}% damage from normal attacks`);
      badges.append(badge);
    }
    hint = supe.hint ?? null;
    setIntel(null);
    setPlan(null);

    // A gauge some Supes have (A-Train's heart rate)
    const meter = $("enemy-meter");
    meter.hidden = !supe.meter;
    if (supe.meter) {
      $("enemy-meter-label").textContent = supe.meter.label;
      setMeter(state.enemy.meter, supe.meter.max);
    }

    units.set(ENEMY, {
      name: state.enemy.name,
      short: state.enemy.name,
      hp: state.enemy.hp,
      maxHp: state.enemy.maxHp,
      ko: false,
      sprite: enemySprite,
      hpBar: $("enemy-hp-bar"),
      hpText: $("enemy-hp-text"),
    });

    // Party sprites + rows
    const partySide = $("party-side");
    const partyPanel = $("party-panel");
    partySide.replaceChildren();
    partyPanel.replaceChildren();
    for (const member of state.party) {
      const sprite = makeSprite(member.id, member.def.sprite, member.name);
      partySide.append(sprite);

      const row = el("div", member.ally ? "party-row ally" : "party-row");
      row.dataset.unit = member.id;
      const name = el("span", "party-name", member.short.toUpperCase());
      const hp = makeStat("HP");
      // Allies don't use SP: they act on their own
      const sp = member.ally ? null : makeStat("SP", "sp-bar");
      const tag = el("span", "ally-tag", "ALLY · AUTO");
      tag.title = "Allies pick their own moves after The Boys act";
      row.append(name, hp.wrap, sp ? sp.wrap : tag);
      partyPanel.append(row);
      if (member.ally) sprite.classList.add("ally");

      units.set(member.id, {
        name: member.name,
        short: member.short,
        hp: member.hp,
        maxHp: member.maxHp,
        sp: member.sp,
        maxSp: member.maxSp,
        ko: member.hp <= 0,
        sprite,
        row,
        hpBar: hp.bar,
        hpText: hp.text,
        spBar: sp?.bar,
        spText: sp?.text,
      });
    }

    // Turn order strip
    const strip = $("turn-strip");
    strip.replaceChildren();
    for (const id of order) {
      const chip = el("li", "turn-chip", units.get(id).short.toUpperCase());
      chip.dataset.unit = id;
      if (id === ENEMY) chip.classList.add("enemy");
      if (state.party.find((m) => m.id === id)?.ally) chip.classList.add("ally");
      strip.append(chip);
    }
    partySide.classList.toggle("crowded", state.party.length > 4);

    for (const [id, unit] of units) {
      paintHp(id);
      if (unit.maxSp) paintSp(id);
      setKO(id, unit.ko);
    }
  }

  // A button, so it can be focused and tapped for its popup
  function makeBadge(kind, label) {
    const badge = el("button", `badge ${kind}`, label);
    badge.type = "button";
    return badge;
  }

  function makeSprite(id, src, name) {
    const sprite = el("div", "sprite");
    sprite.dataset.unit = id;
    const img = el("img");
    img.src = src;
    img.alt = name;
    sprite.append(img, el("div", "floaters"));
    return sprite;
  }

  function makeStat(label, extra = "") {
    const wrap = el("div", "stat");
    const bar = el("div", `bar ${extra}`);
    bar.append(el("span"));
    const text = el("span", "stat-text");
    wrap.append(el("span", "stat-label", label), bar, text);
    return { wrap, bar, text };
  }

  // -------------------------------------------------------------------------------------
  //  STATS
  // -------------------------------------------------------------------------------------

  function paintHp(id) {
    const u = units.get(id);
    const pct = u.maxHp ? u.hp / u.maxHp : 0;
    u.hpBar.firstElementChild.style.width = `${pct * 100}%`;
    u.hpBar.classList.toggle("warn", pct <= BALANCE.hpWarn && pct > BALANCE.hpDanger);
    u.hpBar.classList.toggle("danger", pct <= BALANCE.hpDanger);
    u.hpText.textContent = `${u.hp}/${u.maxHp}`;
  }

  function paintSp(id) {
    const u = units.get(id);
    u.spBar.firstElementChild.style.width = `${(u.sp / u.maxSp) * 100}%`;
    u.spText.textContent = `${u.sp}/${u.maxSp}`;
  }

  function setHp(id, hp) {
    units.get(id).hp = hp;
    paintHp(id);
  }

  function setSp(id, sp) {
    units.get(id).sp = sp;
    paintSp(id);
  }

  function setKO(id, ko) {
    const u = units.get(id);
    u.ko = ko;
    u.sprite.classList.toggle("ko", ko);
    u.row?.classList.toggle("ko", ko);
    document
      .querySelector(`.turn-chip[data-unit="${id}"]`)
      ?.classList.toggle("ko", ko);
  }

  // Floating "-55" / "+100" / "MISS" over a sprite
  function float(id, text, kind) {
    const u = units.get(id);
    const node = el("span", `floater ${kind}`, text);
    u.sprite.querySelector(".floaters").append(node);
    node.addEventListener("animationend", () => node.remove());
    if (kind === "damage") {
      u.sprite.classList.remove("hit");
      void u.sprite.offsetWidth; // restart the shake animation
      u.sprite.classList.add("hit");
    }
  }

  function setMeter(value, max) {
    const meter = $("enemy-meter");
    const pct = value / max;
    meter.querySelector(".bar > span").style.width = `${pct * 100}%`;
    meter.querySelector(".bar").classList.toggle("danger", pct > 0.75);
    $("enemy-meter-text").textContent = `${value}`;
    meter.style.setProperty("--beat", `${Math.max(0.25, 60 / value)}s`); // pulses at the BPM
    meter.classList.remove("jump");
    void meter.offsetWidth;
    meter.classList.add("jump");
  }

  // Status effects from the tactical moves: badges on the Supe, a marker on a taunting Boy
  const STATUS = {
    exposed: {
      label: ({ rounds }) => `EXPOSED ${rounds}`,
      popup: ({ amount }) => `Takes ${Math.round((1 + amount) * 100)}% damage from attacks`,
    },
    stunned: {
      label: () => "STUNNED",
      popup: () => "Supes cannot act when stunned. Wears off after this round.",
    },
    bugged: {
      label: () => "BUGGED",
      popup: () => `Reveal ${supeName}'s next action. Just hope they don't find the bug...`,
    },
  };

  function setStatus(target, status, on, info = {}) {
    if (target !== ENEMY) {
      const u = units.get(target);
      u.row?.classList.toggle(status === "taunt" ? "taunting" : status, on);
      if (u.row) u.row.title = on && status === "taunt" ? `${u.short} is drawing the Supe's fire` : "";
      u.sprite.classList.toggle(status === "taunt" ? "taunting" : status, on);
      return;
    }
    const badges = $("enemy-badges");
    let badge = badges.querySelector(`[data-status="${status}"]`);
    if (!on) {
      if (badge) popup.hide(badge);
      return badge?.remove();
    }
    if (!badge) {
      badge = makeBadge(status);
      badge.dataset.status = status;
      badges.append(badge);
    }
    badge.textContent = STATUS[status].label(info);
    popup.attach(badge, STATUS[status].popup(info));
  }

  // The Supe's next move, once Hughie has bugged the room
  const PLAN_HINT = {
    attack: "Single-Target",
    attackAll: "Multi-Target",
    execute: "Insta-Kill!",
    heal: "Self-Heal",
    dose: "Shooting-Up",
  };

  // Hidden until the room is bugged
  function setPlan(move) {
    $("next-row").hidden = !move;
    const text = $("next-text");
    text.textContent = move ? `${move.name} · ${PLAN_HINT[move.kind] ?? ""}` : "";
    text.classList.toggle("known", Boolean(move));
    text.classList.toggle("danger", move?.kind === "execute");
  }

  function setHints(on) {
    hintsOn = on;
    paintIntel();
    // redraw the move menu (★ on or off), keeping keyboard focus on the same row
    if (shownMoves) {
      const buttons = [...commandList.querySelectorAll("button")];
      const focused = buttons.indexOf(document.activeElement);
      showMoves(...shownMoves);
      if (focused >= 0) commandList.querySelectorAll("button")[focused]?.focus();
    }
  }

  // The INTEL row shows real intel; failing that, the hint (if Hints is on); otherwise hides
  function paintIntel() {
    const showHint = !intel && hintsOn && hint;
    $("intel-row").hidden = !intel && !showHint;
    $("intel-row").classList.toggle("hint", Boolean(showHint));
    const label = $("intel-label");
    label.textContent = showHint ? "HINT" : "INTEL";
    label.disabled = !intel; // only real intel has a popup
    popup.attach(label, `Insider info about ${supeName}'s weaknesses.`);
    if (!intel) {
      label.removeAttribute("aria-label");
      popup.hide(label);
    }
    const text = $("intel-text");
    text.textContent = intel ?? (showHint ? hint : "");
    text.classList.toggle("known", Boolean(intel));
  }

  function setIntel(summary) {
    intel = summary ?? null;
    paintIntel();
    if (summary) {
      const panel = $("enemy-panel");
      panel.classList.remove("intel-flash");
      void panel.offsetWidth;
      panel.classList.add("intel-flash");
    }
  }

  // -------------------------------------------------------------------------------------
  //  TURNS
  // -------------------------------------------------------------------------------------

  function setActive(actorId) {
    for (const [id, u] of units) {
      const active = id === actorId;
      u.sprite.classList.toggle("active", active);
      u.row?.classList.toggle("active", active);
    }
    // Turn strip: everyone before the actor has gone this round
    const idx = order.indexOf(actorId);
    for (const chip of document.querySelectorAll(".turn-chip")) {
      const chipIdx = order.indexOf(chip.dataset.unit);
      chip.classList.toggle("active", chipIdx === idx);
      chip.classList.toggle("done", chipIdx < idx);
    }
  }

  // -------------------------------------------------------------------------------------
  //  COMMAND MENU
  // -------------------------------------------------------------------------------------

  function lockMenu(title = "") {
    shownMoves = null;
    commandTitle.textContent = title;
    commandBack.hidden = true;
    commandList.replaceChildren();
    commandHelp.textContent = "";
    $("command-panel").classList.add("locked");
  }

  function menuButton(label, meta, { disabled = false, extraClass = "" } = {}) {
    const btn = el("button", `command ${extraClass}`);
    btn.type = "button";
    btn.setAttribute("role", "menuitem");
    if (disabled) btn.setAttribute("aria-disabled", "true");
    btn.append(el("span", "command-name", label));
    if (meta) btn.append(el("span", "command-meta", meta));
    return btn;
  }

  function wireHelp(btn, text) {
    const show = () => {
      commandHelp.textContent = text;
    };
    btn.addEventListener("mouseenter", show);
    btn.addEventListener("focus", show);
  }

  function showMoves(actor, moves, onPick) {
    shownMoves = [actor, moves, onPick];
    $("command-panel").classList.remove("locked");
    commandTitle.textContent = `${actor.short.toUpperCase()}'S TURN`;
    commandBack.hidden = true;
    commandList.replaceChildren();

    moves.forEach((move, i) => {
      const btn = menuButton(
        `${i + 1}. ${move.name}`,
        move.cost ? `${move.cost} SP` : "FREE",
        {
          disabled: !move.available,
          extraClass: [move.exploit && hintsOn && "exploit", move.kind === "rest" && "rest"]
            .filter(Boolean)
            .join(" "),
        }
      );
      // the ★ marks a move that hits a known weakness: a hint, so only with Hints on
      if (move.exploit && hintsOn) {
        const name = btn.firstElementChild;
        name.replaceChildren(`${i + 1}. `, el("span", "star", "★"), move.name);
      }
      wireHelp(btn, describeMove(move, { hints: hintsOn }));
      btn.addEventListener("click", () => {
        if (!move.available) {
          commandHelp.textContent = move.reason;
          btn.classList.remove("nope");
          void btn.offsetWidth;
          btn.classList.add("nope");
          return;
        }
        onPick(move);
      });
      commandList.append(btn);
    });

    focusFirst();
  }

  function showTargets(move, targets, onPick, onBack) {
    shownMoves = null;
    commandTitle.textContent = `${move.name.toUpperCase()}: WHO?`;
    commandList.replaceChildren();
    targets.forEach((t, i) => {
      const btn = menuButton(`${i + 1}. ${t.short}`, `HP ${t.hp}/${t.maxHp}`);
      wireHelp(
        btn,
        move.kind === "revive"
          ? `Bring ${t.name} back into the fight.`
          : `Heal ${t.name} for up to ${move.power} HP.`
      );
      btn.addEventListener("click", () => onPick(t));
      commandList.append(btn);
    });
    // Back lives in the panel header so the list never needs a 5th row
    commandBack.hidden = false;
    commandBack.onclick = onBack;
    focusFirst();
  }

  function focusFirst() {
    const first =
      commandList.querySelector("button:not([aria-disabled])") ??
      commandList.querySelector("button");
    first?.focus({ preventScroll: true });
  }

  return {
    build,
    setHp,
    setSp,
    setKO,
    float,
    setIntel,
    setStatus,
    setPlan,
    setHints,
    setMeter,
    setActive,
    lockMenu,
    showMoves,
    showTargets,
    unit: (id) => units.get(id),
  };
}

// Help-line text for a move: what it does, how hard, how likely, how much
export function describeMove(move, { hints = true } = {}) {
  const hit =
    move.kind === "rest" || move.kind === "taunt"
      ? "Always Works"
      : move.kind === "stun"
        ? `${Math.round(move.stunChance * 100)}% chance vs this Supe`
        : `${Math.round(move.hitChance * 100)}% Hit`;
  const vsArmor =
    move.armoredPower !== null && move.armoredPower !== move.power
      ? ` (${move.armoredPower} right now)`
      : "";

  const effects = {
    attack: `${move.power * move.multiplier} dmg${vsArmor}`,
    invent: `Without intel: ${move.power} dmg${vsArmor}`,
    scout: `Reveals a weakness · ${move.armoredPower} dmg`,
    heal: `Heals ${move.power} HP · one teammate`,
    healAll: `Heals ${move.power} HP · whole team`,
    revive: `Revives a KO'd teammate at ${Math.round(BALANCE.revivePercent * 100)}% HP`,
    talk: `Risky: ${move.power} self-damage if it goes badly`,
    rest: `+${move.power} SP · Ends Turn`,
    expose: `Supe takes +${Math.round((move.amount ?? 0) * 100)}% damage for ${move.rounds} rounds`,
    taunt: "All single-target attacks target him until his next turn",
    bug: "Reveals the Supe's next move until the bug is found",
    stun: "The Supe skips its next turn",
  };

  const lines = [];
  if (hints && move.exploit && move.multiplier > 1)
    lines.push(`★ WEAKNESS KNOWN. Does ×${move.multiplier} damage to this Supe!`);
  else if (hints && move.exploit) lines.push("★ WEAKNESS KNOWN. This could change everything.");
  lines.push(move.desc);
  lines.push(`${effects[move.kind]} · ${hit} · ${move.cost ? `${move.cost} SP` : "Free"}`);
  if (!move.available) lines.push(`✖ ${move.reason}`);
  return lines.join("\n");
}
