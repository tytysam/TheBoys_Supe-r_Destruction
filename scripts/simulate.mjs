// =======================================================================================
//  BALANCE SIMULATOR: plays thousands of fights with simple bots and reports win rates.
//    npm run simulate            every floor + full runs
//    npm run simulate -- 3000    more games per row (default 2000)
//
//  Bots:
//    brute      heals when someone's hurting, otherwise its strongest attack. Only the
//               original moves: the "obvious play" baseline. Never scouts.
//    tactician  brute + the tactical moves (Case File, Come At Me, Bug the Room, Knockout
//               Gas), used sensibly. Never uses weaknesses.
//    smart      tactician + scouts with Hughie until the intel runs out, then exploits.
//
//  "Floor" rows start the team at full health (allies included from floor 5 for smart only,
//  as if Starlight had been recruited). "Run" rows climb all 7 floors with carry-over HP,
//  rest stops, and retries (a run gives up after 3 losses on one floor).
// =======================================================================================

import { BOYS } from "../js/data/boys.js";
import { getAlly } from "../js/data/allies.js";
import * as E from "../js/engine/battle.js";
import { FLOORS, createRun, battleFor, completeFloor, retryFloor } from "../js/engine/run.js";

const N = Number(process.argv[2]) || 2000;

const pct = (unit) => unit.hp / unit.maxHp;
const lowest = (targets) => [...targets].sort((a, b) => pct(a) - pct(b))[0];

function support(state, moves) {
  const heal = moves.find(
    (m) => m.kind === "heal" && E.getTargets(state, m.id).some((t) => pct(t) < 0.4)
  );
  if (heal) return heal;
  const revive = moves.find((m) => m.kind === "revive");
  if (revive) return revive;
  const team = moves.find(
    (m) =>
      m.kind === "healAll" &&
      state.party.filter((p) => p.hp > 0 && pct(p) < 0.5).length >= 2
  );
  return team ?? null;
}

const strongest = (moves) =>
  moves
    .filter((m) => m.kind === "attack" || m.kind === "invent")
    .sort((a, b) => b.armoredPower * b.multiplier - a.armoredPower * a.multiplier)[0];

const BIG_HIT = 240;

// The tactical moves, when they're worth a turn
function tactics(state, moves) {
  const byKind = (kind) => moves.find((m) => m.kind === kind);
  const plan = state.enemyPlan;
  const danger =
    plan &&
    (plan.kind === "execute" || plan.kind === "attackAll" || (plan.power ?? 0) + state.enemy.powerBonus >= BIG_HIT);

  // Hughie: bug the room first thing
  if (byKind("bug")) return byKind("bug");
  // Frenchie: gas a big hit before it lands, if the odds are decent (or it's Heat Vision)
  const gas = byKind("stun");
  if (gas && danger && (gas.stunChance >= 0.45 || plan.kind === "execute")) return gas;
  // Butcher: draw fire off a hurting teammate (never into Heat Vision)
  const fragile = state.party.some((m) => m.hp > 0 && m.id !== "butcher" && pct(m) < 0.45);
  const butcher = state.party.find((m) => m.id === "butcher");
  if (
    byKind("taunt") &&
    fragile &&
    pct(butcher) > 0.5 &&
    (!plan || plan.kind === "attack")
  )
    return byKind("taunt");
  // M.M.: keep the Supe exposed
  if (state.fx.exposed === 0 && byKind("expose")) return byKind("expose");
  return null;
}

const ORIGINAL = new Set(["attack", "invent", "heal", "healAll", "revive", "scout", "talk", "rest"]);

export const BOTS = {
  brute(state, moves) {
    const basic = moves.filter((m) => ORIGINAL.has(m.kind));
    return support(state, basic) ?? strongest(basic) ?? basic.at(-1);
  },
  tactician(state, moves) {
    return support(state, moves) ?? tactics(state, moves) ?? strongest(moves) ?? moves.at(-1);
  },
  smart(state, moves) {
    const help = support(state, moves);
    if (help) return help;
    const exploit = moves.find((m) => m.exploit);
    if (exploit) return exploit;
    const intel = state.enemy.def.intel ?? [];
    const scout = moves.find((m) => m.kind === "scout" && state.intelStage < intel.length);
    if (scout) return scout;
    return tactics(state, moves) ?? strongest(moves) ?? moves.at(-1);
  },
};

export function fight(state, bot) {
  E.startBattle(state);
  let guard = 0;
  while (!state.outcome) {
    if (++guard > 5000) throw new Error("battle never ended");
    const moves = E.getMoves(state).filter((m) => m.available);
    const move = bot(state, moves);
    const target = move.needsTarget ? lowest(E.getTargets(state, move.id)).id : null;
    E.performMove(state, move.id, target);
  }
  return state;
}

const median = (xs) => [...xs].sort((a, b) => a - b)[xs.length >> 1] ?? "-";

export function floorRow(supe, botName) {
  const allies = botName === "smart" && supe.floor >= 5 ? [getAlly("starlight")] : [];
  let wins = 0;
  let secrets = 0;
  const rounds = [];
  for (let i = 0; i < N; i++) {
    const s = fight(E.createBattle({ boys: BOYS, supe, allies }), BOTS[botName]);
    if (s.outcome === "win") {
      wins++;
      rounds.push(s.round);
      if (s.stats.secretFound) secrets++;
    }
  }
  return { wins: wins / N, rounds: median(rounds), secrets: secrets / N };
}

export function runRow(botName, maxRetries = 3) {
  let cleared = 0;
  const reached = new Array(FLOORS.length + 1).fill(0);
  const retries = [];
  for (let i = 0; i < N; i++) {
    const run = createRun();
    let failsHere = 0;
    while (!run.complete) {
      reached[run.floor - 1]++;
      const s = fight(battleFor(run), BOTS[botName]);
      if (s.outcome === "win") {
        completeFloor(run, s);
        failsHere = 0;
      } else if (++failsHere > maxRetries) {
        break;
      } else {
        retryFloor(run);
        reached[run.floor - 1]--; // don't double-count the same floor
      }
    }
    if (run.complete) {
      cleared++;
      retries.push(run.totals.retries);
    }
  }
  return { cleared: cleared / N, reached: reached.slice(0, FLOORS.length), retries: median(retries) };
}

const p = (x) => `${Math.round(x * 100)}%`.padStart(5);

if (import.meta.url === `file://${process.argv[1]}`) {
  console.log(`\nPER FLOOR (full health, ${N} fights each)`);
  console.log("floor  supe          brute   rnds | tactician  rnds | smart   rnds  secret");
  for (const supe of FLOORS) {
    const b = floorRow(supe, "brute");
    const t = floorRow(supe, "tactician");
    const s = floorRow(supe, "smart");
    const cell = (r) => `${p(r.wins)}   ${String(r.rounds).padStart(4)}`;
    console.log(
      `${String(supe.floor).padStart(3)}    ${supe.name.padEnd(12)}  ${cell(b)} |  ${cell(t)}   | ${cell(s)}  ${p(s.secrets)}`
    );
  }

  console.log(`\nFULL RUNS (${N} each, carry-over + rest stops, ≤3 retries per floor)`);
  for (const botName of ["brute", "tactician", "smart"]) {
    const r = runRow(botName);
    const reach = r.reached.map((n, i) => `F${i + 1} ${p(n / N)}`).join(" ");
    console.log(`${botName.padEnd(6)} cleared ${p(r.cleared)} · median retries ${r.retries}\n       reached: ${reach}`);
  }
  console.log();
}
