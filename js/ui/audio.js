// =======================================================================================
//  AUDIO: browsers block autoplay, so music starts on the first click/keypress.
//  The ♪ toggle remembers your choice across pages and visits (localStorage).
// =======================================================================================

const STORAGE_KEY = "boys-music-muted";
const VOLUME = 0.4; // a "won't-accidentally-blow-someone's-ears-out" volume

const readMuted = () => {
  try {
    return localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
};

const saveMuted = (muted) => {
  try {
    localStorage.setItem(STORAGE_KEY, muted ? "1" : "0");
  } catch {
    /* private mode etc. Not worth crashing over */
  }
};

export function setupAudio(audioEl, toggleBtn) {
  audioEl.volume = VOLUME;
  let muted = readMuted();
  let unlocked = false; // browsers only allow play() after the first gesture

  const paint = () => {
    // Only the label changes: the button reserves room for the widest one (no layout shift)
    const label = toggleBtn.querySelector(".toggle-label") ?? toggleBtn;
    label.textContent = muted ? "♪ OFF" : "♪ ON";
    toggleBtn.setAttribute("aria-pressed", String(!muted));
    toggleBtn.setAttribute("aria-label", muted ? "Music off" : "Music on");
  };

  const play = () => {
    unlocked = true;
    if (!muted && audioEl.paused) audioEl.play().catch(() => {});
  };

  // Switch to another song (intro card, battle, boss, defeat...). Same song = keep going.
  const track = (src, { loop = true } = {}) => {
    const url = new URL(src, document.baseURI).href;
    audioEl.loop = loop;
    if (audioEl.src !== url) {
      audioEl.src = url;
      audioEl.currentTime = 0;
    }
    if (unlocked) play();
  };

  // First gesture anywhere (except on the toggle itself) starts the music
  const onGesture = (e) => {
    if (e.target.closest?.("#audio-toggle")) return;
    play();
  };
  document.addEventListener("pointerdown", onGesture, true);
  document.addEventListener("keydown", onGesture, true);

  toggleBtn.addEventListener("click", () => {
    muted = !muted;
    saveMuted(muted);
    if (muted) audioEl.pause();
    else play();
    paint();
  });

  paint();
  return { play, track };
}
