// Lantern Drift — tuning and layout constants. One place for every number the
// river, the boat and the spawn director use, so a wave or a speed can be tuned
// without touching the rules.
export const FIELD = { width: 1280, height: 800 };
export const STEP = 1 / 60;

export const BOAT = {
  y: 690,
  width: 64,
  height: 34,
  radius: 26,
  speed: 520,
  dashSpeed: 980,
  dashSeconds: 0.35,
  dashCooldown: 1.2,
  accel: 4200,
};

export const RIVER = {
  // Item fall speeds grow with the wave: base + perWave * (wave - 1).
  fireflySpeed: 95,
  fireflySpeedPerWave: 9,
  mineSpeed: 130,
  mineSpeedPerWave: 20,
  logSpeed: 105,
  logSpeedPerWave: 14,
  waveSeconds: 20,
  // Spawn gaps in seconds; each shrinks as waves rise, never below its floor.
  fireflyGap: 0.85,
  fireflyGapFloor: 0.45,
  mineGap: 1.7,
  mineGapFloor: 0.8,
  logGap: 3.6,
  logGapFloor: 2.0,
  goldenChance: 0.04,
};

export const SCORE = {
  firefly: 10,
  golden: 50,
  nearMiss: 5,
  nearMissDistance: 84,
  comboWindowSeconds: 4,
  maxMultiplier: 5,
};

export const LIVES = 3;
export const INVULNERABLE_SECONDS = 2;

export const COLORS = {
  skyTop: '#0a1230',
  skyBottom: '#0e2a4a',
  riverTop: '#0d2f52',
  riverBottom: '#081a33',
  moon: '#f4e8c1',
  star: '#cfe4ff',
  bank: '#06121f',
  reed: '#123626',
  boatHull: '#8a5a2b',
  boatTrim: '#e8b34b',
  lanternGlow: '#ffcf5e',
  firefly: '#b8ff7a',
  golden: '#ffd94d',
  mine: '#1a1d24',
  mineSpike: '#c94040',
  log: '#5d3d22',
  logBark: '#7a5230',
  text: '#f2ead8',
  dimText: '#9fb4c8',
  danger: '#ff5a4e',
  hudPanel: 'rgba(6, 18, 31, 0.55)',
};
