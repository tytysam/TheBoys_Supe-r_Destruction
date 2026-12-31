// =======================================================================================
//  THE BOYS: SUPE-R DESTRUCTION
//  a game by tyler samuelson
//
//  main.js wires the pure battle engine to the screen: the player picks a move → the
//  engine returns a list of events → we play them back one at a time (bars move,
//  numbers pop, the dialog box explains) → it's the next Boy's turn.
//
//  A run (js/engine/run.js) strings the fights together: intro card → battle → victory →
//  rest stop → next floor's intro card → ... → Homelander → the ending. The run is saved
//  between fights, so losing (or refreshing) restarts the current floor, not the tower.
//
//  Dev shortcuts (never saved):
//    level-one.html?floor=5     start a fresh run on floor 5 (with Starlight from floor 5)
//    ?debug=win (enemy at 1 HP) · ?debug=lose (party at 1 HP)    combine: ?floor=7&debug=win
//  ?new starts a new run (the title screen's NEW RUN).
// =======================================================================================

import { startBattle, performMove, getActive, getMoves, getTargets, ENEMY } from "./engine/battle.js";
import { FLOORS, createRun, floorSupe, battleFor, completeFloor, retryFloor } from "./engine/run.js";
import { createDialog } from "./ui/dialog.js";
import { createHud } from "./ui/hud.js";
import { setupAudio } from "./ui/audio.js";
import { setupInput } from "./ui/input.js";
import { loadRun, saveRun, clearRun } from "./ui/save.js";
import { setupHintsToggle } from "./ui/settings.js";
import { setupFocusLoop } from "./ui/focus-loop.js";

const params = new URLSearchParams(location.search);
const debug = params.get("debug");
const debugFloor = Number(params.get("floor")) || null;
const persist = !debugFloor && !debug; // dev runs never touch your real save

const MUSIC = {
  intro: "assets/audio/8bit-cutscene-audio.mp3",
  defeat: "assets/audio/Major Loss.ogg",
};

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
const hints = setupHintsToggle($("hints-toggle"), (on) => hud.setHints(on));
hud.setHints(hints.on);

let run = null;
let state = null;
let busy = false; // true while events are playing back: menu input is ignored
let backHandler = null; // set while the target picker is open

// ---------------------------------------------------------------------------------------
//  BATTLE LIFECYCLE
// ---------------------------------------------------------------------------------------

function startRun() {
  if (debugFloor) {
    const floor = Math.min(Math.max(debugFloor, 1), FLOORS.length);
    return createRun({ startFloor: floor, allies: floor >= 5 ? ["starlight"] : [] });
  }
  if (params.has("new")) {
    clearRun();
    history.replaceState(null, "", location.pathname); // a refresh shouldn't wipe it again
  }
  return loadRun() ?? createRun();
}

function newBattle() {
  state = battleFor(run);
  if (debug === "lose") state.party.forEach((m) => (m.hp = 1));
  if (debug === "win") state.enemy.hp = 1;
  dialog.reset();
  hud.build(state, { floorCount: FLOORS.length });
  hud.lockMenu();
}

function save() {
  if (persist) saveRun(run);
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
    case "status":
      hud.setStatus(e.target, e.status, e.on, { rounds: e.rounds, amount: e.amount });
      return;
    case "plan":
      hud.setPlan(e.move);
      return;
    case "meter":
      hud.setMeter(e.value, e.max);
      return pause(500);
    case "message":
      return dialog.say(e.text);
    case "win":
      await pause(500);
      return onWin();
    case "loss":
      await pause(500);
      return onLoss();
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

setupFocusLoop();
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

function fillStats(id, rows) {
  $(id).replaceChildren(
    ...rows.flatMap(([label, value, mood]) => {
      const dt = document.createElement("dt");
      dt.textContent = label;
      const dd = document.createElement("dd");
      dd.textContent = value;
      if (mood) dd.classList.add(mood);
      return [dt, dd];
    })
  );
}

function battleStats() {
  const { stats, round, enemy } = state;
  const found = stats.secretFound;
  return [
    ["Rounds", round],
    ["Damage dealt", stats.damageDealt],
    ["Damage taken", stats.damageTaken],
    ["HP healed", stats.healed],
    [
      "Weakness",
      found ? `✓ Found ${enemy.name}'s weak spot` : "✗ Not this time... Hughie might know something",
      found ? "yes" : "no",
    ],
  ];
}

function onWin() {
  const name = state.enemy.name;
  const recruited = state.recruit;
  fillStats("victory-stats", battleStats());
  completeFloor(run, state);
  save();
  hud.lockMenu("VICTORY");

  if (run.complete) return showEnding();

  dialog.idle(recruited ? `${name} is on your side now!` : `${name} was defeated!`);
  const next = floorSupe(run);
  $("victory-text").textContent = recruited
    ? `${name} joined The Boys! Next up, floor ${next.floor}: ${next.name}.`
    : `You've stopped ${name}, but more of The Seven remain. Next up, floor ${next.floor}: ${next.name}.`;
  openModal("victory-modal");
}

function onLoss() {
  fillStats("defeat-stats", battleStats());
  hud.lockMenu("DEFEAT");
  dialog.idle("The Boys have fallen...");
  $("retry-note").textContent = `Your team will be back in the shape it was at the start of floor ${run.floor}.`;
  audio.track(MUSIC.defeat, { loop: false });
  openModal("defeat-modal");
}

function showEnding() {
  const t = run.totals;
  fillStats("ending-stats", [
    ["Total rounds", t.rounds],
    ["Damage dealt", t.damageDealt],
    ["Boys KO'd", t.kos],
    ["Retries", t.retries],
    ["Weaknesses found", `${run.secrets.length} / ${FLOORS.length}`, run.secrets.length === FLOORS.length ? "yes" : null],
  ]);
  $("ending-secrets").replaceChildren(
    ...FLOORS.map((supe) => {
      const li = document.createElement("li");
      const found = run.secrets.includes(supe.id);
      li.textContent = `${found ? "★" : "☆"} ${supe.name}`;
      li.classList.toggle("found", found);
      return li;
    })
  );
  dialog.idle("Vought Tower has fallen.");
  openModal("ending-modal");
}

// ---------------------------------------------------------------------------------------
//  FLOOR INTRO CARD
// ---------------------------------------------------------------------------------------

function showIntro() {
  const supe = floorSupe(run);
  $("intro-floor").textContent = `VOUGHT TOWER · FLOOR ${supe.floor} / ${FLOORS.length}`;
  $("intro-name").textContent = supe.name.toUpperCase();
  $("intro-portrait").src = supe.portrait;
  $("intro-portrait").alt = supe.name;
  $("intro-taunt").textContent = `“${supe.intro.taunt}”`;
  $("intro-reaction").textContent = supe.intro.reaction;

  const rest = run.rest;
  const lines = [];
  if (rest) {
    if (rest.healed.length) lines.push(rest.healed.map((h) => `${h.name} +${h.amount} HP`).join(" · "));
    lines.push("Everyone's SP is full");
    if (rest.revived.length) lines.push(`${rest.revived.join(" & ")} back on their feet`);
    if (rest.recruited) lines.push(`★ ${rest.recruited} has joined The Boys!`);
  }
  $("intro-rest").hidden = lines.length === 0;
  $("intro-rest-list").replaceChildren(
    ...lines.map((text) => {
      const li = document.createElement("li");
      li.textContent = text;
      if (text.startsWith("★")) li.classList.add("recruit");
      return li;
    })
  );

  newBattle(); // the battlefield behind the card already shows the next floor
  audio.track(MUSIC.intro);
  openModal("intro-modal");
}

function beginFight() {
  closeModals();
  audio.track(floorSupe(run).music);
  play(startBattle(state));
}

$("get-started").addEventListener("click", () => {
  closeModals();
  showIntro();
});

$("intro-fight").addEventListener("click", beginFight);

$("next-floor").addEventListener("click", () => {
  closeModals();
  showIntro();
});

$("retry-floor").addEventListener("click", () => {
  retryFloor(run);
  save();
  closeModals();
  newBattle();
  beginFight();
});

$("new-run").addEventListener("click", () => {
  run = createRun();
  save();
  closeModals();
  showIntro();
});

// Battle log drawer
$("log-toggle").addEventListener("click", () => {
  const log = $("battle-log");
  log.hidden = !log.hidden;
  $("log-toggle").setAttribute("aria-expanded", String(!log.hidden));
});

// ---------------------------------------------------------------------------------------
//  GO
// ---------------------------------------------------------------------------------------

run = startRun();
save();
// A brand-new run gets the how-to-play welcome first; a continued one goes straight in
if (run.floor === 1 && !run.totals.retries && !debugFloor) {
  newBattle();
  audio.track(MUSIC.intro);
  $("get-started").focus();
} else {
  closeModals();
  showIntro();
}
