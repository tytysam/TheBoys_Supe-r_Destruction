// Floors 2–7 mechanics: acts-first, the BPM meter, multipliers, Heat Vision, allies
import { test } from "node:test";
import assert from "node:assert/strict";

import { BOYS } from "../js/data/boys.js";
import { getSupe } from "../js/data/supes.js";
import { getAlly } from "../js/data/allies.js";
import { BALANCE } from "../js/data/balance.js";
import {
  createBattle,
  startBattle,
  performMove,
  getMoves,
  getTargets,
  getActive,
  getUnit,
  turnOrder,
  ENEMY,
} from "../js/engine/battle.js";

const always = (v) => () => v;
const ofType = (events, type) => events.filter((e) => e.type === type);
const setTurn = (state, id) => {
  state.activeIndex = state.party.findIndex((m) => m.id === id);
};

// A Supe with a single move, for testing one mechanic at a time
const dummy = (move, extra = {}) => ({
  id: "dummy",
  floor: 99,
  name: "Dummy",
  hp: 5000,
  armor: 1,
  sprite: "",
  intel: [{ text: "intel", summary: "intel" }],
  weaknesses: [],
  moves: [{ id: "m", name: "M", weight: 1, accuracy: 1, text: { hit: "hit", miss: "miss" }, ...move }],
  ...extra,
});

// Finish the round: every living Boy catches their breath
const passRound = (state) => {
  let events = [];
  const round = state.round;
  while (state.round === round && !state.outcome) events = events.concat(performMove(state, "catchBreath"));
  return events;
};

// ---------------------------------------------------------------------------------------

test("carry-over: HP/SP come in from the last floor (and are clamped)", () => {
  const state = createBattle({
    boys: BOYS,
    supe: getSupe("theDeep"),
    carry: { mm: { hp: 123, sp: 7 }, butcher: { hp: 99999, sp: -5 } },
  });
  assert.equal(getUnit(state, "mm").hp, 123);
  assert.equal(getUnit(state, "mm").sp, 7);
  assert.equal(getUnit(state, "butcher").hp, 800);
  assert.equal(getUnit(state, "butcher").sp, 0);
  assert.equal(getUnit(state, "hughie").hp, 500); // not carried → full
});

test("a Boy carried in KO'd stays down and is skipped", () => {
  const state = createBattle({ boys: BOYS, supe: getSupe("theDeep"), carry: { mm: { hp: 0, sp: 0 } }, rng: always(0) });
  startBattle(state);
  assert.equal(getActive(state).id, "butcher");
});

test("The Deep: after scouting, guns do double and the note shows once", () => {
  const state = createBattle({ boys: BOYS, supe: getSupe("theDeep"), rng: always(0) });
  startBattle(state);
  assert.equal(getMoves(state).find((m) => m.id === "tacticalStrike").exploit, false);
  state.intelStage = 1;
  const strike = getMoves(state).find((m) => m.id === "tacticalStrike");
  assert.equal(strike.exploit, true);
  assert.equal(strike.multiplier, 2);

  const events = performMove(state, "tacticalStrike");
  assert.equal(ofType(events, "damage")[0].amount, 100); // 50 × 2
  assert.equal(ofType(events, "message").length, 2); // weakness note + hit
  assert.equal(state.stats.secretFound, true);

  setTurn(state, "mm");
  const again = performMove(state, "tacticalStrike");
  assert.equal(ofType(again, "message").length, 1); // no repeat of the note
});

test("acts-first: A-Train strikes before M.M. and the turn strip says so", () => {
  const state = createBattle({ boys: BOYS, supe: getSupe("aTrain"), rng: always(0) });
  assert.deepEqual(turnOrder(state), [ENEMY, "mm", "butcher", "hughie", "frenchie"]);
  const events = startBattle(state);
  const starts = ofType(events, "turnStart").map((e) => e.actor);
  assert.deepEqual(starts, [ENEMY, "mm"]);

  // ...and at the end of the round he goes again, before M.M.
  const round = passRound(state);
  const order = ofType(round, "turnStart").map((e) => e.actor);
  assert.deepEqual(order.slice(-2), [ENEMY, "mm"]);
  assert.equal(state.round, 2);
});

test("BPM meter: each dose fills it, the last one wins the fight exactly once", () => {
  const supe = dummy(
    { kind: "dose", power: 50, powerBonus: 10 },
    { meter: { label: "BPM", start: 90, perDose: 60, max: 270, burstText: "boom" } }
  );
  const state = createBattle({ boys: BOYS, supe, rng: always(0) });
  startBattle(state);

  const first = passRound(state);
  assert.deepEqual(ofType(first, "meter"), [{ type: "meter", value: 150, max: 270 }]);
  assert.equal(state.enemy.powerBonus, 10);
  passRound(state);
  const last = passRound(state);
  assert.equal(ofType(last, "meter")[0].value, 270);
  assert.equal(ofType(last, "win").length, 1);
  assert.equal(state.outcome, "win");
  assert.equal(state.stats.secretKill, true);
});

test("A-Train's third dose gets its own line, and the fourth one ends the fight", () => {
  const aTrain = getSupe("aTrain");
  const supe = { ...aTrain, moves: aTrain.moves.filter((m) => m.kind === "dose") };
  const state = createBattle({ boys: BOYS, supe, rng: always(0) });
  const doses = [startBattle(state), passRound(state), passRound(state), passRound(state)];
  const says = (events, re) => ofType(events, "message").some((m) => re.test(m.text));
  assert.deepEqual(doses.map((d) => says(d, /shot up more V/)), [false, false, true, false]);
  assert.ok(says(doses[1], /now pounding at 180 BPM/));
  assert.ok(says(doses[2], /now racing at 225 BPM/));
  assert.equal(state.outcome, "win");
});

test("Compound-V's power bonus makes later attacks hit harder", () => {
  const state = createBattle({ boys: BOYS, supe: getSupe("aTrain"), rng: always(0) });
  state.enemy.powerBonus = 70;
  const events = startBattle(state); // rng 0 → first move (Speed of Light, 250)
  assert.equal(ofType(events, "damage")[0].amount, Math.round((250 + 70) * BALANCE.supeDamage));
});

test("Heat Vision (execute) KOs exactly one living target, whatever their HP", () => {
  const state = createBattle({ boys: BOYS, supe: dummy({ kind: "execute", power: 0 }), rng: always(0) });
  startBattle(state);
  getUnit(state, "mm").hp = 0; // already down: must not be the target
  setTurn(state, "frenchie");
  const events = performMove(state, "catchBreath");
  const kos = ofType(events, "ko");
  assert.equal(kos.length, 1);
  assert.notEqual(kos[0].target, "mm");
  assert.equal(getUnit(state, kos[0].target).hp, 0);
});

test("Starlight needs scouting first; then talking recruits her", () => {
  const state = createBattle({ boys: BOYS, supe: getSupe("starlight"), rng: always(0) });
  startBattle(state);
  setTurn(state, "hughie");
  const blind = performMove(state, "letsTalk");
  assert.equal(ofType(blind, "win").length, 0);
  assert.equal(getUnit(state, "hughie").hp, 500 - 75); // the usual self-damage

  state.intelStage = 1;
  setTurn(state, "hughie");
  getUnit(state, "hughie").sp = 120;
  const events = performMove(state, "letsTalk");
  assert.equal(ofType(events, "win").length, 1);
  assert.equal(ofType(events, "ko").length, 0); // she isn't beaten up, she joins
  assert.equal(state.recruit, "starlight");
});

test("allies act after the Boys, can be targeted, healed and revived", () => {
  const supe = dummy({ kind: "attack", power: 10 });
  const state = createBattle({ boys: BOYS, supe, allies: [getAlly("starlight")], rng: always(0) });
  assert.deepEqual(turnOrder(state).slice(-2), ["starlight", ENEMY]);
  startBattle(state);

  const round = passRound(state);
  const actors = ofType(round, "turnStart").map((e) => e.actor);
  assert.ok(actors.indexOf("starlight") > actors.indexOf("frenchie"));
  assert.ok(actors.indexOf("starlight") < actors.indexOf(ENEMY));
  assert.ok(ofType(round, "damage").some((e) => e.target === ENEMY)); // she attacked

  // Heal + revive both include her
  const ally = getUnit(state, "starlight");
  ally.hp = 100;
  setTurn(state, "mm");
  assert.ok(getTargets(state, "fieldMedic").some((t) => t.id === "starlight"));
  ally.hp = 0;
  assert.ok(getTargets(state, "battlefieldTriage").some((t) => t.id === "starlight"));
});

test("an ally under pressure heals the team, then waits out the cooldown", () => {
  const supe = dummy({ kind: "attack", power: 1 });
  const state = createBattle({ boys: BOYS, supe, allies: [getAlly("starlight")], rng: always(0.5) });
  startBattle(state);
  getUnit(state, "mm").hp = 100; // under 40%
  const first = passRound(state);
  assert.ok(ofType(first, "heal").some((e) => e.target === "mm" && e.amount === 90));
  getUnit(state, "mm").hp = 100;
  const second = passRound(state);
  assert.equal(ofType(second, "heal").length, 0); // cooling down: attacks instead
});

test("losing an ally doesn't lose the fight; losing every Boy does", () => {
  const supe = dummy({ kind: "attack", power: 1 });
  const state = createBattle({ boys: BOYS, supe, allies: [getAlly("starlight")], rng: always(0) });
  startBattle(state);
  getUnit(state, "starlight").hp = 0;
  passRound(state);
  assert.equal(state.outcome, null);

  getUnit(state, "starlight").hp = 500;
  getUnit(state, "starlight").cooldown = 99; // no last-second team heal
  for (const id of ["butcher", "hughie", "frenchie"]) getUnit(state, id).hp = 0;
  getUnit(state, "mm").hp = 1;
  setTurn(state, "mm");
  const events = performMove(state, "catchBreath");
  assert.equal(ofType(events, "loss").length, 1);
  assert.equal(state.stats.kos, 1); // M.M. (allies and pre-set KOs don't count)
});

test("BALANCE.supeDamage scales every Supe hit", () => {
  const state = createBattle({ boys: BOYS, supe: dummy({ kind: "attack", power: 100 }), rng: always(0) });
  startBattle(state);
  setTurn(state, "frenchie");
  const events = performMove(state, "catchBreath"); // ends the round: the Supe attacks
  assert.equal(ofType(events, "damage").find((e) => e.target !== ENEMY).amount, Math.round(100 * BALANCE.supeDamage));
});
