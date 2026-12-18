// =======================================================================================
//  BATTLE ENGINE
//  Pure game logic: no DOM, no timers. The UI asks the engine what's possible
//  (getMoves / getTargets), tells it what the player picked (performMove), and gets back a
//  list of events to animate in order.
//
//  Turn flow: each living member of The Boys acts once (party order), then any allies act
//  on their own, then the Supe acts, then everyone regains a little SP and the next round
//  starts. A Supe with `actsFirst` (A-Train) moves at the START of every round instead.
//
//  Events (in the order they should be shown):
//    { type: "turnStart", actor: unitId | "enemy", round }
//    { type: "sp",      target, amount, sp }          SP spent (negative) or regained
//    { type: "damage",  target, amount, hp }          target = unitId | "enemy"
//    { type: "heal",    target, amount, hp }
//    { type: "miss",    target }
//    { type: "ko",      target }
//    { type: "revive",  target, amount, hp }
//    { type: "intel",   stage, summary }
//    { type: "meter",   value, max }                  e.g. A-Train's heart rate
//    { type: "message", text }                        effects come BEFORE their message
//    { type: "win",     how: "ko" | "secret" }
//    { type: "loss" }
// =======================================================================================

import { BALANCE } from "../data/balance.js";

export const ENEMY = "enemy";

// Everyone can always do this, so a Boy who's out of SP is never stuck
export const CATCH_BREATH = {
  id: "catchBreath",
  name: "Catch Breath",
  cost: 0,
  kind: "rest",
  power: BALANCE.catchBreathSp,
  desc: "Skip this turn to recover SP.",
  text: { hit: "{actor} caught their breath. +{amount} SP." },
};

const OFFENSIVE = new Set(["attack", "scout", "talk", "invent"]);
const TARGETED = new Set(["heal", "revive"]);

export const fmt = (template = "", vars = {}) =>
  template.replace(/\{(\w+)\}/g, (_, key) => vars[key] ?? "");

const alive = (unit) => unit.hp > 0;
const hurt = (unit) => alive(unit) && unit.hp < unit.maxHp;
const isBoy = (unit) => !unit.ally;

// ---------------------------------------------------------------------------------------
//  SETUP
// ---------------------------------------------------------------------------------------

// `allies` fight alongside The Boys on their own (Starlight, once she's on your side).
// `carry` = { [unitId]: { hp, sp } } carries the team's condition in from the last floor.
export function createBattle({ boys, supe, allies = [], carry = {}, rng = Math.random }) {
  const member = (def, ally) => {
    const kept = carry[def.id] ?? {};
    return {
      id: def.id,
      def,
      ally,
      name: def.name,
      short: def.short,
      hp: clamp(kept.hp ?? def.hp, 0, def.hp),
      maxHp: def.hp,
      sp: ally ? 0 : clamp(kept.sp ?? def.sp, 0, def.sp),
      maxSp: ally ? 0 : def.sp,
      accuracy: def.accuracy,
      cooldown: 0, // allies: rounds until their big move is ready again
    };
  };

  const enemy = {
    id: ENEMY,
    def: supe,
    name: supe.name,
    hp: supe.hp,
    maxHp: supe.hp,
    armor: supe.armor ?? 1,
    meter: supe.meter?.start ?? null,
    powerBonus: 0,
  };

  return {
    party: [...boys.map((d) => member(d, false)), ...allies.map((d) => member(d, true))],
    enemy,
    rng,
    round: 1,
    activeIndex: 0,
    phase: "player", // "player" | "over"
    intelStage: 0,
    notes: new Set(), // one-time messages already shown (armor, "just shoot him!", ...)
    outcome: null, // null | "win" | "loss"
    recruit: null, // ally id who joins The Boys after this fight
    stats: {
      damageDealt: 0,
      damageTaken: 0,
      healed: 0,
      kos: 0, // Boys knocked out (allies don't count)
      secretKill: false, // the fight was ENDED by a weakness
      secretFound: false, // a weakness was used at all
    },
  };
}

// Events that open the battle (an acts-first Supe strikes before anyone can move)
export function startBattle(state) {
  const events = [];
  if (state.enemy.def.actsFirst) {
    enemyTurn(state, events);
    if (checkOutcome(state, events)) return events;
  }
  state.activeIndex = nextLivingIndex(state, -1);
  events.push({ type: "turnStart", actor: getActive(state).id, round: state.round });
  return events;
}

// ---------------------------------------------------------------------------------------
//  QUERIES (used by the UI)
// ---------------------------------------------------------------------------------------

export const getUnit = (state, id) =>
  id === ENEMY ? state.enemy : state.party.find((m) => m.id === id);

export function getActive(state) {
  if (state.phase !== "player") return null;
  return state.party[state.activeIndex] ?? null;
}

// Who acts in what order each round (for the turn strip)
export function turnOrder(state) {
  const boys = state.party.filter(isBoy).map((m) => m.id);
  const allies = state.party.filter((m) => m.ally).map((m) => m.id);
  return state.enemy.def.actsFirst
    ? [ENEMY, ...boys, ...allies]
    : [...boys, ...allies, ENEMY];
}

// Every move for the active Boy, annotated with whether it can be used right now.
export function getMoves(state) {
  const actor = getActive(state);
  if (!actor) return [];
  return movesOf(actor).map((move) => {
    let reason = null;
    if (actor.sp < move.cost) reason = `Not enough SP (needs ${move.cost}).`;
    else if (TARGETED.has(move.kind) && getTargets(state, move.id).length === 0)
      reason = move.text.unavailable ?? "No valid targets.";
    else if (move.kind === "healAll" && !state.party.some(hurt))
      reason = move.text.unavailable ?? "Everyone is already at full health.";
    const exploit = findExploit(state, move.id);
    return {
      ...move,
      available: reason === null,
      reason,
      needsTarget: TARGETED.has(move.kind),
      exploit: Boolean(exploit),
      multiplier: exploit?.effect === "multiplier" ? exploit.multiplier : 1,
      hitChance: actor.accuracy,
      armoredPower: OFFENSIVE.has(move.kind) ? armored(state, move.power) : null,
    };
  });
}

// Valid targets for a targeted move (heal: living + hurt, revive: KO'd). Allies count.
export function getTargets(state, moveId) {
  const move = findMove(state, moveId);
  if (!move) return [];
  if (move.kind === "heal") return state.party.filter(hurt);
  if (move.kind === "revive") return state.party.filter((m) => !alive(m));
  return [];
}

// The weakness a move would trigger right now, if any.
// A weakness lists one `moveId` or several `moveIds`, and needs `intel` scouts first.
export function findExploit(state, moveId) {
  return (state.enemy.def.weaknesses ?? []).find(
    (w) =>
      (w.moveIds ?? [w.moveId]).includes(moveId) && state.intelStage >= (w.intel ?? 0)
  );
}

export const intelSummary = (state) =>
  state.intelStage > 0 ? state.enemy.def.intel[state.intelStage - 1].summary : null;

// ---------------------------------------------------------------------------------------
//  PLAYER ACTION
// ---------------------------------------------------------------------------------------

export function performMove(state, moveId, targetId = null) {
  const actor = getActive(state);
  if (!actor) throw new Error("It isn't a player's turn.");
  const move = getMoves(state).find((m) => m.id === moveId);
  if (!move) throw new Error(`${actor.name} doesn't know ${moveId}.`);
  if (!move.available) throw new Error(move.reason);

  let target = null;
  if (move.needsTarget) {
    target = getTargets(state, moveId).find((t) => t.id === targetId);
    if (!target) throw new Error(`Invalid target for ${move.name}.`);
  }

  const events = [];
  const vars = { actor: actor.short, target: target?.name ?? state.enemy.name };

  // SP is spent on every attempt — a miss still costs you
  actor.sp -= move.cost;
  events.push({ type: "sp", target: actor.id, amount: -move.cost, sp: actor.sp });

  const hit = move.kind === "rest" || state.rng() < actor.accuracy;
  if (!hit) {
    events.push({ type: "miss", target: target?.id ?? (OFFENSIVE.has(move.kind) ? ENEMY : actor.id) });
    events.push({ type: "message", text: fmt(move.text.miss, vars) });
  } else {
    resolveMove(state, actor, move, target, vars, events);
  }

  if (!checkOutcome(state, events)) advanceTurn(state, events);
  return events;
}

function resolveMove(state, actor, move, target, vars, events) {
  const enemy = state.enemy;

  // Supe-specific weakness? (Translucent's insides, Starlight's soft spot, Noir's PB&J...)
  const weakness = findExploit(state, move.id);
  if (weakness && weakness.effect !== "multiplier") {
    state.stats.secretFound = true;
    if (weakness.effect === "instantWin") {
      state.stats.secretKill = true;
      dealDamage(state, enemy, enemy.hp, events);
      events.push({ type: "message", text: fmt(weakness.text, vars) });
    } else if (weakness.effect === "recruit") {
      // Talked down: the fight ends and they join The Boys
      state.stats.secretKill = true;
      state.recruit = weakness.recruit;
      events.push({ type: "message", text: fmt(weakness.text, vars) });
      enemy.hp = 0; // not beaten, just done fighting you: no damage, no KO
      if (weakness.joinText) events.push({ type: "message", text: weakness.joinText });
    } else {
      dealDamage(state, enemy, weakness.damage, events);
      events.push({ type: "message", text: fmt(weakness.text, { ...vars, amount: weakness.damage }) });
    }
    return;
  }

  switch (move.kind) {
    case "attack":
    case "invent": {
      let amount = armored(state, move.power);
      if (weakness) {
        // e.g. The Deep vs. guns: the normal move, just a lot more of it
        state.stats.secretFound = true;
        amount = Math.round(amount * weakness.multiplier);
        note(state, `weakness:${weakness.moveIds ?? weakness.moveId}`, weakness.text, events);
      }
      dealDamage(state, enemy, amount, events);
      events.push({ type: "message", text: fmt(move.text.hit, { ...vars, amount }) });
      if (enemy.armor < 1) note(state, "armor", enemy.def.armorNote, events);
      return;
    }

    case "scout": {
      const amount = armored(state, move.power);
      dealDamage(state, enemy, amount, events);
      const intel = enemy.def.intel ?? [];
      if (intel.length === 0) {
        events.push({ type: "message", text: fmt(move.text.nothing, vars) });
      } else if (state.intelStage >= intel.length) {
        events.push({ type: "message", text: fmt(move.text.exhausted, vars) });
      } else {
        state.intelStage += 1;
        const stage = intel[state.intelStage - 1];
        events.push({ type: "intel", stage: state.intelStage, summary: stage.summary });
        events.push({ type: "message", text: stage.text });
      }
      return;
    }

    case "talk": {
      dealDamage(state, actor, move.power, events);
      events.push({ type: "message", text: fmt(move.text.hit, vars) });
      return;
    }

    case "heal": {
      const amount = healUnit(state, target, move.power, events);
      const full = target.hp === target.maxHp;
      events.push({
        type: "message",
        text: fmt(full ? move.text.full : move.text.hit, { ...vars, amount }),
      });
      return;
    }

    case "healAll": {
      for (const member of state.party.filter(hurt)) {
        healUnit(state, member, move.power, events);
      }
      events.push({ type: "message", text: fmt(move.text.hit, vars) });
      return;
    }

    case "rest": {
      const amount = Math.min(move.power, actor.maxSp - actor.sp);
      actor.sp += amount;
      events.push({ type: "sp", target: actor.id, amount, sp: actor.sp });
      events.push({ type: "message", text: fmt(move.text.hit, { ...vars, amount }) });
      return;
    }

    case "revive": {
      const amount = Math.round(target.maxHp * BALANCE.revivePercent);
      target.hp = amount;
      state.stats.healed += amount;
      events.push({ type: "revive", target: target.id, amount, hp: target.hp });
      events.push({ type: "message", text: fmt(move.text.hit, { ...vars, amount }) });
      return;
    }

    default:
      throw new Error(`Unknown move kind: ${move.kind}`);
  }
}

// ---------------------------------------------------------------------------------------
//  ALLY TURN: allies pick their own move
// ---------------------------------------------------------------------------------------

function allyTurn(state, ally, events) {
  events.push({ type: "turnStart", actor: ally.id, round: state.round });
  const { attack, support } = ally.def.moves;
  const ai = ally.def.ai;
  if (ally.cooldown > 0) ally.cooldown -= 1;

  const struggling = state.party.filter(
    (m) => alive(m) && m.hp / m.maxHp < ai.supportBelow
  );
  if (support && ally.cooldown === 0 && struggling.length > 0) {
    ally.cooldown = ai.supportCooldown;
    for (const member of state.party.filter(hurt)) healUnit(state, member, support.power, events);
    events.push({ type: "message", text: fmt(support.text.hit, { amount: support.power }) });
    return;
  }

  if (state.rng() >= ally.accuracy) {
    events.push({ type: "miss", target: ENEMY });
    events.push({ type: "message", text: attack.text.miss });
    return;
  }
  const amount = armored(state, attack.power);
  dealDamage(state, state.enemy, amount, events);
  events.push({ type: "message", text: fmt(attack.text.hit, { amount }) });
}

// ---------------------------------------------------------------------------------------
//  ENEMY TURN
// ---------------------------------------------------------------------------------------

function enemyTurn(state, events) {
  const enemy = state.enemy;
  events.push({ type: "turnStart", actor: ENEMY, round: state.round });

  // Don't waste a turn healing at full HP
  const options = enemy.def.moves.filter(
    (m) => m.kind !== "heal" || enemy.hp < enemy.maxHp
  );
  const move = weightedPick(options, state.rng);
  const living = state.party.filter(alive);
  const power = move.power + (move.kind === "attack" || move.kind === "attackAll" ? enemy.powerBonus : 0);

  if (state.rng() >= move.accuracy) {
    if (move.kind === "heal") events.push({ type: "miss", target: ENEMY });
    if (move.text.miss) events.push({ type: "message", text: move.text.miss });
    return;
  }

  switch (move.kind) {
    case "attack": {
      const target = pickTarget(living, state.rng);
      dealDamage(state, target, power, events);
      events.push({ type: "message", text: fmt(move.text.hit, { target: target.name, amount: power }) });
      return;
    }
    case "attackAll": {
      for (const target of living) dealDamage(state, target, power, events);
      events.push({ type: "message", text: fmt(move.text.hit, { amount: power }) });
      return;
    }
    case "execute": {
      // Homelander's Heat Vision: whoever it hits is out, no matter their HP
      const target = pickTarget(living, state.rng);
      dealDamage(state, target, target.hp, events);
      events.push({ type: "message", text: fmt(move.text.hit, { target: target.name }) });
      return;
    }
    case "heal": {
      const amount = healUnit(state, enemy, move.power, events);
      const full = enemy.hp === enemy.maxHp;
      events.push({ type: "message", text: fmt(full ? move.text.full : move.text.hit, { amount }) });
      return;
    }
    case "dose": {
      // A-Train's Compound-V: heals, hits harder... and pushes his heart closer to the edge
      const meter = enemy.def.meter;
      enemy.meter = Math.min(meter.max, enemy.meter + meter.perDose);
      enemy.powerBonus += move.powerBonus ?? 0;
      const amount = move.power ? healUnit(state, enemy, move.power, events) : 0;
      events.push({ type: "meter", value: enemy.meter, max: meter.max });
      if (enemy.meter >= meter.max) {
        state.stats.secretKill = true;
        state.stats.secretFound = true;
        events.push({ type: "message", text: meter.burstText });
        dealDamage(state, enemy, enemy.hp, events);
        return;
      }
      events.push({
        type: "message",
        text: fmt(move.text.hit, { amount, value: enemy.meter, bonus: enemy.powerBonus }),
      });
      return;
    }
    default:
      throw new Error(`Unknown enemy move kind: ${move.kind}`);
  }
}

// ---------------------------------------------------------------------------------------
//  TURN ORDER
// ---------------------------------------------------------------------------------------

function nextLivingIndex(state, from) {
  for (let i = from + 1; i < state.party.length; i++) {
    const m = state.party[i];
    if (isBoy(m) && alive(m)) return i;
  }
  return -1;
}

function advanceTurn(state, events) {
  const next = nextLivingIndex(state, state.activeIndex);
  if (next !== -1) {
    state.activeIndex = next;
    events.push({ type: "turnStart", actor: state.party[next].id, round: state.round });
    return;
  }

  // The Boys are done: allies act on their own
  for (const ally of state.party.filter((m) => m.ally && alive(m))) {
    allyTurn(state, ally, events);
    if (checkOutcome(state, events)) return;
  }

  // Then the Supe (unless they already went at the top of the round)
  if (!state.enemy.def.actsFirst) {
    enemyTurn(state, events);
    if (checkOutcome(state, events)) return;
  }

  // End of round: catch your breath
  for (const member of state.party.filter((m) => isBoy(m) && alive(m))) {
    const gained = Math.min(BALANCE.spRegenPerRound, member.maxSp - member.sp);
    if (gained > 0) {
      member.sp += gained;
      events.push({ type: "sp", target: member.id, amount: gained, sp: member.sp });
    }
  }
  state.round += 1;

  if (state.enemy.def.actsFirst) {
    enemyTurn(state, events);
    if (checkOutcome(state, events)) return;
  }

  state.activeIndex = nextLivingIndex(state, -1);
  events.push({ type: "turnStart", actor: getActive(state).id, round: state.round });
}

// Returns true (and emits exactly one win/loss event) once the battle is decided.
// The fight is lost when every Boy is down, even if an ally is still standing.
function checkOutcome(state, events) {
  if (state.outcome) return true;
  if (!alive(state.enemy)) {
    state.outcome = "win";
    events.push({ type: "win", how: state.stats.secretKill ? "secret" : "ko" });
  } else if (!state.party.some((m) => isBoy(m) && alive(m))) {
    state.outcome = "loss";
    events.push({ type: "loss" });
  } else {
    return false;
  }
  state.phase = "over";
  return true;
}

// ---------------------------------------------------------------------------------------
//  HELPERS
// ---------------------------------------------------------------------------------------

function findMove(state, moveId) {
  const actor = getActive(state);
  return actor ? movesOf(actor).find((m) => m.id === moveId) : undefined;
}

const movesOf = (actor) => [...actor.def.moves, CATCH_BREATH];

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

const pickTarget = (living, rng) => living[Math.floor(rng() * living.length)];

// Damage after the enemy's armor (always at least 1)
function armored(state, power) {
  return Math.max(1, Math.round(power * state.enemy.armor));
}

// Show a message only the first time it comes up in this battle
function note(state, key, text, events) {
  if (!text || state.notes.has(key)) return;
  state.notes.add(key);
  events.push({ type: "message", text });
}

function dealDamage(state, unit, amount, events) {
  const dealt = Math.min(unit.hp, amount);
  unit.hp -= dealt;
  if (unit.id === ENEMY) state.stats.damageDealt += dealt;
  else state.stats.damageTaken += dealt;
  events.push({ type: "damage", target: unit.id, amount: dealt, hp: unit.hp });
  if (unit.hp === 0) {
    if (unit.id !== ENEMY && isBoy(unit)) state.stats.kos += 1;
    events.push({ type: "ko", target: unit.id });
  }
}

function healUnit(state, unit, amount, events) {
  const healed = Math.min(amount, unit.maxHp - unit.hp);
  unit.hp += healed;
  if (unit.id !== ENEMY) state.stats.healed += healed;
  events.push({ type: "heal", target: unit.id, amount: healed, hp: unit.hp });
  return healed;
}

function weightedPick(options, rng) {
  const total = options.reduce((sum, o) => sum + o.weight, 0);
  let roll = rng() * total;
  for (const option of options) {
    roll -= option.weight;
    if (roll < 0) return option;
  }
  return options[options.length - 1];
}
