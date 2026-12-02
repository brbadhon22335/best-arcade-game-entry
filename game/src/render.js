// Lantern Drift — everything the eye sees. One canvas, one painter: the river
// and sky, the boat and its lantern, the things drifting down, the particles,
// and every screen (title, play, pause, game over). Reads the world state and
// never writes it, except for the stars and current streaks it seeds once.
import { BOAT, COLORS, FIELD } from './config.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';

const STARS = (() => {
  const random = createRandom(20261201);
  const stars = [];
  for (let i = 0; i < 90; i += 1) {
    stars.push({ x: random.range(0, FIELD.width), y: random.range(0, 260), r: random.range(0.6, 2), twinkle: random.range(0, Math.PI * 2) });
  }
  return stars;
})();

const STREAKS = (() => {
  const random = createRandom(77);
  const streaks = [];
  for (let i = 0; i < 26; i += 1) {
    streaks.push({ x: random.range(50, FIELD.width - 50), length: random.range(40, 130), speed: random.range(26, 60), offset: random.range(0, FIELD.height), alpha: random.range(0.05, 0.16) });
  }
  return streaks;
})();

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, elapsed) {
  const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  gradient.addColorStop(0, COLORS.skyTop);
  gradient.addColorStop(0.35, COLORS.riverTop);
  gradient.addColorStop(1, COLORS.riverBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  for (const star of STARS) {
    const twinkle = 0.55 + 0.45 * Math.sin(elapsed * 1.4 + star.twinkle);
    ctx.globalAlpha = twinkle;
    ctx.fillStyle = COLORS.star;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Moon, top right, with a shimmering reflection lane on the water.
  const moonX = FIELD.width - 150;
  const moonY = 92;
  const glow = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 120);
  glow.addColorStop(0, 'rgba(244, 232, 193, 0.5)');
  glow.addColorStop(1, 'rgba(244, 232, 193, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(moonX - 120, moonY - 120, 240, 240);
  ctx.fillStyle = COLORS.moon;
  ctx.beginPath();
  ctx.arc(moonX, moonY, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(190, 175, 130, 0.55)';
  ctx.beginPath();
  ctx.arc(moonX - 12, moonY - 8, 7, 0, Math.PI * 2);
  ctx.arc(moonX + 10, moonY + 12, 5, 0, Math.PI * 2);
  ctx.fill();
  // A soft shimmer column on the water beneath the moon.
  const column = ctx.createLinearGradient(0, moonY + 46, 0, moonY + 46 + 210);
  column.addColorStop(0, 'rgba(244, 232, 193, 0.10)');
  column.addColorStop(1, 'rgba(244, 232, 193, 0)');
  ctx.fillStyle = column;
  ctx.fillRect(moonX - 26, moonY + 46, 52, 210);
  ctx.fillStyle = 'rgba(244, 232, 193, 0.08)';
  for (let i = 0; i < 5; i += 1) {
    const w = 44 - i * 5 + Math.sin(elapsed * 1.3 + i * 1.7) * 6;
    ctx.fillRect(moonX - w / 2, moonY + 58 + i * 38, w, 4);
  }
}

function drawRiver(ctx, elapsed) {
  // Slow current streaks drifting down.
  for (const streak of STREAKS) {
    const y = (streak.offset + elapsed * streak.speed) % (FIELD.height + 140) - 70;
    ctx.strokeStyle = `rgba(160, 200, 235, ${streak.alpha})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(streak.x, y);
    ctx.lineTo(streak.x, y + streak.length);
    ctx.stroke();
  }
  // Dark banks with reeds on both edges.
  for (const side of [0, 1]) {
    const x0 = side === 0 ? 0 : FIELD.width - 46;
    ctx.fillStyle = COLORS.bank;
    ctx.fillRect(x0, 0, 46, FIELD.height);
    ctx.fillStyle = COLORS.reed;
    for (let y = 20; y < FIELD.height; y += 46) {
      const lean = Math.sin(elapsed * 0.8 + y) * 4;
      ctx.beginPath();
      ctx.moveTo(x0 + (side === 0 ? 20 : 26), y + 30);
      ctx.quadraticCurveTo(x0 + (side === 0 ? 14 : 32) + lean, y + 12, x0 + (side === 0 ? 22 : 24) + lean, y - 6);
      ctx.lineWidth = 3;
      ctx.strokeStyle = COLORS.reed;
      ctx.stroke();
    }
  }
}

function drawBoat(ctx, state) {
  const boat = state.boat;
  const bob = Math.sin(state.elapsed * 2.2) * 3;
  const tilt = Math.max(-0.16, Math.min(0.16, boat.vx / 3200));
  const blink = boat.invulnerable > 0 && Math.floor(state.elapsed * 12) % 2 === 0;
  ctx.save();
  ctx.translate(boat.x, boat.y + bob);
  ctx.rotate(tilt);
  if (blink) ctx.globalAlpha = 0.35;

  // Warm lantern glow behind the boat.
  const glow = ctx.createRadialGradient(0, -14, 4, 0, -14, 90);
  glow.addColorStop(0, 'rgba(255, 207, 94, 0.55)');
  glow.addColorStop(1, 'rgba(255, 207, 94, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-90, -104, 180, 180);

  // Hull: a little paper boat.
  ctx.fillStyle = BOAT_HULL;
  ctx.beginPath();
  ctx.moveTo(-32, -6);
  ctx.lineTo(32, -6);
  ctx.lineTo(22, 14);
  ctx.lineTo(-22, 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = BOAT_TRIM;
  ctx.fillRect(-32, -8, 64, 4);
  // Mast and lantern.
  ctx.strokeStyle = BOAT_TRIM;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.lineTo(0, -34);
  ctx.stroke();
  ctx.fillStyle = COLORS.lanternGlow;
  ctx.beginPath();
  ctx.arc(0, -40, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7a4d16';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 240, 190, 0.9)';
  ctx.beginPath();
  ctx.arc(0, -40, 5, 0, Math.PI * 2);
  ctx.fill();
  // Dash trail.
  if (boat.dashTime > 0) {
    ctx.fillStyle = 'rgba(255, 207, 94, 0.35)';
    ctx.beginPath();
    ctx.arc(-Math.sign(boat.vx || 1) * 40, 4, 12, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
const BOAT_HULL = '#8a5a2b';
const BOAT_TRIM = '#e8b34b';

function drawItems(ctx, state) {
  for (const item of state.items) {
    if (item.kind === 'firefly' || item.kind === 'golden') {
      const pulse = 0.7 + 0.3 * Math.sin(state.elapsed * 5 + item.swayPhase);
      const color = item.kind === 'golden' ? COLORS.golden : COLORS.firefly;
      const glow = ctx.createRadialGradient(item.x, item.y, 1, item.x, item.y, item.radius * 3.2);
      glow.addColorStop(0, color);
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.globalAlpha = pulse;
      ctx.fillStyle = glow;
      ctx.fillRect(item.x - item.radius * 3.2, item.y - item.radius * 3.2, item.radius * 6.4, item.radius * 6.4);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(item.x, item.y, item.radius * 0.45, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    if (item.kind === 'mine') {
      ctx.save();
      ctx.translate(item.x, item.y);
      ctx.fillStyle = COLORS.mineSpike;
      for (let i = 0; i < 8; i += 1) {
        const angle = (i / 8) * Math.PI * 2 + 0.2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(angle) * 16, Math.sin(angle) * 16);
        ctx.lineTo(Math.cos(angle) * 30, Math.sin(angle) * 30);
        ctx.lineTo(Math.cos(angle + 0.35) * 16, Math.sin(angle + 0.35) * 16);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = COLORS.mine;
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.beginPath();
      ctx.arc(-6, -7, 6, 0, Math.PI * 2);
      ctx.fill();
      const blink = 0.5 + 0.5 * Math.sin(state.elapsed * 4 + item.x);
      ctx.fillStyle = `rgba(255, 90, 78, ${blink})`;
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      continue;
    }
    if (item.kind === 'log') {
      ctx.save();
      ctx.translate(item.x, item.y);
      ctx.fillStyle = COLORS.log;
      roundRect(ctx, -item.width / 2, -item.height / 2, item.width, item.height, 12);
      ctx.fill();
      ctx.strokeStyle = COLORS.logBark;
      ctx.lineWidth = 2;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(-item.width / 2 + 8, i * 7);
        ctx.lineTo(item.width / 2 - 8, i * 7 + 3);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, state) {
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  for (const floater of state.floaters) {
    ctx.globalAlpha = Math.max(0, floater.life);
    ctx.fillStyle = floater.color;
    ctx.fillText(floater.text, floater.x, floater.y);
  }
  ctx.globalAlpha = 1;
}

function drawLanternIcon(ctx, x, y, lit) {
  ctx.save();
  ctx.translate(x, y);
  if (lit) {
    const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, 20);
    glow.addColorStop(0, 'rgba(255, 207, 94, 0.8)');
    glow.addColorStop(1, 'rgba(255, 207, 94, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-20, -20, 40, 40);
  }
  ctx.fillStyle = lit ? COLORS.lanternGlow : '#3a4552';
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7a4d16';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function drawHud(ctx, state) {
  ctx.save();
  ctx.fillStyle = COLORS.hudPanel;
  roundRect(ctx, 12, 12, FIELD.width - 24, 64, 12);
  ctx.fill();

  // Lives, top left, as lanterns.
  ctx.fillStyle = COLORS.dimText;
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('LIVES', 28, 34);
  for (let i = 0; i < 3; i += 1) drawLanternIcon(ctx, 44 + i * 30, 52, i < state.lives);

  // Score, top centre.
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, 50);
  ctx.font = 'bold 12px Georgia, serif';
  ctx.fillStyle = COLORS.dimText;
  ctx.fillText('SCORE', FIELD.width / 2, 24);

  // Wave, top right.
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText(`WAVE ${state.wave}`, FIELD.width - 28, 44);
  ctx.font = 'bold 12px Georgia, serif';
  ctx.fillStyle = COLORS.dimText;
  ctx.fillText(`${Math.floor(state.elapsed)}s`, FIELD.width - 28, 64);

  // Combo meter under the score.
  if (state.multiplier > 1) {
    const width = 120;
    const x = FIELD.width / 2 - width / 2;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
    roundRect(ctx, x, 84, width, 8, 4);
    ctx.fill();
    ctx.fillStyle = COLORS.firefly;
    roundRect(ctx, x, 84, width * (state.comboTimer / 4), 8, 4);
    ctx.fill();
    ctx.fillStyle = COLORS.firefly;
    ctx.font = 'bold 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`COMBO x${state.multiplier}`, FIELD.width / 2, 116);
  }
  ctx.restore();
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(4, 10, 20, 0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.lanternGlow;
  ctx.font = 'bold 84px Georgia, serif';
  ctx.fillText('LANTERN DRIFT', FIELD.width / 2, 260);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'italic 26px Georgia, serif';
  ctx.fillText('Guide the little lantern-boat down the night river.', FIELD.width / 2, 310);
  ctx.font = '20px Georgia, serif';
  ctx.fillStyle = COLORS.dimText;
  ctx.fillText('Catch fireflies to score — chains raise your combo. Dodge mines and logs.', FIELD.width / 2, 360);
  ctx.fillText('Near misses pay +5. Golden fireflies pay 50. Three lanterns stand between you and the dark.', FIELD.width / 2, 392);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('Steer:  ←  →  or mouse  •  Dash: Space or click  •  Pause: P', FIELD.width / 2, 452);
  const pulse = 0.6 + 0.4 * Math.sin(state.elapsed * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = COLORS.lanternGlow;
  ctx.font = 'bold 28px Georgia, serif';
  ctx.fillText('Press Enter or click to set sail', FIELD.width / 2, 530);
  ctx.globalAlpha = 1;
  if (state.best > 0) {
    ctx.fillStyle = COLORS.dimText;
    ctx.font = '20px Georgia, serif';
    ctx.fillText(`Best score: ${state.best}`, FIELD.width / 2, 580);
  }
}

function drawOver(ctx, state) {
  ctx.fillStyle = 'rgba(4, 8, 16, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.danger;
  ctx.font = 'bold 72px Georgia, serif';
  ctx.fillText('THE RIVER WINS', FIELD.width / 2, 250);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText('Final score', FIELD.width / 2, 320);
  ctx.fillStyle = COLORS.lanternGlow;
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText(String(state.score), FIELD.width / 2, 392);
  ctx.fillStyle = COLORS.dimText;
  ctx.font = '22px Georgia, serif';
  ctx.fillText(`Wave ${state.wave}  •  ${state.fireflies} fireflies caught  •  ${state.nearMisses} near misses`, FIELD.width / 2, 448);
  ctx.fillText(`Best score: ${Math.max(state.best, state.score)}`, FIELD.width / 2, 486);
  const pulse = 0.6 + 0.4 * Math.sin(state.elapsed * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = COLORS.lanternGlow;
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText('Press R or click to sail again', FIELD.width / 2, 560);
  ctx.globalAlpha = 1;
}

function drawPause(ctx) {
  ctx.fillStyle = 'rgba(4, 8, 16, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 56px Georgia, serif';
  ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2);
  ctx.font = '20px Georgia, serif';
  ctx.fillStyle = COLORS.dimText;
  ctx.fillText('Press P to keep drifting', FIELD.width / 2, FIELD.height / 2 + 44);
}

/** Paint one frame of `screen` over `state`. */
export function render(ctx, state, screen) {
  ctx.save();
  if (state.shake > 0) {
    const mag = state.shake * 14;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }
  drawSky(ctx, state.elapsed);
  drawRiver(ctx, state.elapsed);
  drawItems(ctx, state);
  drawParticles(ctx, state);
  if (screen === SCREEN_PLAY || screen === SCREEN_PAUSE) drawBoat(ctx, state);
  drawFloaters(ctx, state);
  if (screen === SCREEN_PLAY || screen === SCREEN_PAUSE || screen === SCREEN_OVER) drawHud(ctx, state);
  if (screen === SCREEN_TITLE) drawTitle(ctx, state);
  if (screen === SCREEN_OVER) drawOver(ctx, state);
  if (screen === SCREEN_PAUSE) drawPause(ctx);
  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255, 60, 50, ${state.flash * 0.35})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
  ctx.restore();
}
