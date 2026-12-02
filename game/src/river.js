// Lantern Drift — the river itself: the boat, the things that drift down it,
// and the rules that turn them into a score. Pure logic, no drawing: render.js
// reads this state and paints it. Everything here runs on the fixed STEP so a
// seeded run replays exactly.
import { BOAT, COLORS, FIELD, LIVES, RIVER, SCORE, STEP } from './config.js';
import { createRandom } from './random.js';

export const EVENT_PICKUP = 1;
export const EVENT_GOLDEN = 2;
export const EVENT_NEAR_MISS = 4;
export const EVENT_HIT = 8;
export const EVENT_OVER = 16;
export const EVENT_WAVE = 32;

const SPAWN_MARGIN = 70;

function gap(base, floor, wave) {
  return Math.max(floor, base - (wave - 1) * 0.09);
}

export function createWorld(seed) {
  const random = createRandom(seed);
  const state = freshState();

  function freshState() {
    return {
      boat: {
        x: FIELD.width / 2,
        y: BOAT.y,
        vx: 0,
        dashTime: 0,
        dashCooldown: 0,
        invulnerable: 0,
      },
      items: [],
      floaters: [],
      particles: [],
      score: 0,
      combo: 0,
      comboTimer: 0,
      multiplier: 1,
      lives: LIVES,
      wave: 1,
      elapsed: 0,
      fireflies: 0,
      nearMisses: 0,
      hits: 0,
      over: false,
      shake: 0,
      flash: 0,
      spawnFirefly: 0.4,
      spawnMine: 1.4,
      spawnLog: 2.8,
      best: 0,
    };
  }

  function reset(best = 0) {
    Object.assign(state, freshState());
    state.best = best;
  }

  function spawnFirefly() {
    const golden = random.chance(RIVER.goldenChance);
    state.items.push({
      kind: golden ? 'golden' : 'firefly',
      x: random.range(SPAWN_MARGIN, FIELD.width - SPAWN_MARGIN),
      y: -20,
      speed: RIVER.fireflySpeed + RIVER.fireflySpeedPerWave * (state.wave - 1),
      swayPhase: random.range(0, Math.PI * 2),
      swayAmp: random.range(14, 42),
      radius: golden ? 13 : 9,
      active: true,
      scored: false,
    });
  }

  function spawnMine() {
    state.items.push({
      kind: 'mine',
      x: random.range(SPAWN_MARGIN, FIELD.width - SPAWN_MARGIN),
      y: -30,
      speed: RIVER.mineSpeed + RIVER.mineSpeedPerWave * (state.wave - 1),
      swayPhase: 0,
      swayAmp: 0,
      radius: 22,
      active: true,
      scored: false,
    });
  }

  function spawnLog() {
    state.items.push({
      kind: 'log',
      x: random.range(SPAWN_MARGIN + 40, FIELD.width - SPAWN_MARGIN - 40),
      y: -24,
      speed: RIVER.logSpeed + RIVER.logSpeedPerWave * (state.wave - 1),
      swayPhase: random.range(0, Math.PI * 2),
      swayAmp: random.range(6, 16),
      width: random.range(92, 150),
      height: 26,
      radius: 0,
      active: true,
      scored: false,
    });
  }

  function addFloater(x, y, text, color) {
    state.floaters.push({ x, y, text, color, life: 1 });
  }

  function burst(x, y, color, count) {
    for (let i = 0; i < count; i += 1) {
      const angle = random.range(0, Math.PI * 2);
      const speed = random.range(40, 220);
      state.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        life: random.range(0.4, 0.9),
        maxLife: 0.9,
        color,
        radius: random.range(2, 5),
      });
    }
  }

  function circleHitsRect(cx, cy, radius, rx, ry, rw, rh) {
    const nearestX = Math.max(rx, Math.min(cx, rx + rw));
    const nearestY = Math.max(ry, Math.min(cy, ry + rh));
    const dx = cx - nearestX;
    const dy = cy - nearestY;
    return dx * dx + dy * dy < radius * radius;
  }

  function loseLife() {
    state.lives -= 1;
    state.hits += 1;
    state.combo = 0;
    state.multiplier = 1;
    state.comboTimer = 0;
    state.boat.invulnerable = 2;
    state.shake = 0.45;
    state.flash = 0.5;
    burst(state.boat.x, state.boat.y, COLORS.danger, 26);
    if (state.lives <= 0) {
      state.over = true;
      state.shake = 0.8;
    }
  }

  /**
   * Advance the river one fixed step. `steer` is -1, 0 or 1 (or a fraction when
   * the mouse drives), `wantDash` fires the gust. Returns an event bitmask.
   */
  function step(dt, steer, wantDash) {
    if (state.over) return 0;
    let events = 0;
    state.elapsed += dt;
    const wave = 1 + Math.floor(state.elapsed / RIVER.waveSeconds);
    if (wave !== state.wave) {
      state.wave = wave;
      events |= EVENT_WAVE;
    }

    const boat = state.boat;
    if (wantDash && boat.dashCooldown <= 0) {
      boat.dashTime = BOAT.dashSeconds;
      boat.dashCooldown = BOAT.dashCooldown;
    }
    boat.dashTime = Math.max(0, boat.dashTime - dt);
    boat.dashCooldown = Math.max(0, boat.dashCooldown - dt);
    boat.invulnerable = Math.max(0, boat.invulnerable - dt);
    const topSpeed = boat.dashTime > 0 ? BOAT.dashSpeed : BOAT.speed;
    const targetVx = steer * topSpeed;
    const accel = BOAT.accel * dt;
    if (boat.vx < targetVx) boat.vx = Math.min(targetVx, boat.vx + accel);
    else if (boat.vx > targetVx) boat.vx = Math.max(targetVx, boat.vx - accel);
    boat.x = Math.min(FIELD.width - 40, Math.max(40, boat.x + boat.vx * dt));

    // Spawn director: gaps tighten as the waves rise.
    state.spawnFirefly -= dt;
    state.spawnMine -= dt;
    state.spawnLog -= dt;
    if (state.spawnFirefly <= 0) {
      spawnFirefly();
      state.spawnFirefly = gap(RIVER.fireflyGap, RIVER.fireflyGapFloor, state.wave) * random.range(0.7, 1.3);
    }
    if (state.spawnMine <= 0) {
      spawnMine();
      state.spawnMine = gap(RIVER.mineGap, RIVER.mineGapFloor, state.wave) * random.range(0.75, 1.25);
    }
    if (state.spawnLog <= 0) {
      spawnLog();
      state.spawnLog = gap(RIVER.logGap, RIVER.logGapFloor, state.wave) * random.range(0.8, 1.2);
    }

    // Drift everything down; fireflies and logs sway with the current.
    for (const item of state.items) {
      if (!item.active) continue;
      item.y += item.speed * dt;
      if (item.kind === 'firefly' || item.kind === 'golden') {
        item.x += Math.sin(state.elapsed * 1.7 + item.swayPhase) * item.swayAmp * dt;
      } else if (item.kind === 'log') {
        item.x += Math.sin(state.elapsed * 0.9 + item.swayPhase) * item.swayAmp * dt;
      }
      if (item.y > FIELD.height + 70) item.active = false;
    }

    // Near misses: a mine or log that slips past the boat close by pays for nerve.
    for (const item of state.items) {
      if (!item.active || item.scored) continue;
      if (item.kind !== 'mine' && item.kind !== 'log') continue;
      const passed = item.y - (item.kind === 'log' ? item.height / 2 : 0) > boat.y + BOAT.height / 2;
      if (!passed) continue;
      item.scored = true;
      const dx = Math.abs(item.x - boat.x);
      if (dx < SCORE.nearMissDistance + (item.kind === 'log' ? item.width / 2 : item.radius)) {
        state.score += SCORE.nearMiss;
        state.nearMisses += 1;
        events |= EVENT_NEAR_MISS;
        addFloater(boat.x, boat.y - 46, `+${SCORE.nearMiss} close!`, COLORS.dimText);
      }
    }

    // Collisions with the boat.
    for (const item of state.items) {
      if (!item.active) continue;
      if (item.kind === 'firefly' || item.kind === 'golden') {
        const dx = item.x - boat.x;
        const dy = item.y - boat.y;
        const reach = item.radius + BOAT.radius;
        if (dx * dx + dy * dy < reach * reach) {
          item.active = false;
          state.fireflies += 1;
          state.combo += 1;
          state.comboTimer = SCORE.comboWindowSeconds;
          state.multiplier = Math.min(SCORE.maxMultiplier, 1 + state.combo - 1);
          const value = (item.kind === 'golden' ? SCORE.golden : SCORE.firefly) * state.multiplier;
          state.score += value;
          events |= item.kind === 'golden' ? EVENT_GOLDEN : EVENT_PICKUP;
          addFloater(item.x, item.y - 18, `+${value}`, item.kind === 'golden' ? COLORS.golden : COLORS.firefly);
          burst(item.x, item.y, item.kind === 'golden' ? COLORS.golden : COLORS.firefly, item.kind === 'golden' ? 22 : 10);
        }
        continue;
      }
      if (boat.invulnerable > 0) continue;
      let hit = false;
      if (item.kind === 'mine') {
        const dx = item.x - boat.x;
        const dy = item.y - boat.y;
        const reach = item.radius + BOAT.radius - 6;
        hit = dx * dx + dy * dy < reach * reach;
      } else if (item.kind === 'log') {
        hit = circleHitsRect(boat.x, boat.y, BOAT.radius - 4, item.x - item.width / 2, item.y - item.height / 2, item.width, item.height);
      }
      if (hit) {
        item.active = false;
        loseLife();
        events |= EVENT_HIT;
        if (state.over) events |= EVENT_OVER;
        break;
      }
    }

    // Combo clock.
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) {
        state.combo = 0;
        state.multiplier = 1;
      }
    }

    // Floaters and particles age out.
    for (const floater of state.floaters) {
      floater.y -= 34 * dt;
      floater.life -= dt * 0.9;
    }
    state.floaters = state.floaters.filter((f) => f.life > 0);
    for (const p of state.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
      p.life -= dt;
    }
    state.particles = state.particles.filter((p) => p.life > 0);
    state.items = state.items.filter((item) => item.active);
    state.shake = Math.max(0, state.shake - dt);
    state.flash = Math.max(0, state.flash - dt);
    return events;
  }

  return { state, reset, step, STEP };
}
