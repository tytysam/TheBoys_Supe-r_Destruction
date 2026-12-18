// =======================================================================================
//  RUN: one climb up Vought Tower. Pure logic, like battle.js.
//
//  A run is only ever changed BETWEEN fights, so a saved run is always "the team as it
//  stands at the start of the current floor". That's the checkpoint: lose a fight, throw
//  the battle away, and start a fresh one from the same run.
//
//    const run = createRun();
//    const battle = battleFor(run);        // fight it with the battle engine...
//    const rest = completeFloor(run, battle); // ...on a win: tally up, rest, next floor
//    retryFloor(run);                      // ...on a loss: count it, fight again
// =======================================================================================

import { BOYS } from "../data/boys.js";
import { SUPES } from "../data/supes.js";
import { getAlly } from "../data/allies.js";
import { BALANCE } from "../data/balance.js";
import { createBattle } from "./battle.js";

export const FLOORS = [...SUPES].sort((a, b) => a.floor - b.floor);
export const SAVE_VERSION = 1;

export function createRun({ startFloor = 1, allies = [] } = {}) {
  return {
    version: SAVE_VERSION,
    floor: startFloor,
    team: {}, // { [unitId]: { hp, sp } }; anyone missing starts at full
    allies, // ally ids who've joined The Boys
    secrets: [], // supe ids whose weakness the team found
    totals: { rounds: 0, damageDealt: 0, damageTaken: 0, healed: 0, kos: 0, retries: 0 },
    rest: null, // what the last rest stop did (for the next intro card)
    complete: false,
  };
}

export const floorSupe = (run) => FLOORS[run.floor - 1];

export function battleFor(run, rng = Math.random) {
  return createBattle({
    boys: BOYS,
    supe: floorSupe(run),
    allies: run.allies.map(getAlly),
    carry: run.team,
    rng,
  });
}

// After a won fight: add up the stats, welcome any new ally, then the rest stop.
// Returns the rest summary (also kept on run.rest for the next floor's intro card).
export function completeFloor(run, battle) {
  if (battle.outcome !== "win") throw new Error("completeFloor needs a won battle.");
  const t = run.totals;
  t.rounds += battle.round;
  t.damageDealt += battle.stats.damageDealt;
  t.damageTaken += battle.stats.damageTaken;
  t.healed += battle.stats.healed;
  t.kos += battle.stats.kos;
  if (battle.stats.secretFound) run.secrets.push(battle.enemy.def.id);

  run.team = {};
  const rest = { healed: [], revived: [], recruited: null };
  for (const m of battle.party) {
    let hp = m.hp;
    if (hp <= 0) {
      hp = Math.round(m.maxHp * BALANCE.restReviveHpPercent);
      rest.revived.push(m.short);
    } else {
      const gained = Math.min(m.maxHp - hp, Math.round(m.maxHp * BALANCE.restHpPercent));
      hp += gained;
      if (gained > 0) rest.healed.push({ name: m.short, amount: gained });
    }
    run.team[m.id] = { hp, sp: m.maxSp };
  }

  if (battle.recruit && !run.allies.includes(battle.recruit)) {
    run.allies.push(battle.recruit);
    rest.recruited = getAlly(battle.recruit).name; // joins at full HP
  }

  run.floor += 1;
  run.complete = run.floor > FLOORS.length;
  run.rest = rest;
  return rest;
}

export function retryFloor(run) {
  run.totals.retries += 1;
}

// ---------------------------------------------------------------------------------------
//  SAVES
// ---------------------------------------------------------------------------------------

export const serialize = (run) => JSON.stringify(run);

// Returns null for anything that isn't a usable save (old version, garbage, finished run)
export function deserialize(text) {
  try {
    const run = JSON.parse(text);
    if (run?.version !== SAVE_VERSION || run.complete) return null;
    if (!Number.isInteger(run.floor) || run.floor < 1 || run.floor > FLOORS.length) return null;
    if (!Array.isArray(run.allies) || !run.allies.every(getAlly)) return null;
    return run;
  } catch {
    return null;
  }
}
