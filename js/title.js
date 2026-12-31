// Title screen: music (starts on first click/keypress), the ♪ toggle, and CONTINUE when
// there's a run in progress.
import { setupAudio } from "./ui/audio.js";
import { loadRun } from "./ui/save.js";
import { floorSupe } from "./engine/run.js";
import { setupFocusLoop } from "./ui/focus-loop.js";

setupFocusLoop();

setupAudio(document.getElementById("title-menu-song"), document.getElementById("audio-toggle"));

const $ = (id) => document.getElementById(id);
const saved = loadRun();

if (saved) {
  const supe = floorSupe(saved);
  $("continue-item").hidden = false;
  $("continue-btn").textContent = `Continue · Floor ${supe.floor}`;
  $("continue-btn").title = `Pick back up at floor ${supe.floor}: ${supe.name}`;
  $("play-btn").textContent = "New Run";

  // Starting over would wipe the save: ask first (in the page, no browser popup)
  $("play-btn").addEventListener("click", (e) => {
    e.preventDefault();
    $("confirm-text").textContent = `Start over? Your current run on floor ${supe.floor} will be lost.`;
    $("confirm-item").hidden = false;
    $("play-btn").parentElement.hidden = true;
    $("confirm-no").focus();
  });
  $("confirm-no").addEventListener("click", () => {
    $("confirm-item").hidden = true;
    $("play-btn").parentElement.hidden = false;
    $("play-btn").focus();
  });
}
