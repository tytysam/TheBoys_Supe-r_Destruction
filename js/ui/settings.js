// =======================================================================================
//  SETTINGS: small player preferences, remembered across visits (localStorage).
//    hints   show a nudge about each Supe's weakness before Hughie finds it (off by default)
// =======================================================================================

const HINTS_KEY = "boys-hints";

export function getHints() {
  try {
    return localStorage.getItem(HINTS_KEY) === "1";
  } catch {
    return false;
  }
}

export function setHints(on) {
  try {
    localStorage.setItem(HINTS_KEY, on ? "1" : "0");
  } catch {
    /* private mode etc. The toggle still works for this visit */
  }
}

// Wire a fixed-width toggle button ("HINTS ON" / "HINTS OFF") to the setting
export function setupHintsToggle(button, onChange) {
  let on = getHints();
  const paint = () => {
    button.querySelector(".toggle-label").textContent = on ? "HINTS ON" : "HINTS OFF";
    button.setAttribute("aria-pressed", String(on));
    button.setAttribute("aria-label", on ? "Hints on" : "Hints off");
  };
  button.addEventListener("click", () => {
    on = !on;
    setHints(on);
    paint();
    onChange(on);
  });
  paint();
  return { get on() { return on; } };
}
