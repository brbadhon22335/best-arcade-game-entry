// Lantern Drift — the loop that ties it together: screens, input, the fixed
// river step, and the screenshot mode (?shot=title|play|wave|over&seed=N stages
// one deterministic frame and holds it still for the camera).
import { FIELD, STEP } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createWorld, EVENT_GOLDEN, EVENT_HIT, EVENT_NEAR_MISS, EVENT_OVER, EVENT_PICKUP, EVENT_WAVE } from './river.js';
import { SCREEN_OVER, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE, render } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') ?? 1) || 1;

const audio = createAudio();
const input = createInput(canvas);
const world = createWorld(seed);

function loadBest() {
  try {
    return Number(window.localStorage.getItem('lantern-drift-best') ?? 0) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem('lantern-drift-best', String(value));
  } catch {
    // The hosted page may refuse storage; the best score is garnish, not the game.
  }
}

let screen = SCREEN_TITLE;
let best = loadBest();
let lastStatus = '';
let accumulator = 0;
let lastTime = 0;

function announce() {
  const state = world.state;
  const text = screen === SCREEN_PLAY
    ? `Score ${state.score}, ${state.lives} lanterns left, wave ${state.wave}`
    : screen === SCREEN_OVER
      ? `Game over. Final score ${state.score}. Best ${Math.max(best, state.score)}.`
      : 'Lantern Drift. Press Enter to set sail.';
  if (text !== lastStatus) {
    statusLine.textContent = text;
    lastStatus = text;
  }
}

function handleEvents(events) {
  const state = world.state;
  if (events & EVENT_PICKUP) audio.pickup(state.multiplier);
  if (events & EVENT_GOLDEN) audio.golden();
  if (events & EVENT_NEAR_MISS) audio.nearMiss();
  if (events & EVENT_HIT) audio.hit();
  if (events & EVENT_WAVE) audio.wave();
  if (events & EVENT_OVER) {
    audio.gameOver();
    best = Math.max(best, state.score);
    saveBest(best);
    screen = SCREEN_OVER;
  }
}

function frame(time) {
  const dt = Math.min(0.1, (time - lastTime) / 1000 || 0);
  lastTime = time;
  const keys = input.poll();
  if (keys.pause && screen === SCREEN_PLAY) screen = SCREEN_PAUSE;
  else if (keys.pause && screen === SCREEN_PAUSE) screen = SCREEN_PLAY;
  audio.unlock();

  if (screen === SCREEN_TITLE) {
    if (keys.start) {
      world.reset(best);
      screen = SCREEN_PLAY;
    } else {
      // Attract mode: the river drifts behind the title.
      world.step(STEP, 0, false);
      if (world.state.items.length > 40) world.reset(best);
    }
  } else if (screen === SCREEN_PLAY) {
    let steer = 0;
    if (keys.left) steer -= 1;
    if (keys.right) steer += 1;
    if (steer === 0 && keys.mouseActive && keys.mouseX !== null) {
      steer = Math.max(-1, Math.min(1, (keys.mouseX - world.state.boat.x) / 120));
    }
    accumulator += dt;
    while (accumulator >= STEP) {
      const events = world.step(STEP, steer, keys.dash);
      handleEvents(events);
      accumulator -= STEP;
      if (world.state.over) {
        accumulator = 0;
        break;
      }
    }
  } else if (screen === SCREEN_OVER) {
    if (keys.restart) {
      world.reset(best);
      screen = SCREEN_PLAY;
    }
  }

  render(ctx, world.state, screen);
  announce();
  window.requestAnimationFrame(frame);
}

if (shot) {
  // Screenshot mode: stage the scene once and hold the frame still.
  const staged = stageShot(shot, world);
  screen = staged.screen;
  if (screen === SCREEN_OVER) best = Math.max(best, world.state.score);
  render(ctx, world.state, screen);
  announce();
} else {
  world.reset(best);
  window.requestAnimationFrame((time) => {
    lastTime = time;
    window.requestAnimationFrame(frame);
  });
}
