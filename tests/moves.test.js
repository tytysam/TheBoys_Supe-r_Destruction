// The tactical moves: Case File, Come At Me, Bug the Room, Knockout Gas
import { test } from "node:test";
import assert from "node:assert/strict";

import { BOYS } from "../js/data/boys.js";
import { getSupe } from "../js/data/supes.js";
import {
  createBattle,
  startBattle,
  performMove,
  getMoves,
  getUnit,
  ENEMY,
} from "../js/engine/battle.js";

const always = (v) => () => v;
const ofType = (events, type) => events.filter((e) => e.type === type);
const setTurn = (state, id) => {
  state.activeIndex = state.party.findIndex((m) => m.id === id);
};
// rng that plays back a list of values, then repeats the last one
const sequence = (...values) => {
  let i = 0;
  return () => values[Math.min(i++, values.length - 1)];
};

const move = (over) => ({ id: "m", name: "M", weight: 1, accuracy: 1, text: { hit: "hit {target}", miss: "miss" }, ...over });
const dummy = (moves, extra = {}) => ({
  id: "dummy", floor: 99, name: "Dummy", hp: 50000, armor: 1, sprite: "",
  intel: [{ text: "intel", summary: "intel" }], weaknesses: [], moves, ...extra,
});

const battle = (supe, rng = always(0)) => {
  const state = createBattle({ boys: BOYS, supe, rng });
  startBattle(state);
  return state;
};

// Every living Boy catches their breath until the round ends
const passRound = (state) => {
  let events = [];
  const round = state.round;
  while (state.round === round && !state.outcome) events = events.concat(performMove(state, "catchBreath"));
  return events;
};

const hitFor = (state, id, moveId) => {
  setTurn(state, id);
  const events = performMove(state, moveId);
  return ofType(events, "damage").find((e) => e.target === ENEMY)?.amount;
};

// ---------------------------------------------------------------------------------------
//  CASE FILE
// ---------------------------------------------------------------------------------------

test("Case File: +30% damage for exactly 3 rounds", () => {
  const state = battle(dummy([move({ kind: "attack", power: 1 })]));
  assert.equal(hitFor(state, "butcher", "giftedMarksman"), 70);

  setTurn(state, "mm");
  const events = performMove(state, "caseFile");
  assert.deepEqual(ofType(events, "status")[0], { type: "status", target: ENEMY, status: "exposed", on: true, rounds: 3, amount: 0.3 });

  // rounds 1, 2, 3 boosted
  for (let r = 0; r < 3; r++) {
    assert.equal(hitFor(state, "butcher", "giftedMarksman"), 91, `round ${r + 1}`);
    getUnit(state, "butcher").sp = 100;
    passRound(state);
  }
  // round 4: back to normal
  assert.equal(state.fx.exposed, 0);
  assert.equal(hitFor(state, "butcher", "giftedMarksman"), 70);
});

test("Case File: recasting refreshes the duration but never stacks", () => {
  const state = battle(dummy([move({ kind: "attack", power: 1 })]));
  setTurn(state, "mm");
  performMove(state, "caseFile");
  passRound(state);
  assert.equal(state.fx.exposed, 2);
  setTurn(state, "mm");
  performMove(state, "caseFile");
  assert.equal(state.fx.exposed, 3);
  assert.equal(hitFor(state, "butcher", "giftedMarksman"), 91); // still +30%, not +60%
});

test("Case File stacks with armor and The Deep's ×2, but not with fixed weakness damage", () => {
  // Translucent: armor 0.5 → 70 × 0.5 × 1.3 = 45.5 → 46
  const t = battle(getSupe("translucent"));
  setTurn(t, "mm");
  performMove(t, "caseFile");
  assert.equal(hitFor(t, "butcher", "giftedMarksman"), 46);

  // The Deep with intel: round(70 × 1.3) × 2 = 182
  const d = battle(getSupe("theDeep"));
  d.intelStage = 1;
  setTurn(d, "mm");
  performMove(d, "caseFile");
  assert.equal(hitFor(d, "butcher", "giftedMarksman"), 182);

  // Black Noir's PB&J stays exactly 500
  const n = battle(getSupe("blackNoir"));
  n.intelStage = 1;
  setTurn(n, "mm");
  performMove(n, "caseFile");
  assert.equal(hitFor(n, "frenchie", "spontaneousInventor"), 500);
});

// ---------------------------------------------------------------------------------------
//  COME AT ME
// ---------------------------------------------------------------------------------------

test("Come At Me pulls single-target attacks, and Heat Vision, onto Butcher", () => {
  for (const kind of ["attack", "execute"]) {
    const state = battle(dummy([move({ kind, power: 50 })]));
    setTurn(state, "butcher");
    performMove(state, "comeAtMe");
    assert.equal(state.fx.taunt, "butcher");
    const events = passRound(state); // rng 0 would normally pick M.M.
    const hit = ofType(events, "damage").find((e) => e.target !== ENEMY);
    assert.equal(hit.target, "butcher", kind);
  }
});

test("Come At Me doesn't help against team-wide attacks", () => {
  const state = battle(dummy([move({ kind: "attackAll", power: 10 })]));
  setTurn(state, "butcher");
  performMove(state, "comeAtMe");
  const events = passRound(state);
  assert.equal(ofType(events, "damage").filter((e) => e.target !== ENEMY).length, 4);
});

test("Come At Me ends when Butcher's next turn starts", () => {
  const state = battle(dummy([move({ kind: "attack", power: 1 })]));
  setTurn(state, "butcher");
  performMove(state, "comeAtMe");
  const events = passRound(state); // round ends; M.M. is up; Butcher still taunting
  assert.equal(state.fx.taunt, "butcher");
  const next = performMove(state, "catchBreath"); // M.M. → Butcher's turn starts
  assert.equal(state.fx.taunt, null);
  assert.ok(ofType(next, "status").some((e) => e.status === "taunt" && !e.on));
  assert.ok(events.length > 0);
});

test("Come At Me ends early if Butcher goes down", () => {
  const state = battle(dummy([move({ kind: "attack", power: 5000 })]));
  setTurn(state, "butcher");
  performMove(state, "comeAtMe");
  passRound(state);
  assert.equal(getUnit(state, "butcher").hp, 0);
  assert.equal(state.fx.taunt, null);
});

test("Come At Me covers an acts-first Supe at the top of the next round", () => {
  const state = battle(dummy([move({ kind: "attack", power: 10 })], { actsFirst: true }));
  setTurn(state, "butcher");
  performMove(state, "comeAtMe");
  const events = passRound(state); // round ends → the Supe opens round 2
  const hits = ofType(events, "damage").filter((e) => e.target !== ENEMY);
  assert.deepEqual(hits.map((e) => e.target), ["butcher"]);
});

// ---------------------------------------------------------------------------------------
//  BUG THE ROOM
// ---------------------------------------------------------------------------------------

test("Bug the Room: the announced plan is exactly what the Supe does next", () => {
  const supe = dummy([
    move({ id: "a", name: "Jab", kind: "attack", power: 10, weight: 1 }),
    move({ id: "b", name: "Storm", kind: "attackAll", power: 10, weight: 1 }),
  ]);
  const state = battle(supe, Math.random);
  setTurn(state, "hughie");
  getUnit(state, "hughie").accuracy = 1;
  const events = performMove(state, "bugTheRoom");
  let plan = ofType(events, "plan")[0].move;

  for (let round = 0; round < 12 && !state.outcome; round++) {
    const turn = passRound(state);
    const victims = ofType(turn, "damage").filter((e) => e.target !== ENEMY).length;
    const missed = ofType(turn, "message").some((e) => e.text === "miss");
    if (!missed) assert.equal(victims, plan.name === "Storm" ? 4 : 1);
    plan = ofType(turn, "plan").at(-1).move; // and the next one is announced
    if (!plan) break; // ...unless the Supe just found the bug
  }
});

test("Bug the Room can't be planted while one is already listening", () => {
  const state = battle(dummy([move({ kind: "attack", power: 1 })]));
  setTurn(state, "hughie");
  performMove(state, "bugTheRoom");
  setTurn(state, "hughie");
  const bug = getMoves(state).find((m) => m.id === "bugTheRoom");
  assert.equal(bug.available, false);
  assert.match(bug.reason, /already bugged/);
});

// ---------------------------------------------------------------------------------------
//  KNOCKOUT GAS
// ---------------------------------------------------------------------------------------

test("Knockout Gas: a stun skips exactly one enemy turn, then the Supe is immune once", () => {
  const state = battle(dummy([move({ kind: "attack", power: 10 })]));
  setTurn(state, "frenchie");
  performMove(state, "knockoutGas"); // rng 0 < 0.6 → stunned; ends the round
  const skipped = state.round === 2;
  assert.ok(skipped);
  assert.equal(getUnit(state, "mm").hp, 600); // the Supe lost its turn
  assert.equal(state.fx.stunImmune, 1);

  // This round the gas can't be used...
  setTurn(state, "frenchie");
  assert.equal(getMoves(state).find((m) => m.id === "knockoutGas").available, false);
  setTurn(state, "mm");
  passRound(state); // ...the Supe acts again...
  assert.ok(getUnit(state, "mm").hp < 600);
  setTurn(state, "frenchie");
  assert.equal(getMoves(state).find((m) => m.id === "knockoutGas").available, true); // ...then it's back
});

test("Knockout Gas respects each Supe's stun resistance", () => {
  for (const [id, chance] of [["theDeep", 0.6], ["blackNoir", 0.45], ["homelander", 0.3]]) {
    const works = battle(getSupe(id), sequence(chance - 0.01));
    setTurn(works, "frenchie");
    performMove(works, "knockoutGas");
    assert.equal(works.fx.stunImmune === 1 || works.fx.stunned, true, `${id} should be stunned`);

    const fails = battle(getSupe(id), sequence(chance + 0.01));
    setTurn(fails, "frenchie");
    const events = performMove(fails, "knockoutGas");
    assert.ok(ofType(events, "miss").length >= 1, `${id} should resist`);
    assert.equal(fails.fx.stunImmune, 0);
  }
});

test("a bugged plan waits out a stun and happens on the Supe's next real turn", () => {
  const supe = dummy([
    move({ id: "a", name: "Jab", kind: "attack", power: 10, weight: 1 }),
    move({ id: "b", name: "Storm", kind: "attackAll", power: 10, weight: 1 }),
  ]);
  const state = battle(supe, always(0.9)); // weightedPick → Storm; gas roll 0.9 fails...
  setTurn(state, "hughie");
  getUnit(state, "hughie").accuracy = 1;
  const plan = ofType(performMove(state, "bugTheRoom"), "plan")[0].move;
  assert.equal(plan.name, "Storm");
  state.fx.stunned = true; // ...so stun directly
  const stunnedRound = passRound(state);
  assert.equal(ofType(stunnedRound, "damage").filter((e) => e.target !== ENEMY).length, 0);
  assert.equal(state.enemyPlan.name, "Storm");
  const next = passRound(state);
  assert.equal(ofType(next, "damage").filter((e) => e.target !== ENEMY).length, 4);
});

test("a move's own accuracy overrides the character's", () => {
  const state = battle(dummy([move({ power: 1 })]), always(0.85));
  const mm = getUnit(state, "mm");
  setTurn(state, "mm");
  assert.equal(mm.accuracy, 0.8);
  const strike = getMoves(state).find((m) => m.id === "tacticalStrike");
  const triage = getMoves(state).find((m) => m.id === "battlefieldTriage");
  assert.equal(strike.hitChance, 0.9);
  assert.equal(triage.hitChance, 0.8); // no override: uses M.M.'s own
  // a roll of 0.85 misses at 0.8 but hits at 0.9
  const events = performMove(state, "tacticalStrike");
  assert.ok(!events.some((e) => e.type === "miss"));
});

test("the Supe finds the bug at 5%, then 15%, 25%... and Hughie can plant a new one", () => {
  const state = battle(dummy([move({ kind: "attack", power: 1 })]));
  setTurn(state, "hughie");
  performMove(state, "bugTheRoom");

  // every roll this round is 0.06: the attack lands, and 0.06 >= 5% so the bug survives
  state.rng = always(0.06);
  passRound(state);
  assert.equal(state.fx.bugged, true);
  assert.equal(state.fx.bugChecks, 1);

  // second look: 0.14 < 15%, found and crushed
  state.rng = always(0.14);
  const turn = passRound(state);
  assert.equal(state.fx.bugged, false);
  assert.deepEqual(ofType(turn, "plan").at(-1), { type: "plan", move: null });
  assert.ok(ofType(turn, "message").some((e) => /crushed it/.test(e.text)));

  // the bug's gone, so Hughie can plant a fresh one, and the odds start over
  state.rng = always(0);
  setTurn(state, "hughie");
  assert.equal(getMoves(state).find((m) => m.id === "bugTheRoom").available, true);
  performMove(state, "bugTheRoom");
  assert.equal(state.fx.bugged, true);
  assert.equal(state.fx.bugChecks, 0);
});

test("a Supe that's out cold can't dodge: attacks always hit until it wakes", () => {
  const state = battle(dummy([move({ kind: "attack", power: 1 })]), always(0.99));
  state.fx.stunned = true;
  setTurn(state, "butcher");
  assert.equal(getMoves(state).find((m) => m.id === "brutalize").hitChance, 1);
  assert.equal(getMoves(state).find((m) => m.id === "comeAtMe").hitChance, 0.7); // not aimed at the Supe
  const events = performMove(state, "brutalize"); // 0.99 would miss at 80%
  assert.ok(ofType(events, "damage").some((e) => e.target === ENEMY));
  // heals aren't aimed at the Supe, so they still roll
  setTurn(state, "mm");
  assert.equal(getMoves(state).find((m) => m.id === "fieldMedic").hitChance, 0.95);
});
