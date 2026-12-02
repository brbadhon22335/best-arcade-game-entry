// Lantern Drift — the screenshot scenes behind ?shot=title|play|wave|over. Each
// one plays the real rules forward from a fresh world for a fixed number of
// steps, steered by a simple autopilot, so the frame is what a short game really
// looks like and the same seed always gives the same frame.
import { FIELD, STEP } from './config.js';
import { EVENT_OVER } from './river.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const TITLE_SECONDS = 5;
const PLAY_SECONDS = 24;
const WAVE_SECONDS = 62;
const OVER_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;
/** How far ahead, in seconds, the autopilot checks each way it could move. */
const HORIZON_PLAY = 0.7;
const HORIZON_OVER = 0.22;
const DIRECTIONS = [0, -1, 1];
/** Extra room, in pixels, it keeps between the boat and a mine or log. */
const MARGIN = 12;

/** Seconds until moving in `direction` runs the boat into a mine or log; Infinity when it never does. */
function timeToHit(state, direction, horizon) {
  const boat = state.boat;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = Math.min(FIELD.width - 40, Math.max(40, boat.x + direction * 520 * t));
    for (const item of state.items) {
      if (!item.active) continue;
      const y = item.y + item.speed * t;
      if (item.kind === 'mine') {
        const dx = item.x - x;
        const dy = y - boat.y;
        const reach = item.radius + 26 + MARGIN;
        if (dx * dx + dy * dy < reach * reach) return t;
      } else if (item.kind === 'log') {
        if (y + item.height / 2 > boat.y - 26 && y - item.height / 2 < boat.y + 26 && item.x - item.width / 2 < x + 26 + MARGIN && item.x + item.width / 2 > x - 26 - MARGIN) return t;
      }
    }
  }
  return Infinity;
}

/** Of the safe ways to move, the one toward the lowest firefly (or the centre); else the one hit last. */
function autopilot(state, horizon) {
  const boat = state.boat;
  let firefly = null;
  for (const item of state.items) {
    if (!item.active || (item.kind !== 'firefly' && item.kind !== 'golden')) continue;
    if (firefly === null || item.y > firefly.y) firefly = item;
  }
  const target = firefly === null ? FIELD.width / 2 : firefly.x;
  const centre = boat.x;
  const wanted = target > centre + 10 ? 1 : target < centre - 10 ? -1 : 0;
  let best = wanted;
  let bestTime = timeToHit(state, wanted, horizon);
  for (const direction of DIRECTIONS) {
    if (bestTime === Infinity) break;
    const time = timeToHit(state, direction, horizon);
    if (time > bestTime) {
      bestTime = time;
      best = direction;
    }
  }
  return best;
}

/**
 * Set `world` to the named scene (title, play, wave or over; any other name is
 * title) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset(0);
  if (name !== 'play' && name !== 'wave' && name !== 'over') {
    for (let i = 0; i < TITLE_SECONDS / STEP; i += 1) world.step(STEP, 0, false);
    return { screen: SCREEN_TITLE };
  }
  const seconds = name === 'wave' ? WAVE_SECONDS : name === 'over' ? OVER_LIMIT_SECONDS : PLAY_SECONDS;
  const horizon = name === 'over' ? HORIZON_OVER : HORIZON_PLAY;
  for (let i = 0; i < seconds / STEP; i += 1) {
    const events = world.step(STEP, autopilot(world.state, horizon), false);
    if (events & EVENT_OVER) break;
    if (name === 'play' && world.state.elapsed >= PLAY_SECONDS) break;
    if (name === 'wave' && world.state.elapsed >= WAVE_SECONDS) break;
  }
  const over = world.state.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY };
}
