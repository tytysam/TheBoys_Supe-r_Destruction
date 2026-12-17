// =======================================================================================
//  DIALOG BOX: FF-style text box. Messages type out one at a time; the player clicks /
//  presses Space or Enter to finish typing, then again to move on. Everything said also
//  goes into the battle log.
// =======================================================================================

const CHAR_DELAY_MS = 16;
const reducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function createDialog({ root, textEl, nextEl, logList }) {
  let typing = null; // { timer, full }
  let pendingResolve = null;

  const showNext = (on) => nextEl.classList.toggle("visible", on);

  function finishTyping() {
    if (!typing) return;
    clearInterval(typing.timer);
    textEl.textContent = typing.full;
    typing = null;
    showNext(true);
  }

  function typeOut(text) {
    textEl.textContent = "";
    showNext(false);
    if (reducedMotion()) {
      textEl.textContent = text;
      showNext(true);
      return;
    }
    let i = 0;
    typing = {
      full: text,
      timer: setInterval(() => {
        i += 1;
        textEl.textContent = text.slice(0, i);
        if (i >= text.length) finishTyping();
      }, CHAR_DELAY_MS),
    };
  }

  function log(text) {
    const li = document.createElement("li");
    li.textContent = text;
    logList.append(li);
    logList.parentElement.scrollTop = logList.parentElement.scrollHeight;
  }

  const api = {
    // Show a message and wait for the player to dismiss it
    say(text) {
      log(text);
      root.classList.add("waiting");
      // Blank lines read fine in the log but waste a line in the fixed-height box
      typeOut(text.replace(/\n{2,}/g, "\n"));
      return new Promise((resolve) => {
        pendingResolve = resolve;
      });
    },

    // Show a prompt that doesn't need dismissing ("What will Butcher do?")
    idle(text) {
      finishTyping();
      root.classList.remove("waiting");
      textEl.textContent = text;
      showNext(false);
    },

    // Click / Space / Enter
    advance() {
      if (typing) return finishTyping();
      if (!pendingResolve) return;
      const resolve = pendingResolve;
      pendingResolve = null;
      root.classList.remove("waiting");
      showNext(false);
      resolve();
    },

    isWaiting: () => pendingResolve !== null,

    reset() {
      finishTyping();
      pendingResolve = null;
      root.classList.remove("waiting");
      textEl.textContent = "";
      showNext(false);
      logList.replaceChildren();
    },
  };

  root.addEventListener("click", (e) => {
    if (e.target.closest(".log-toggle")) return;
    api.advance();
  });

  return api;
}
