// Lantern Drift — keyboard and mouse input, read once per frame. The boat
// steers with ArrowLeft/ArrowRight or A/D, dashes with Space or a click, and
// follows the pointer when the mouse moves. Enter starts, R restarts, P pauses.
export function createInput(canvas) {
  const keys = new Set();
  const state = {
    left: false,
    right: false,
    dash: false,
    start: false,
    restart: false,
    pause: false,
    mouseX: null,
    mouseActive: false,
  };
  let dashQueued = false;
  let startQueued = false;
  let restartQueued = false;
  let pauseQueued = false;

  const down = (event) => {
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Space') {
      dashQueued = true;
      event.preventDefault();
    }
    if (event.code === 'Enter') startQueued = true;
    if (event.code === 'KeyR') restartQueued = true;
    if (event.code === 'KeyP') pauseQueued = true;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.code)) event.preventDefault();
  };
  const up = (event) => keys.delete(event.code);
  const mouseMove = (event) => {
    const rect = canvas.getBoundingClientRect();
    state.mouseX = ((event.clientX - rect.left) / rect.width) * 1280;
    state.mouseActive = true;
  };
  const mouseDown = () => {
    dashQueued = true;
    startQueued = true;
    restartQueued = true;
  };
  const blur = () => keys.clear();

  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', blur);
  canvas.addEventListener('pointermove', mouseMove);
  canvas.addEventListener('pointerdown', mouseDown);

  return {
    state,
    /** Refresh the held-key view and consume the one-shot queues. Call once per frame. */
    poll() {
      state.left = keys.has('ArrowLeft') || keys.has('KeyA');
      state.right = keys.has('ArrowRight') || keys.has('KeyD');
      state.dash = dashQueued;
      state.start = startQueued;
      state.restart = restartQueued;
      state.pause = pauseQueued;
      dashQueued = false;
      startQueued = false;
      restartQueued = false;
      pauseQueued = false;
      return state;
    },
  };
}
