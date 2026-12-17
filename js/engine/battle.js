// =======================================================================================
//  BATTLE ENGINE
//  Pure game logic: no DOM, no timers. The UI asks the engine what's possible
//  (getMoves / getTargets), tells it what the player picked (performMove), and gets back a
//  list of events to animate in order.
//
//  Turn flow: each living member of The Boys acts once (party order), then the Supe acts,
//  then everyone regains a little SP and the next round starts.
//
//  Events (in the order they should be shown):
//    { type: "turnStart", actor: boyId | "enemy", round }
//    { type: "sp",      target, amount, sp }          SP spent (negative) or regained
//    { type: "damage",  target, amount, hp }          target = boyId | "enemy"
//    { type: "heal",    target, amount, hp }
//    { type: "miss",    target }
//    { type: "ko",      target }
//    { type: "revive",  target, amount, hp }
//    { type: "intel",   stage, summary }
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

// ---------------------------------------------------------------------------------------
//  SETUP
// ---------------------------------------------------------------------------------------

export function createBattle({ boys, supe, rng = Math.random }) {
  const party = boys.map((def) => ({
    id: def.id,
    def,
    name: def.name,
    short: def.short,
    hp: def.hp,
    maxHp: def.hp,
    sp: def.sp,
    maxSp: def.sp,
    accuracy: def.accuracy,
  }));

  const enemy = {
    id: ENEMY,
    def: supe,
    name: supe.name,
    hp: supe.hp,
    maxHp: supe.hp,
    armor: supe.armor ?? 1,
  };

  return {
    party,
    enemy,
    rng,
    round: 1,
    activeIndex: 0,
    phase: "player", // "player" | "over"
    intelStage: 0,
    armorNoted: false,
    outcome: null, // null | "win" | "loss"
    stats: {
      damageDealt: 0,
      damageTaken: 0,
      healed: 0,
      secretKill: false,
    },
  };
}

// Events that open the battle (whose turn it is first)
export function startBattle(state) {
  state.activeIndex = nextLivingIndex(state, -1);
  return [{ type: "turnStart", actor: getActive(state).id, round: state.round }];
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
    return {
      ...move,
      available: reason === null,
      reason,
      needsTarget: TARGETED.has(move.kind),
      exploit: Boolean(findExploit(state, move.id)),
      hitChance: actor.accuracy,
      armoredPower: OFFENSIVE.has(move.kind)
        ? armored(state, move.power)
        : null,
    };
  });
}

// Valid targets for a targeted move (heal: living + hurt, revive: KO'd)
export function getTargets(state, moveId) {
  const move = findMove(state, moveId);
  if (!move) return [];
  if (move.kind === "heal") return state.party.filter(hurt);
  if (move.kind === "revive") return state.party.filter((m) => !alive(m));
  return [];
}

// The weakness a move would trigger right now, if any
export function findExploit(state, moveId) {
  return (state.enemy.def.weaknesses ?? []).find(
    (w) => w.moveId === moveId && state.intelStage >= (w.intel ?? 0)
  );
}

export const intelSummary = (state) =>
  state.intelStage > 0
    ? state.enemy.def.intel[state.intelStage - 1].summary
    : null;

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
  if (weakness) {
    if (weakness.effect === "instantWin") {
      state.stats.secretKill = true;
      dealDamage(state, enemy, enemy.hp, events);
      events.push({ type: "message", text: fmt(weakness.text, vars) });
    } else {
      dealDamage(state, enemy, weakness.damage, events);
      events.push({ type: "message", text: fmt(weakness.text, { ...vars, amount: weakness.damage }) });
    }
    return;
  }

  switch (move.kind) {
    case "attack":
    case "invent": {
      const amount = armored(state, move.power);
      dealDamage(state, enemy, amount, events);
      events.push({ type: "message", text: fmt(move.text.hit, { ...vars, amount }) });
      noteArmor(state, events);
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

  if (state.rng() >= move.accuracy) {
    const missTarget = move.kind === "heal" ? ENEMY : null;
    if (missTarget) events.push({ type: "miss", target: missTarget });
    if (move.text.miss) events.push({ type: "message", text: move.text.miss });
    return;
  }

  switch (move.kind) {
    case "attack": {
      const target = living[Math.floor(state.rng() * living.length)];
      dealDamage(state, target, move.power, events);
      events.push({ type: "message", text: fmt(move.text.hit, { target: target.name, amount: move.power }) });
      return;
    }
    case "attackAll": {
      for (const target of living) dealDamage(state, target, move.power, events);
      events.push({ type: "message", text: fmt(move.text.hit, { amount: move.power }) });
      return;
    }
    case "heal": {
      const amount = healUnit(state, enemy, move.power, events);
      const full = enemy.hp === enemy.maxHp;
      events.push({ type: "message", text: fmt(full ? move.text.full : move.text.hit, { amount }) });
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
    if (alive(state.party[i])) return i;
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

  // Everyone's gone: the Supe's turn
  enemyTurn(state, events);
  if (checkOutcome(state, events)) return;

  // End of round: catch your breath
  for (const member of state.party.filter(alive)) {
    const gained = Math.min(BALANCE.spRegenPerRound, member.maxSp - member.sp);
    if (gained > 0) {
      member.sp += gained;
      events.push({ type: "sp", target: member.id, amount: gained, sp: member.sp });
    }
  }
  state.round += 1;
  state.activeIndex = nextLivingIndex(state, -1);
  events.push({ type: "turnStart", actor: getActive(state).id, round: state.round });
}

// Returns true (and emits exactly one win/loss event) once the battle is decided
function checkOutcome(state, events) {
  if (state.outcome) return true;
  if (!alive(state.enemy)) {
    state.outcome = "win";
    events.push({ type: "win", how: state.stats.secretKill ? "secret" : "ko" });
  } else if (!state.party.some(alive)) {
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

// Damage after the enemy's armor (always at least 1)
function armored(state, power) {
  return Math.max(1, Math.round(power * state.enemy.armor));
}

function noteArmor(state, events) {
  if (state.enemy.armor < 1 && !state.armorNoted && state.enemy.def.armorNote) {
    state.armorNoted = true;
    events.push({ type: "message", text: state.enemy.def.armorNote });
  }
}

function dealDamage(state, unit, amount, events) {
  const dealt = Math.min(unit.hp, amount);
  unit.hp -= dealt;
  if (unit.id === ENEMY) state.stats.damageDealt += dealt;
  else state.stats.damageTaken += dealt;
  events.push({ type: "damage", target: unit.id, amount: dealt, hp: unit.hp });
  if (unit.hp === 0) events.push({ type: "ko", target: unit.id });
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
