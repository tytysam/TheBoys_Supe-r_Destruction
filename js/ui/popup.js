// =======================================================================================
//  STATUS POPUPS: a small explainer next to a badge on hover, keyboard focus or tap.
//  One shared element on <body>, because the battlefield clips anything that overflows it.
// =======================================================================================

const GAP = 8; // px between the nameplate and the popup, and from the screen edges

export function createPopup() {
  const box = document.createElement("div");
  box.className = "status-popup ff-style";
  box.hidden = true;
  box.setAttribute("aria-hidden", "true"); // the badge's own label already says all this
  document.body.append(box);

  const texts = new WeakMap(); // badge -> popup text
  let shownFor = null;

  function show(anchor) {
    if (anchor.disabled || !texts.has(anchor)) return;
    shownFor = anchor;
    box.textContent = texts.get(anchor);
    box.hidden = false;
    const at = anchor.getBoundingClientRect();
    // below the whole nameplate, so it never covers the INTEL / NEXT rows
    const plate = (anchor.closest(".enemy-plate") ?? anchor).getBoundingClientRect();
    const left = Math.min(at.left, window.innerWidth - box.offsetWidth - GAP);
    const below = plate.bottom + GAP;
    const fits = below + box.offsetHeight + GAP <= window.innerHeight;
    box.style.left = `${Math.max(GAP, left)}px`;
    box.style.top = `${fits ? below : Math.max(GAP, plate.top - box.offsetHeight - GAP)}px`;
  }

  // Hide the popup (or, given a badge, only if it's that badge's popup)
  function hide(anchor = shownFor) {
    if (anchor !== shownFor) return;
    shownFor = null;
    box.hidden = true;
  }

  // Give a badge its popup text. Safe to call again whenever the text changes.
  function attach(anchor, text) {
    const isNew = !texts.has(anchor);
    texts.set(anchor, text);
    anchor.setAttribute("aria-label", `${anchor.textContent}: ${text}`);
    if (shownFor === anchor) show(anchor);
    if (!isNew) return;
    anchor.addEventListener("mouseenter", () => show(anchor));
    anchor.addEventListener("focus", () => show(anchor));
    anchor.addEventListener("click", () => show(anchor)); // Safari doesn't focus on tap
    anchor.addEventListener("mouseleave", () => {
      if (document.activeElement !== anchor) hide(anchor);
    });
    anchor.addEventListener("blur", () => hide(anchor));
  }

  document.addEventListener("pointerdown", (e) => {
    if (shownFor && !shownFor.contains(e.target)) hide();
  });
  window.addEventListener("scroll", () => hide(), { passive: true });
  window.addEventListener("resize", () => hide());
  // Esc closes the popup first, before it means "back" in the target picker
  window.addEventListener(
    "keydown",
    (e) => {
      if (e.key !== "Escape" || !shownFor) return;
      e.stopPropagation();
      hide();
    },
    { capture: true }
  );

  return { attach, hide };
}
