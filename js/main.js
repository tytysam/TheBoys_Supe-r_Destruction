// =======================================================================================
//  THE BOYS: SUPE-R DESTRUCTION
//  a game by tyler samuelson
//
//  main.js wires the pure battle engine to the screen: the player picks a move → the
//  engine returns a list of events → we play them back one at a time (bars move,
//  numbers pop, the dialog box explains) → it's the next Boy's turn.
//
//  Dev shortcuts: level-one.html?debug=win (enemy at 1 HP) · ?debug=lose (party at 1 HP)
// =======================================================================================

import { BOYS } from "./data/boys.js";
import { getSupe } from "./data/supes.js";
import {
  createBattle,
  startBattle,
  performMove,
  getActive,
  getMoves,
  getTargets,
  ENEMY,
} from "./engine/battle.js";
import { createDialog } from "./ui/dialog.js";
import { createHud } from "./ui/hud.js";
import { setupAudio } from "./ui/audio.js";
import { setupInput } from "./ui/input.js";

const FLOOR_SUPE = "translucent";
const debug = new URLSearchParams(location.search).get("debug");

const $ = (id) => document.getElementById(id);
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const pause = (ms) => new Promise((r) => setTimeout(r, reducedMotion ? 0 : ms));

const hud = createHud();
const dialog = createDialog({
  root: $("dialog"),
  textEl: $("dialog-text"),
  nextEl: $("dialog-next"),
  logList: $("battle-log-list"),
});
const audio = setupAudio($("battle-music"), $("audio-toggle"));

let state = null;
let busy = false; // true while events are playing back: menu input is ignored
let backHandler = null; // set while the target picker is open

// ---------------------------------------------------------------------------------------
//  BATTLE LIFECYCLE
// ---------------------------------------------------------------------------------------

function newBattle() {
  state = createBattle({ boys: BOYS, supe: getSupe(FLOOR_SUPE) });
  if (debug === "lose") state.party.forEach((m) => (m.hp = 1));
  if (debug === "win") state.enemy.hp = 1;
  dialog.reset();
  hud.build(state);
  hud.lockMenu();
}

async function play(events) {
  busy = true;
  backHandler = null;
  hud.lockMenu(getActive(state) ? "" : "...");
  for (const event of events) await handle(event);
  busy = false;
  if (!state.outcome) promptActive();
}

async function handle(e) {
  switch (e.type) {
    case "turnStart":
      hud.setActive(e.actor);
      if (e.actor === ENEMY) {
        hud.lockMenu(`${state.enemy.name.toUpperCase()}'S TURN`);
        dialog.idle(`${state.enemy.name} is making a move...`);
        await pause(700);
      }
      return;
    case "sp":
      hud.setSp(e.target, e.sp);
      if (e.amount > 0) hud.float(e.target, `+${e.amount} SP`, "sp");
      return;
    case "damage":
      hud.setHp(e.target, e.hp);
      hud.float(e.target, `-${e.amount}`, "damage");
      return pause(450);
    case "heal":
      if (e.amount === 0) return;
      hud.setHp(e.target, e.hp);
      hud.float(e.target, `+${e.amount}`, "heal");
      return pause(350);
    case "miss":
      hud.float(e.target, "MISS", "miss");
      return pause(350);
    case "ko":
      hud.setKO(e.target, true);
      return pause(400);
    case "revive":
      hud.setKO(e.target, false);
      hud.setHp(e.target, e.hp);
      hud.float(e.target, `+${e.amount}`, "heal");
      return pause(400);
    case "intel":
      hud.setIntel(e.summary);
      return;
    case "message":
      return dialog.say(e.text);
    case "win":
      await pause(500);
      return showEnd("victory-modal", "victory-stats");
    case "loss":
      await pause(500);
      return showEnd("defeat-modal", "defeat-stats");
  }
}

// ---------------------------------------------------------------------------------------
//  PLAYER INPUT
// ---------------------------------------------------------------------------------------

function promptActive() {
  const actor = getActive(state);
  hud.setActive(actor.id);
  dialog.idle(`What will ${actor.short} do?`);
  showMoveMenu();
}

function showMoveMenu() {
  backHandler = null;
  hud.showMoves(getActive(state), getMoves(state), pickMove);
}

function pickMove(move) {
  if (busy) return;
  if (!move.needsTarget) return commit(move.id);
  backHandler = showMoveMenu;
  hud.showTargets(
    move,
    getTargets(state, move.id),
    (target) => commit(move.id, target.id),
    showMoveMenu
  );
}

function commit(moveId, targetId) {
  if (busy) return;
  play(performMove(state, moveId, targetId));
}

setupInput({
  dialog,
  isBlocked: () => Boolean(document.querySelector(".modal-backdrop:not([hidden])")),
  onBack: () => backHandler?.(),
});

// ---------------------------------------------------------------------------------------
//  MODALS
// ---------------------------------------------------------------------------------------

function openModal(id) {
  const modal = $(id);
  modal.hidden = false;
  modal.querySelector("button, a")?.focus();
}

function closeModals() {
  document.querySelectorAll(".modal-backdrop").forEach((m) => (m.hidden = true));
}

function showEnd(modalId, statsId) {
  const { stats, round, enemy } = state;
  const rows = [
    ["Rounds", round],
    ["Damage dealt", stats.damageDealt],
    ["Damage taken", stats.damageTaken],
    ["HP healed", stats.healed],
    [
      "Secret kill",
      stats.secretKill
        ? `✓ Found ${enemy.name}'s soft spot`
        : "✗ Not this time... Hughie might know something",
    ],
  ];
  const dl = $(statsId);
  dl.replaceChildren(
    ...rows.flatMap(([label, value]) => {
      const dt = document.createElement("dt");
      dt.textContent = label;
      const dd = document.createElement("dd");
      dd.textContent = value;
      if (label === "Secret kill") dd.classList.add(stats.secretKill ? "yes" : "no");
      return [dt, dd];
    })
  );
  hud.lockMenu(state.outcome === "win" ? "VICTORY" : "DEFEAT");
  dialog.idle(state.outcome === "win" ? `${enemy.name} is down!` : "The Boys have fallen...");
  openModal(modalId);
}

$("get-started").addEventListener("click", () => {
  closeModals();
  audio.play();
  play(startBattle(state));
});

document.querySelectorAll('[data-action="restart"]').forEach((btn) =>
  btn.addEventListener("click", () => {
    closeModals();
    newBattle();
    play(startBattle(state));
  })
);

// Battle log drawer
$("log-toggle").addEventListener("click", () => {
  const log = $("battle-log");
  log.hidden = !log.hidden;
  $("log-toggle").setAttribute("aria-expanded", String(!log.hidden));
});

// ---------------------------------------------------------------------------------------
//  GO
// ---------------------------------------------------------------------------------------

newBattle();
$("get-started").focus();
