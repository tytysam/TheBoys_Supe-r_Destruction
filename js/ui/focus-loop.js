// =======================================================================================
//  FOCUS LOOP: Tab / Shift+Tab cycle through the page's controls instead of escaping
//  to the browser's address bar. With a popup open, focus stays inside the popup.
// =======================================================================================

const FOCUSABLE = 'a[href], button:not([disabled]), summary, input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

// What Tab should cycle through right now: the open popup, or else the whole page
function focusRoot() {
  return [...document.querySelectorAll(".modal-backdrop")].find((m) => !m.hidden) ?? document.body;
}

function focusables(root) {
  return [...root.querySelectorAll(FOCUSABLE)].filter(
    (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden"
  );
}

export function setupFocusLoop() {
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Tab" || e.metaKey || e.ctrlKey || e.altKey) return;
    const items = focusables(focusRoot());
    if (items.length === 0) return;
    const first = items[0];
    const last = items.at(-1);
    const current = document.activeElement;
    const outside = !items.includes(current);

    if (e.shiftKey && (current === first || outside)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (current === last || outside)) {
      e.preventDefault();
      first.focus();
    }
  });
}
