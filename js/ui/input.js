// =======================================================================================
//  KEYBOARD
//    Space / Enter   advance the dialog box
//    ↑ / ↓           move through the command menu (Enter picks)
//    1–9             pick that menu entry
//    Esc             back out of the target picker
// =======================================================================================

export function setupInput({ dialog, isBlocked, onBack }) {
  document.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || isBlocked()) return;

    if (dialog.isWaiting()) {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        dialog.advance();
      }
      return;
    }

    const buttons = [...document.querySelectorAll("#command-list button")];
    if (buttons.length === 0) return;
    const current = buttons.indexOf(document.activeElement);

    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      const next = current === -1 ? 0 : (current + step + buttons.length) % buttons.length;
      buttons[next].focus();
    } else if (/^[1-9]$/.test(e.key)) {
      const btn = buttons[Number(e.key) - 1];
      if (btn && !btn.classList.contains("back")) {
        e.preventDefault();
        btn.focus();
        btn.click();
      }
    } else if (e.key === "Escape") {
      onBack();
    }
  });
}
