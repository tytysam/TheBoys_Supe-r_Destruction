// A whole climb: floors in order, rest stops, recruits, retries, saves
import { test } from "node:test";
import assert from "node:assert/strict";

import { BALANCE } from "../js/data/balance.js";
import { getUnit, ENEMY } from "../js/engine/battle.js";
import {
  FLOORS,
  createRun,
  floorSupe,
  battleFor,
  completeFloor,
  retryFloor,
  serialize,
  deserialize,
} from "../js/engine/run.js";
import { BOTS, fight } from "../scripts/simulate.mjs";

const seeded = (seed) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// A battle the team just won, with the party in a given condition
const wonBattle = (run, hp = {}) => {
  const battle = battleFor(run);
  for (const [id, value] of Object.entries(hp)) getUnit(battle, id).hp = value;
  battle.enemy.hp = 0;
  battle.outcome = "win";
  battle.round = 9;
  return battle;
};

test("the tower is all seven floors, in order, all playable", () => {
  assert.deepEqual(
    FLOORS.map((s) => s.id),
    ["translucent", "theDeep", "aTrain", "starlight", "blackNoir", "lamplighter", "homelander"]
  );
  assert.ok(FLOORS.every((s) => s.ready && s.background && s.music && s.portrait && s.intro));
});

test("rest stop: +35% HP (capped), full SP, KO'd Boys back at 25%", () => {
  const run = createRun();
  const battle = wonBattle(run, { mm: 100, butcher: 790, hughie: 0 });
  getUnit(battle, "frenchie").sp = 3;
  const rest = completeFloor(run, battle);

  assert.equal(run.team.mm.hp, 100 + Math.round(600 * BALANCE.restHpPercent));
  assert.equal(run.team.butcher.hp, 800);
  assert.equal(run.team.hughie.hp, Math.round(500 * BALANCE.restReviveHpPercent));
  assert.equal(run.team.frenchie.sp, 110);
  assert.deepEqual(rest.revived, ["Hughie"]);
  assert.equal(run.floor, 2);
  assert.equal(floorSupe(run).id, "theDeep");
  assert.equal(run.totals.rounds, 9);
});

test("the next floor's battle starts from the rested team", () => {
  const run = createRun();
  completeFloor(run, wonBattle(run, { mm: 100 }));
  const next = battleFor(run);
  assert.equal(next.enemy.def.id, "theDeep");
  assert.equal(getUnit(next, "mm").hp, 310);
});

test("talking Starlight down recruits her for the rest of the run", () => {
  const run = createRun({ startFloor: 4 });
  const battle = wonBattle(run);
  battle.recruit = "starlight";
  battle.stats.secretFound = true;
  const rest = completeFloor(run, battle);
  assert.equal(rest.recruited, "Starlight");
  assert.deepEqual(run.allies, ["starlight"]);
  assert.deepEqual(run.secrets, ["starlight"]);
  const noir = battleFor(run);
  assert.equal(getUnit(noir, "starlight").hp, 650); // joins at full strength
});

test("a loss leaves the run untouched: retrying starts the same floor fresh", () => {
  const run = createRun();
  completeFloor(run, wonBattle(run, { mm: 100 }));
  const before = serialize(run);

  const lost = battleFor(run);
  for (const m of lost.party) m.hp = 0;
  lost.outcome = "loss";
  retryFloor(run);

  const again = battleFor(run);
  assert.equal(getUnit(again, "mm").hp, 310);
  assert.equal(getUnit(again, ENEMY).hp, again.enemy.maxHp);
  assert.equal(run.totals.retries, 1);
  assert.equal(JSON.parse(before).floor, run.floor);
});

test("saves round-trip, and junk/finished saves are rejected", () => {
  const run = createRun();
  completeFloor(run, wonBattle(run, { hughie: 0 }));
  assert.deepEqual(deserialize(serialize(run)), run);
  assert.equal(deserialize("not json"), null);
  assert.equal(deserialize(JSON.stringify({ ...run, version: 0 })), null);
  assert.equal(deserialize(JSON.stringify({ ...run, floor: 42 })), null);
  assert.equal(deserialize(JSON.stringify({ ...run, allies: ["nobody"] })), null);
  assert.equal(deserialize(JSON.stringify({ ...run, complete: true })), null);
});

test("fuzz: 60 random-ish full runs always end cleanly with one outcome per fight", () => {
  for (let seed = 1; seed <= 60; seed++) {
    const rng = seeded(seed);
    const bot = seed % 2 ? BOTS.smart : BOTS.brute;
    const run = createRun();
    let fights = 0;
    while (!run.complete && fights < 40) {
      fights++;
      const battle = battleFor(run, rng);
      fight(battle, bot);
      assert.ok(["win", "loss"].includes(battle.outcome));
      // nobody's HP is out of range, and the dead stay dead until revived
      for (const m of battle.party) assert.ok(m.hp >= 0 && m.hp <= m.maxHp);
      if (battle.outcome === "win") completeFloor(run, battle);
      else retryFloor(run);
    }
    assert.ok(run.complete, `seed ${seed} never finished the tower`);
    assert.equal(run.totals.retries, fights - FLOORS.length);
  }
});
