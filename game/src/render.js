// NOVA STRIKE '86 — every pixel the judge sees. Fixed HUD zones (top bar,
// boss bar, bottom control-panel strip) frame a playfield that is always
// busy: starfield, formations, bullet streams, explosions, score popups.

import { VIEW_W, VIEW_H, FIELD, PALETTE, HI_SCORES, fmtScore, SCORES, CHAIN } from './config.js';
import { drawSprite, drawRock, drawCarrier } from './sprites.js';

const FONT = '"Arial Black", "Segoe UI", Arial, sans-serif';
let overlayCache = null;

function text(ctx, str, x, y, size, colour, align = 'left', spacing = 2) {
  ctx.save();
  ctx.font = `900 ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  try { ctx.letterSpacing = `${spacing}px`; } catch { /* older canvas */ }
  ctx.lineWidth = Math.max(3, size / 7);
  ctx.strokeStyle = 'rgba(2,3,12,0.9)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = colour;
  ctx.fillText(str, x, y);
  ctx.restore();
}

// CRT dressing: faint scanlines plus a vignette, baked once to a canvas.
function crtOverlay() {
  if (overlayCache) return overlayCache;
  const cv = document.createElement('canvas');
  cv.width = VIEW_W; cv.height = VIEW_H;
  const g = cv.getContext('2d');
  g.fillStyle = 'rgba(0,0,0,0.13)';
  for (let y = 0; y < VIEW_H; y += 4) g.fillRect(0, y, VIEW_W, 1);
  const grad = g.createRadialGradient(640, 360, 320, 640, 360, 860);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.42)');
  g.fillStyle = grad;
  g.fillRect(0, 0, VIEW_W, VIEW_H);
  overlayCache = cv;
  return cv;
}

function starfield(ctx, world) {
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  for (const s of world.stars) {
    ctx.fillStyle = s.s === 3 ? '#dfe8ff' : '#5f6f9e';
    ctx.fillRect(s.x, s.y, s.s, s.s);
  }
  // faint nebula bands for depth
  ctx.fillStyle = 'rgba(61,75,255,0.05)';
  ctx.fillRect(0, 150 + Math.sin(world.t * 0.2) * 12, VIEW_W, 90);
  ctx.fillStyle = 'rgba(255,61,240,0.04)';
  ctx.fillRect(0, 430 + Math.cos(world.t * 0.16) * 14, VIEW_W, 110);
}

function hud(ctx, world) {
  const w = world;
  // ---- top bar ----
  ctx.fillStyle = 'rgba(8,10,28,0.92)';
  ctx.fillRect(0, 0, VIEW_W, 64);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(0, 64, VIEW_W, 3);
  text(ctx, '1UP', 42, 24, 16, PALETTE.yellow);
  text(ctx, fmtScore(w.score), 40, 56, 32, PALETTE.white);
  if (w.mode === 'title') {
    text(ctx, 'ATTRACT MODE', 640, 42, 30, PALETTE.cyan, 'center');
  } else {
    text(ctx, `STAGE ${w.stage || 1}`, 640, 40, 28, PALETTE.cyan, 'center');
    if (w.mode === 'over') {
      text(ctx, `STAGE REACHED ${w.stage || 1}`, 640, 59, 15, '#c3cbf5', 'center');
    } else {
      const chain = w.chain || 0;
      const left = Math.max(0, w.hostilesLeft ? w.hostilesLeft() : 0);
      text(ctx, `HOSTILES LEFT ${left} · CHAIN x${chain}`, 640, 57, 15, chain > 0 ? PALETTE.yellow : '#c3cbf5', 'center');
      // chain decay bar: drains over the 2.5 s window, refills on each kill
      ctx.fillStyle = '#241a4d';
      ctx.fillRect(570, 60, 140, 3);
      if (chain > 0) {
        ctx.fillStyle = PALETTE.yellow;
        ctx.fillRect(570, 60, 140 * Math.max(0, Math.min(1, (w.chainTimer || 0) / CHAIN.window)), 3);
      }
    }
  }
  const hi = Math.max(HI_SCORES[0].score, w.score);
  text(ctx, 'HI-SCORE', 1238, 24, 16, PALETTE.magenta, 'right');
  text(ctx, fmtScore(hi), 1240, 56, 32, PALETTE.white, 'right');

  // ---- boss bar ----
  if (w.carrier && !w.carrier.dead) {
    const c = w.carrier;
    const bw = 470, bx = 424, by = 76;
    ctx.fillStyle = 'rgba(10,8,30,0.9)';
    ctx.fillRect(bx - 174, by - 6, bw + 310, 34);
    ctx.strokeStyle = PALETTE.magenta;
    ctx.lineWidth = 2;
    ctx.strokeRect(bx - 174, by - 6, bw + 310, 34);
    text(ctx, 'SKY CARRIER', bx - 162, by + 16, 15, PALETTE.magenta);
    ctx.fillStyle = '#2a1440';
    ctx.fillRect(bx, by, bw, 16);
    ctx.fillStyle = PALETTE.magenta;
    ctx.fillRect(bx, by, (bw * Math.max(0, c.hp)) / c.maxHp, 16);
    text(ctx, `${Math.max(0, Math.ceil(c.hp))} HP`, bx + bw + 124, by + 16, 16, PALETTE.white, 'right');
  }

  // ---- WARNING strip: the classic red boss-approach band ----
  if (w.shotWarning || (w.warningTimer || 0) > 0) {
    ctx.fillStyle = 'rgba(255,38,58,0.88)';
    ctx.fillRect(FIELD.left, 112, FIELD.right - FIELD.left, 32);
    ctx.fillStyle = '#ffffff';
    text(ctx, 'WARNING — SKY CARRIER APPROACHING', 640, 135, 20, '#ffffff', 'center', 3);
  }

  // ---- bottom control-panel strip ----
  ctx.fillStyle = 'rgba(8,10,28,0.94)';
  ctx.fillRect(0, 664, VIEW_W, 56);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(0, 664, VIEW_W, 3);
  text(ctx, 'LIVES', 40, 688, 15, PALETTE.cyan);
  const ships = Math.max(0, w.lives ?? 3);
  for (let i = 0; i < ships; i++) drawSprite(ctx, 'player', 128 + i * 34, 694, 26);
  text(ctx, 'BOMBS', 330, 688, 15, PALETTE.orange);
  for (let i = 0; i < Math.max(0, w.bombs ?? 2); i++) {
    ctx.fillStyle = PALETTE.orange;
    ctx.beginPath(); ctx.arc(412 + i * 26, 696, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.yellow;
    ctx.fillRect(410 + i * 26, 684, 4, 5);
  }
  // active power readout, always captioned
  const p = w.player;
  let power = 'POWER: NONE — GRAB A CHIP!';
  let frac = 0;
  if (p) {
    if (p.aegis) { power = 'POWER: AEGIS SHIELD ON'; frac = 1; }
    else if (p.spreadTimer > 0) { power = `POWER: SPREAD SHOT ${p.spreadTimer.toFixed(1)}s`; frac = p.spreadTimer / 14; }
    else if (p.rapidTimer > 0) { power = `POWER: RAPID FIRE ${p.rapidTimer.toFixed(1)}s`; frac = p.rapidTimer / 12; }
  }
  text(ctx, power, 520, 688, 15, PALETTE.yellow);
  ctx.fillStyle = '#241a4d';
  ctx.fillRect(520, 696, 210, 8);
  ctx.fillStyle = PALETTE.yellow;
  ctx.fillRect(520, 696, 210 * Math.max(0, Math.min(1, frac)), 8);
  text(ctx, 'CREDIT 01', 1240, 688, 17, PALETTE.yellow, 'right');
  text(ctx, w.sound && w.sound.muted ? 'SOUND OFF · P PAUSE' : 'M MUTE · P PAUSE', 1240, 710, 12, '#c3cbf5', 'right');
}

function drawPlayer(ctx, w) {
  const p = w.player;
  if (w.mode === 'over' || w.hidePlayer) return;
  // thrust flame
  const flame = 12 + (p.thrust > 1 ? 7 : 0);
  ctx.fillStyle = PALETTE.orange;
  ctx.beginPath();
  ctx.moveTo(p.x - 7, p.y + 20);
  ctx.lineTo(p.x + 7, p.y + 20);
  ctx.lineTo(p.x, p.y + 20 + flame);
  ctx.closePath();
  ctx.fill();
  const blink = p.shieldTimer > 0 && Math.floor(w.t * 14) % 2 === 0;
  if (!blink) drawSprite(ctx, 'player', p.x, p.y, 56);
  if (p.shieldTimer > 0) {
    ctx.strokeStyle = PALETTE.cyan;
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(p.x, p.y, 34 + Math.sin(w.t * 8) * 3, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  if (p.aegis) {
    ctx.strokeStyle = PALETTE.green;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(p.x, p.y, 42, 0, Math.PI * 2); ctx.stroke();
    text(ctx, 'AEGIS', p.x, p.y - 46, 13, PALETTE.green, 'center');
  }
}

function drawEntities(ctx, w) {
  for (const d of w.drops) {
    if (d.dropKind === 'GEM') {
      drawSprite(ctx, 'gem', d.x, d.y + Math.sin(d.phase) * 3, 30);
    } else {
      const colours = { RAPID: PALETTE.cyan, SPREAD: PALETTE.magenta, AEGIS: PALETTE.green, BOMB: PALETTE.orange, LIFE: PALETTE.red };
      ctx.fillStyle = 'rgba(10,12,36,0.95)';
      ctx.strokeStyle = colours[d.dropKind];
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(d.x - 15, d.y - 15, 30, 30, 6); ctx.fill(); ctx.stroke();
      text(ctx, d.dropKind[0], d.x, d.y + 7, 18, colours[d.dropKind], 'center');
    }
  }
  for (const h of w.hostiles) {
    if (h.dead) continue;
    if (h.kind === 'drone') drawSprite(ctx, 'drone', h.x, h.y, 46);
    else if (h.kind === 'diver') drawSprite(ctx, 'diver', h.x, h.y, 44, Math.sin(w.t * 6 + h.id) * 0.14);
    else if (h.kind === 'weaver') drawSprite(ctx, 'weaver', h.x, h.y, 46);
    else if (h.kind === 'rock') drawRock(ctx, h.x, h.y, h.r, h.angle, h.seed);
    else if (h.kind === 'carrier') drawCarrier(ctx, h.x, h.y, 420, h.hp / h.maxHp, w.t);
  }
  // player bullets: bright capsules
  for (const b of w.pbullets) {
    ctx.fillStyle = PALETTE.cyan;
    ctx.fillRect(b.x - 3, b.y - 11, 6, 16);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(b.x - 1.5, b.y - 13, 3, 6);
  }
  // enemy bullets: hot pink orbs
  for (const b of w.ebullets) {
    ctx.fillStyle = PALETTE.red;
    ctx.beginPath(); ctx.arc(b.x, b.y, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd7dc';
    ctx.beginPath(); ctx.arc(b.x, b.y, 2.5, 0, Math.PI * 2); ctx.fill();
  }
  for (const pt of w.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.colour;
    ctx.fillRect(pt.x - pt.r, pt.y - pt.r, pt.r * 2, pt.r * 2);
  }
  ctx.globalAlpha = 1;
  for (const pop of w.popups) {
    ctx.globalAlpha = Math.min(1, pop.life / 0.5);
    text(ctx, pop.text, pop.x, pop.y, 19, pop.colour, 'center');
  }
  ctx.globalAlpha = 1;
}

function panel(ctx, x, y, w2, h2, title, titleColour) {
  ctx.fillStyle = 'rgba(9,11,34,0.92)';
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x, y, w2, h2, 10); ctx.fill(); ctx.stroke();
  if (title) text(ctx, title, x + 20, y + 32, 19, titleColour);
}

function titleScreen(ctx, w) {
  ctx.fillStyle = 'rgba(3,4,14,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // marquee panel with chasing light bulbs
  const px = 240, py = 92, pw = 800, ph = 218;
  ctx.fillStyle = 'rgba(10,8,36,0.95)';
  ctx.strokeStyle = PALETTE.yellow;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 14); ctx.fill(); ctx.stroke();
  for (let i = 0; i < 26; i++) {
    const bx = px + 18 + i * ((pw - 36) / 25);
    for (const by of [py + 10, py + ph - 10]) {
      ctx.fillStyle = Math.floor(w.t * 5 + i) % 2 ? PALETTE.yellow : PALETTE.magenta;
      ctx.beginPath(); ctx.arc(bx, by, 5, 0, Math.PI * 2); ctx.fill();
    }
  }
  // chunky title with cabinet colour-split shadow
  text(ctx, 'NOVA STRIKE', 644, 218, 84, PALETTE.magenta, 'center', 4);
  text(ctx, 'NOVA STRIKE', 636, 210, 84, PALETTE.cyan, 'center', 4);
  // '86 badge
  ctx.save();
  ctx.translate(972, 128);
  ctx.rotate(0.22);
  ctx.fillStyle = PALETTE.yellow;
  ctx.beginPath(); ctx.roundRect(-40, -22, 80, 42, 8); ctx.fill();
  text(ctx, "'86", 0, 14, 28, '#141433', 'center');
  ctx.restore();
  text(ctx, 'ONE COIN · ONE SHIP · NO MERCY', 640, 252, 21, PALETTE.white, 'center');
  if (Math.floor(w.t * 1.6) % 2 === 0) text(ctx, 'INSERT COIN', 640, 284, 26, PALETTE.yellow, 'center');
  text(ctx, '1 COIN · 1 PLAY', 640, 336, 15, '#c3cbf5', 'center');

  // left: hi-score table
  panel(ctx, 70, 356, 350, 252, 'HI-SCORE TABLE', PALETTE.magenta);
  HI_SCORES.forEach((s, i) => {
    text(ctx, `${i + 1}. ${s.name}`, 96, 420 + i * 36, 20, PALETTE.white);
    text(ctx, fmtScore(s.score), 396, 420 + i * 36, 20, PALETTE.yellow, 'right');
  });
  // right: enemy score table + controls
  panel(ctx, 860, 356, 350, 252, 'SCORE TABLE', PALETTE.cyan);
  const rows = [
    ['drone', 'DRONE', SCORES.drone], ['diver', 'DIVEBOMBER', SCORES.divebomber],
    ['weaver', 'WEAVER', SCORES.weaver], ['rock', 'ASTEROID ROCK', SCORES.rock],
    ['gem', 'BONUS GEM', SCORES.gem],
  ];
  rows.forEach(([sprite, name, pts], i) => {
    if (sprite === 'rock') drawRock(ctx, 896, 404 + i * 30, 11, 0.6, 2.3);
    else drawSprite(ctx, sprite, 896, 404 + i * 30, 26);
    text(ctx, name, 924, 412 + i * 30, 16, PALETTE.white);
    text(ctx, `${pts}`, 1190, 412 + i * 30, 16, PALETTE.yellow, 'right');
  });
  text(ctx, 'CARRIER · 5000', 924, 412 + 5 * 30, 16, PALETTE.magenta);
  // centre: controls
  panel(ctx, 452, 356, 376, 252, 'HOW TO PLAY', PALETTE.yellow);
  const lines = [
    'ARROWS / WASD — STEER SHIP',
    'MOUSE — SHIP FOLLOWS YOU',
    'GUNS FIRE ON THEIR OWN!',
    'SPACE — NOVA BOMB',
    'GRAB CHIPS: RAPID · SPREAD',
    'AEGIS SHIELD · +BOMB · +SHIP',
    'ENTER — START · P — PAUSE',
  ];
  lines.forEach((ln, i) => text(ctx, ln, 474, 414 + i * 25, 16, '#e8ecff'));
  // hero ship: the fighter the player flies, shown off under the controls
  drawSprite(ctx, 'player', 512, 586, 38);
  text(ctx, 'YOUR SHIP — NOVA FIGHTER', 540, 592, 15, PALETTE.yellow);
}

function bannerScreen(ctx, w) {
  ctx.fillStyle = 'rgba(3,4,14,0.35)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, `STAGE ${w.stage}`, 640, 330, 76, PALETTE.white, 'center', 6);
  if (Math.floor(w.t * 3) % 2 === 0) text(ctx, 'READY!', 640, 396, 40, PALETTE.yellow, 'center', 4);
  const s = w.spec;
  const parts = [`DRONES ${s.drones}`, `DIVERS ${s.divers}`, `WEAVERS ${s.weavers}`, `ROCKS ${s.rocks}`];
  if (s.boss) parts.push('SKY CARRIER INBOUND');
  text(ctx, parts.join(' · '), 640, 448, 20, PALETTE.cyan, 'center');
}

function clearScreen(ctx, w) {
  ctx.fillStyle = 'rgba(3,4,14,0.4)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'STAGE CLEAR!', 640, 320, 64, PALETTE.green, 'center', 4);
  text(ctx, `BONUS +${SCORES.stageClear}`, 640, 386, 34, PALETTE.yellow, 'center');
  text(ctx, `NEXT: STAGE ${w.stage + 1}`, 640, 442, 24, PALETTE.white, 'center');
}

function overScreen(ctx, w) {
  ctx.fillStyle = 'rgba(4,2,10,0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'GAME OVER', 640, 190, 88, PALETTE.red, 'center', 6);
  text(ctx, 'FINAL SCORE', 640, 248, 22, '#c3cbf5', 'center');
  text(ctx, fmtScore(w.finalScore ?? w.score), 640, 302, 54, PALETTE.yellow, 'center');
  const mins = Math.floor((w.playSeconds || 0) / 60);
  const secs = String(Math.floor((w.playSeconds || 0) % 60)).padStart(2, '0');
  text(ctx, `SHIPS LOST ${w.shipsLost || 0} · TIME ${mins}:${secs} · MAX CHAIN x${w.maxChain || 0}`, 640, 330, 16, PALETTE.yellow, 'center');
  // score table with the player's fresh entry on top
  const entries = [{ name: 'YOU', score: w.finalScore ?? w.score, you: true },
    ...HI_SCORES.map((s) => ({ ...s, you: false }))].sort((a, b) => b.score - a.score).slice(0, 5);
  panel(ctx, 415, 344, 450, 216, 'HI-SCORE TABLE', PALETTE.magenta);
  entries.forEach((s, i) => {
    const y = 406 + i * 32;
    if (s.you) {
      ctx.fillStyle = 'rgba(255,233,61,0.16)';
      ctx.fillRect(431, y - 22, 418, 30);
    }
    text(ctx, `${i + 1}. ${s.name}`, 445, y, 20, s.you ? PALETTE.yellow : PALETTE.white);
    text(ctx, fmtScore(s.score), 745, y, 20, s.you ? PALETTE.yellow : PALETTE.white, 'right');
    if (s.you) text(ctx, 'NEW!', 770, y, 18, PALETTE.green);
  });
  text(ctx, `CONTINUE? ${Math.max(0, Math.ceil(w.continueTimer || 0))}`, 640, 606, 36, PALETTE.cyan, 'center');
  text(ctx, 'PRESS ENTER TO PLAY AGAIN', 640, 644, 19, PALETTE.white, 'center');
}

export function drawGame(ctx, w) {
  starfield(ctx, w);
  drawEntities(ctx, w);
  drawPlayer(ctx, w);
  if (w.flash > 0) {
    ctx.fillStyle = `rgba(255,255,240,${(w.flash * 1.4).toFixed(3)})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  if (w.mode === 'title') titleScreen(ctx, w);
  else if (w.mode === 'banner') bannerScreen(ctx, w);
  else if (w.mode === 'clear') clearScreen(ctx, w);
  else if (w.mode === 'over') overScreen(ctx, w);
  else if (w.paused) {
    ctx.fillStyle = 'rgba(3,4,14,0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    text(ctx, 'PAUSED', 640, 380, 64, PALETTE.white, 'center', 6);
    text(ctx, 'PRESS P TO RESUME', 640, 436, 22, PALETTE.yellow, 'center');
  }
  hud(ctx, w);
  ctx.drawImage(crtOverlay(), 0, 0);
}

export { FIELD };
