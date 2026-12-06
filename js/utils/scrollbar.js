const DEFAULT_IDLE_DELAY_MS = 1400;

let initialized = false;
let idleTimerId = 0;
let playerActive = false;
let currentDelayMs = DEFAULT_IDLE_DELAY_MS;

function scheduleIdleFade() {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (idleTimerId) {
    window.clearTimeout(idleTimerId);
    idleTimerId = 0;
  }
  if (playerActive) {
    root.classList.add('is-scrollbar-idle');
    return;
  }
  root.classList.remove('is-scrollbar-idle');
  idleTimerId = window.setTimeout(() => {
    if (!playerActive) {
      root.classList.add('is-scrollbar-idle');
    }
  }, currentDelayMs);
}

export function setPlayerActive(active) {
  playerActive = Boolean(active);
  if (typeof document === 'undefined') return playerActive;

  const root = document.documentElement;
  root.classList.toggle('is-player-active', playerActive);

  if (playerActive) {
    if (idleTimerId) {
      window.clearTimeout(idleTimerId);
      idleTimerId = 0;
    }
    root.classList.add('is-scrollbar-idle');
  } else {
    scheduleIdleFade();
  }
  return playerActive;
}

export function initAutoHideScrollbar({ idleDelayMs = DEFAULT_IDLE_DELAY_MS } = {}) {
  currentDelayMs = Math.max(400, Number(idleDelayMs) || DEFAULT_IDLE_DELAY_MS);
  if (typeof window === 'undefined' || initialized) return;
  initialized = true;

  const events = ['scroll', 'wheel', 'mousemove', 'pointerdown', 'keydown'];
  events.forEach((evt) => {
    window.addEventListener(evt, scheduleIdleFade, { passive: true });
  });

  scheduleIdleFade();
}
