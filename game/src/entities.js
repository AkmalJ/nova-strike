// NOVA STRIKE '86 — factories for everything that flies, falls or explodes.
// Entities are plain objects; world.js moves them, render.js draws them.

import { PLAYER } from './config.js';

let nextId = 1;
const base = () => ({ id: nextId++, dead: false });

export function makePlayer() {
  return {
    ...base(), kind: 'player', x: 640, y: 592, r: 15,
    // Ship-select fields: world.js overwrites them from the SHIPS row
    // the pilot picked when a game starts; these defaults ARE the
    // VX-1 NOVA row, so a player made outside startGame flies Nova.
    shipId: 'nova', sprite: 'player', speedMul: 1,
    fireInterval: PLAYER.fireInterval, baseSpread: false,
    fireTimer: 0, muzzle: 0, shieldTimer: 0, // shieldTimer > 0: respawn protection
    rapidTimer: 0, spreadTimer: 0, aegis: false, thrust: 0,
  };
}

export function makeDrone(x, y, col, row) {
  return {
    ...base(), kind: 'drone', x, y, r: 17, hp: 1,
    homeX: x, homeY: y, col, row, phase: Math.random() * Math.PI * 2,
  };
}

export function makeDiver(x, y, targetX) {
  return {
    ...base(), kind: 'diver', x, y, r: 16, hp: 1,
    vx: (targetX - x) * 0.55, vy: 66, diveT: 0, state: 'peel',
  };
}

export function makeWeaver(x, y) {
  return {
    ...base(), kind: 'weaver', x, y, r: 16, hp: 2,
    vy: 118, phase: Math.random() * Math.PI * 2, baseX: x,
  };
}

export function makeRock(x, y, r) {
  return {
    ...base(), kind: 'rock', x, y, r, hp: 3,
    vy: 92 + Math.random() * 60, angle: Math.random() * 6.28,
    spin: (Math.random() - 0.5) * 1.6, seed: Math.random() * 10,
  };
}

export function makeCarrier(x, y, hp) {
  return {
    ...base(), kind: 'carrier', x, y, r: 120, hp, maxHp: hp,
    turretTimer: 1.2, spawnTimer: 2.4, podTimer: 1.9, dir: 1,
  };
}

export function makePlayerBullet(x, y, vx) {
  return { ...base(), kind: 'pbullet', x, y, r: 5, vx, vy: -780 };
}

export function makeEnemyBullet(x, y, vx, vy) {
  return { ...base(), kind: 'ebullet', x, y, r: 6, vx, vy };
}

export function makeParticle(x, y, colour, speed = 260) {
  const a = Math.random() * Math.PI * 2;
  const v = 40 + Math.random() * speed;
  return {
    ...base(), kind: 'particle', x, y, r: 2 + Math.random() * 3,
    vx: Math.cos(a) * v, vy: Math.sin(a) * v,
    life: 0.45 + Math.random() * 0.4, maxLife: 0.85, colour,
  };
}

export function makePopup(x, y, text, colour = '#ffe93d') {
  return { ...base(), kind: 'popup', x, y, text, colour, life: 0.9, vy: -64 };
}

export function makeDrop(x, y, kind) {
  return { ...base(), kind: 'drop', dropKind: kind, x, y, r: 14, vy: 128, phase: Math.random() * 6.28 };
}

export function explosion(into, x, y, colour, count = 16) {
  for (let i = 0; i < count; i++) into.push(makeParticle(x, y, colour));
}

// Shockwave ring: a one-frame-born expanding pixel circle that every
// explosion throws out. Lives in world.rings, drawn as an outline.
export function makeRing(x, y, colour = '#ffe93d', r0 = 10, vr = 210) {
  return { ...base(), kind: 'ring', x, y, r: r0, vr, life: 0.55, maxLife: 0.55, colour };
}

export function shockwave(world, x, y, colour) {
  if (world && Array.isArray(world.rings)) world.rings.push(makeRing(x, y, colour));
}

// Battlefield wreck: a dead hostile's husk that stays on the field,
// drifting slowly. kind is the hostile it used to be ('wing' = our own).
export function makeWreck(kind, x, y, angle = 0) {
  return { ...base(), kind: 'wreck', wreckKind: kind, x, y, angle, drift: 4 + Math.random() * 7 };
}

export const HOSTILE_KINDS = new Set(['drone', 'diver', 'weaver', 'rock', 'carrier']);
