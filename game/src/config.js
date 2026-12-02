// NOVA STRIKE '86 — tuning table and cabinet constants.
// Every number that shapes how the game feels lives here so the rest of the
// code can stay about behaviour, not magic values.

export const VIEW_W = 1280;
export const VIEW_H = 720;

// Playfield: the starfield fills the whole cabinet screen; the HUD owns the
// top 64 px and the bottom 56 px (one strip row), ships fight in between.
export const FIELD = { top: 72, bottom: 660, left: 24, right: 1256 };

export const PLAYER = {
  radius: 15,
  speed: 430, // px per second, keyboard steering
  startLives: 3,
  startBombs: 2,
  fireInterval: 0.17, // auto-fire is always on: steering is the game
  rapidInterval: 0.09,
  bulletSpeed: 780,
  respawnShieldSeconds: 2.4,
};

// SELECT FIGHTER: the three hulls on the title screen are real ships,
// not cabinet art. world.js applies the chosen row at startGame —
// sprite, movement-speed multiplier, base fire interval, whether the
// base volley carries the two angled side shots, and starting bombs.
// The bars are the honest relative read of those numbers (5 segments):
// SPD tracks speedMul (430 / 559 / 344 px/s), POW tracks sustained
// base output (≈5.9 / ≈9.1 / ≈17.6 bullets a second), BOM is the
// literal starting bomb count. role/spec/colour are the panel's own
// dressing (v13): a role tag under each name, and one spec line at
// the panel's foot that follows the lit hull, in that hull's colour.
export const SHIPS = [
  { id: 'nova', name: 'VX-1 NOVA', sprite: 'player', speedMul: 1.0, fireInterval: 0.17, baseSpread: false, startBombs: 2, bars: { spd: 3, pow: 3, bom: 2 }, role: 'ALL-ROUNDER', spec: 'BALANCED HULL — STANDARD ISSUE · TWIN CANNON', colour: '#2ee6ff' },
  { id: 'dart', name: 'VX-2 DART', sprite: 'dart', speedMul: 1.3, fireInterval: 0.11, baseSpread: false, startBombs: 1, bars: { spd: 5, pow: 4, bom: 1 }, role: 'SPEEDSTER', spec: 'INTERCEPTOR FRAME — OVERSIZED THRUSTERS', colour: '#f4f7ff' },
  { id: 'maul', name: 'VX-3 MAUL', sprite: 'maul', speedMul: 0.8, fireInterval: 0.17, baseSpread: true, startBombs: 3, bars: { spd: 2, pow: 5, bom: 3 }, role: 'GUNSHIP', spec: 'SIEGE HULL — TRIPLE VOLLEY CANNONS', colour: '#ff9a2e' },
];

export const BOMB = { clearBonusPerHostile: 25, flashSeconds: 0.35 };

export const SCORES = {
  drone: 100,
  divebomber: 250,
  weaver: 300,
  rock: 50,
  carrierHit: 10,
  carrierDown: 5000,
  gem: 500,
  stageClear: 1000,
};

// CHAIN: quick successive kills build a chain (cap x8). A kill scores
// base × (1 + 0.5 × chainTier), where chainTier is the chain count built
// up BEFORE that kill (0 when cold) — so a hot chain pays up to 5x base.
export const CHAIN = { window: 2.5, cap: 8 };

// COMMS: LT. NOVA's radio segment, inline in the bottom strip row.
// During play it is transient — an event posts a line (world.say), the
// segment fades in over fadeSeconds, holds fully visible for
// holdSeconds, then fades out over fadeSeconds. On the title and
// game-over screens the segment is permanent.
export const COMMS = { fadeSeconds: 0.4, holdSeconds: 3.0 };

export const POWERUP_KINDS = ['RAPID', 'SPREAD', 'AEGIS', 'BOMB', 'LIFE', 'GEM'];
export const POWERUP_SECONDS = { RAPID: 12, SPREAD: 14, AEGIS: 9999 };
export const DROP_CHANCE = 0.16;

// One row per stage: how the cabinet escalates. After the last row the
// values keep growing by the "endless" increments in world.js.
export const STAGES = [
  { drones: 18, divers: 0, weavers: 0, rocks: 2, enemySpeed: 1.0, fireRate: 0.0 },
  { drones: 22, divers: 2, weavers: 0, rocks: 3, enemySpeed: 1.08, fireRate: 0.004 },
  { drones: 26, divers: 4, weavers: 3, rocks: 4, enemySpeed: 1.16, fireRate: 0.006 },
  { drones: 30, divers: 6, weavers: 5, rocks: 5, enemySpeed: 1.26, fireRate: 0.008 },
  { drones: 10, divers: 4, weavers: 3, rocks: 3, enemySpeed: 1.34, fireRate: 0.010, boss: true },
];

export const CARRIER = { hp: 130, width: 300, height: 104, turretEvery: 1.15, spawnEvery: 2.6, renderWidth: 470, podEvery: 1.7 };

export const PALETTE = {
  ink: '#05060f',
  panel: '#0d1030',
  panelEdge: '#3d4bff',
  cyan: '#2ee6ff',
  magenta: '#ff3df0',
  yellow: '#ffe93d',
  orange: '#ff9a2e',
  green: '#59ff7a',
  red: '#ff4757',
  white: '#f4f7ff',
  dim: '#8f9bb8',
};

export const HI_SCORES = [
  { name: 'NOVA', score: 99900 },
  { name: 'AKM', score: 84500 },
  { name: 'PIX', score: 67250 },
  { name: 'ACE', score: 50100 },
  { name: 'REX', score: 38600 },
];

export const fmtScore = (n) => String(Math.max(0, Math.floor(n))).padStart(6, '0');
