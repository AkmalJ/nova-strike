// NOVA STRIKE '86 — boot and frame loop. Wires the cabinet together:
// canvas, input, sound, world, renderer. Nothing here knows game rules;
// world.js owns those, render.js owns the pixels.

import { VIEW_W, VIEW_H } from './config.js';
import { SoundBox } from './audio.js';
import { Input } from './input.js';
import { World } from './world.js';
import { drawGame } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');

const sound = new SoundBox();
const input = new Input(canvas);
const world = new World(sound);
world.sound = sound;

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
if (shotName) applyShot(world, shotName);

// Test/autopilot hooks (used by the maker's headless playtest, harmless in
// normal play): ?test=1 exposes the world and a ship that steers itself.
const testMode = params.get('test') === '1';
if (testMode) {
  window.__nova = world;
  if (world.mode === 'title') world.startGame();
}

window.addEventListener('keydown', (e) => {
  sound.unlock();
  if (e.code === 'KeyM') sound.muted = !sound.muted;
  if (e.code === 'KeyP' && (world.mode === 'play' || world.paused)) world.paused = !world.paused;
});
canvas.addEventListener('pointerdown', () => sound.unlock());

function autopilot() {
  // Steer toward the lowest hostile, keep a firing lane, bomb a crowd.
  const p = world.player;
  let target = null;
  let best = -1;
  for (const h of world.hostiles) {
    if (!h.dead && h.y > best) { best = h.y; target = h; }
  }
  input.mouse.inside = true;
  input.mouse.x = target ? target.x : 640;
  input.mouse.y = 580;
  void p;
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000 || 0.016);
  last = now;
  if (shotName) {
    world.t += dt; // keep the marquee bulbs chasing while staged
  } else if (!world.paused) {
    if (testMode) autopilot();
    world.update(dt, input);
  }
  drawGame(ctx, world);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
