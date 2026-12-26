// =======================================================================================
//  SAVE: the current run lives in localStorage, so a refresh (or the title screen's
//  CONTINUE) picks up at the start of the floor you were on.
//  Saved between fights only. Mid-battle progress isn't kept, by design.
// =======================================================================================

import { serialize, deserialize } from "../engine/run.js";

const KEY = "boys-run-v1";

export function loadRun() {
  try {
    const text = localStorage.getItem(KEY);
    return text ? deserialize(text) : null;
  } catch {
    return null;
  }
}

export function saveRun(run) {
  try {
    if (run.complete) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, serialize(run));
  } catch {
    /* private mode etc. The run still works, it just won't survive a refresh */
  }
}

export function clearRun() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* nothing to clear */
  }
}
