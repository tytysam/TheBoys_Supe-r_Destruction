import { test } from "node:test";
import assert from "node:assert/strict";

import { BOYS } from "../js/data/boys.js";
import { BALANCE } from "../js/data/balance.js";
import { getSupe } from "../js/data/supes.js";
import {
  createBattle,
  startBattle,
  performMove,
  getMoves,
  getTargets,
  getActive,
  getUnit,
  ENEMY,
} from "../js/engine/battle.js";

// rng that always returns the same value (0 = always hit, 0.99 = always miss)
const always = (v) => () => v;

// Small seeded PRNG (mulberry32) for the fuzz test
const seeded = (seed) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const newBattle = (rng = always(0)) => {
  const state = createBattle({ boys: BOYS, supe: getSupe("translucent"), rng });
  startBattle(state);
  return state;
};

const setTurn = (state, id) => {
  state.activeIndex = state.party.findIndex((m) => m.id === id);
};

const ofType = (events, type) => events.filter((e) => e.type === type);

test("battle opens on M.M.'s turn", () => {
  const state = createBattle({ boys: BOYS, supe: getSupe("translucent"), rng: always(0) });
  const events = startBattle(state);
  assert.deepEqual(events, [{ type: "turnStart", actor: "mm", round: 1 }]);
});

test("turn order skips KO'd Boys", () => {
  const state = newBattle();
  getUnit(state, "butcher").hp = 0;
  const events = performMove(state, "tacticalStrike");
  assert.equal(ofType(events, "turnStart").at(-1).actor, "hughie");
  assert.equal(getActive(state).id, "hughie");
});

test("SP is spent even when the move misses", () => {
  const state = newBattle(always(0.99));
  const events = performMove(state, "tacticalStrike");
  assert.equal(ofType(events, "miss").length, 1);
  assert.equal(getUnit(state, "mm").sp, 90);
  assert.equal(getUnit(state, ENEMY).hp, getUnit(state, ENEMY).maxHp); // untouched
});

test("Translucent's armor halves damage", () => {
  const state = newBattle();
  setTurn(state, "butcher");
  const events = performMove(state, "diabolical");
  assert.equal(ofType(events, "damage")[0].amount, 100);
  // first armored hit explains why the number is so small
  assert.ok(ofType(events, "message").some((m) => /carbon skin/.test(m.text)));
});

test("The second armored hit points to Hughie, unless he's already found something", () => {
  const nudges = (state) => {
    const texts = [];
    for (let i = 0; i < 3; i++) {
      setTurn(state, "butcher");
      const hit = performMove(state, "giftedMarksman");
      texts.push(ofType(hit, "message").some((m) => /Maybe Hughie can find/.test(m.text)));
    }
    return texts;
  };
  assert.deepEqual(nudges(newBattle()), [false, true, false]);
  const known = newBattle();
  known.intelStage = 1;
  assert.deepEqual(nudges(known), [false, false, false]);
});

test("Explosives without intel are just a (weak) explosion", () => {
  const state = newBattle();
  setTurn(state, "frenchie");
  const events = performMove(state, "improvisedExplosives");
  assert.equal(ofType(events, "win").length, 0);
  assert.equal(ofType(events, "damage")[0].amount, 68);
});

test("Hughie scouting → Frenchie's explosives wins exactly once", () => {
  const state = newBattle();
  setTurn(state, "hughie");
  const scout = performMove(state, "tacticalNous");
  assert.equal(ofType(scout, "intel").length, 1);
  assert.equal(state.intelStage, 1);

  // Frenchie's move is flagged as an exploit for the UI's ★
  assert.equal(getActive(state).id, "frenchie");
  assert.ok(getMoves(state).find((m) => m.id === "improvisedExplosives").exploit);

  const boom = performMove(state, "improvisedExplosives");
  assert.equal(ofType(boom, "win").length, 1);
  assert.equal(ofType(boom, "win")[0].how, "secret");
  assert.equal(ofType(boom, "turnStart").length, 0, "no enemy turn after a win");
  assert.equal(state.outcome, "win");
  assert.equal(getUnit(state, ENEMY).hp, 0);
  assert.throws(() => performMove(state, "gunRunner"));
});

test("Fleetwood Mac with a KO'd ally completes the turn (old soft-lock)", () => {
  const state = newBattle();
  getUnit(state, "mm").hp = 0;
  getUnit(state, "butcher").hp = 100;
  setTurn(state, "hughie");
  const events = performMove(state, "fleetwoodMac");
  const heals = ofType(events, "heal");
  assert.deepEqual(heals.map((h) => h.target), ["butcher"]);
  assert.equal(getUnit(state, "mm").hp, 0, "the dead stay dead");
  assert.equal(getActive(state).id, "frenchie");
});

test("revive only targets KO'd allies", () => {
  const state = newBattle();
  assert.deepEqual(getTargets(state, "battlefieldTriage"), []);
  assert.equal(getMoves(state).find((m) => m.id === "battlefieldTriage").available, false);
  assert.throws(() => performMove(state, "battlefieldTriage", "butcher"));

  getUnit(state, "butcher").hp = 0;
  assert.deepEqual(getTargets(state, "battlefieldTriage").map((t) => t.id), ["butcher"]);
  const events = performMove(state, "battlefieldTriage", "butcher");
  assert.equal(ofType(events, "revive")[0].hp, 320);
});

test("heal only targets living, hurt allies", () => {
  const state = newBattle();
  assert.equal(getMoves(state).find((m) => m.id === "fieldMedic").available, false);
  getUnit(state, "hughie").hp = 400;
  getUnit(state, "frenchie").hp = 0;
  assert.deepEqual(getTargets(state, "fieldMedic").map((t) => t.id), ["hughie"]);
  const events = performMove(state, "fieldMedic", "hughie");
  assert.equal(ofType(events, "heal")[0].amount, 100); // capped at max HP
});

test("unaffordable moves are rejected", () => {
  const state = newBattle();
  setTurn(state, "butcher");
  getUnit(state, "butcher").sp = 20;
  const moves = getMoves(state);
  assert.equal(moves.find((m) => m.id === "diabolical").available, false);
  assert.match(moves.find((m) => m.id === "diabolical").reason, /SP/);
  assert.throws(() => performMove(state, "diabolical"));
});

test("full party KO emits exactly one loss", () => {
  const state = newBattle(always(0)); // enemy always hits the first living target
  for (const m of state.party) m.hp = 1;
  setTurn(state, "frenchie");
  const events = performMove(state, "gunRunner");
  // only one Boy dies per enemy turn, so this isn't over yet — finish it off
  assert.equal(ofType(events, "loss").length, 0);
  for (const m of state.party) m.hp = 0;
  getUnit(state, "frenchie").hp = 1;
  setTurn(state, "frenchie");
  const last = performMove(state, "gunRunner");
  assert.equal(ofType(last, "loss").length, 1);
  assert.equal(state.outcome, "loss");
});

test("Catch Breath is always available and recovers SP", () => {
  const state = newBattle(always(0.99));
  getUnit(state, "mm").sp = 0;
  const moves = getMoves(state);
  assert.deepEqual(moves.filter((m) => m.available).map((m) => m.id), ["catchBreath"]);
  performMove(state, "catchBreath");
  assert.equal(getUnit(state, "mm").sp, BALANCE.catchBreathSp);
});

test("end of round: enemy acts, living Boys regain SP, M.M. goes again", () => {
  const state = newBattle();
  setTurn(state, "frenchie");
  getUnit(state, "mm").sp = 50;
  getUnit(state, "butcher").hp = 0;
  getUnit(state, "butcher").sp = 50;
  const events = performMove(state, "gunRunner");
  const turns = ofType(events, "turnStart").map((t) => t.actor);
  assert.deepEqual(turns, [ENEMY, "mm"]);
  assert.equal(getUnit(state, "mm").sp, 70);
  assert.equal(getUnit(state, "butcher").sp, 50, "KO'd Boys don't regen");
  assert.equal(state.round, 2);
});

test("fuzz: 300 random battles always end cleanly and never hit the dead", () => {
  for (let seed = 1; seed <= 300; seed++) {
    const rng = seeded(seed);
    const state = createBattle({ boys: BOYS, supe: getSupe("translucent"), rng });
    startBattle(state);
    const hp = Object.fromEntries([...state.party, state.enemy].map((u) => [u.id, u.hp]));
    let outcomes = 0;

    for (let step = 0; step < 2000 && !state.outcome; step++) {
      const usable = getMoves(state).filter((m) => m.available);
      if (usable.length === 0) throw new Error(`seed ${seed}: no usable moves`);
      const move = usable[Math.floor(rng() * usable.length)];
      const targets = move.needsTarget ? getTargets(state, move.id) : [];
      const events = performMove(state, move.id, targets[0]?.id);

      for (const e of events) {
        if (e.type === "damage") {
          assert.ok(hp[e.target] > 0, `seed ${seed}: hit a KO'd ${e.target}`);
          hp[e.target] = e.hp;
        }
        if (e.type === "heal" || e.type === "revive") hp[e.target] = e.hp;
        if (e.type === "win" || e.type === "loss") outcomes++;
      }
    }
    assert.ok(state.outcome, `seed ${seed}: battle never ended`);
    assert.equal(outcomes, 1, `seed ${seed}: expected exactly one outcome event`);
  }
});
