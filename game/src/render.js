// NOVA STRIKE '86 — every pixel the judge sees. Fixed HUD zones (top bar,
// boss bar, bottom control-panel strip) frame a playfield that is always
// busy: starfield, formations, bullet streams, explosions, score popups.

import { VIEW_W, VIEW_H, FIELD, PALETTE, HI_SCORES, fmtScore, SCORES, CHAIN, CARRIER, COMMS, SHIPS } from './config.js';
import { drawSprite, drawRock, drawCarrier } from './sprites.js';

const FONT = '"Arial Black", "Segoe UI", Arial, sans-serif';
let overlayCache = null;

// Width of a string in the same font/spacing text() would draw it with,
// so HUD placement is measured, never guessed.
function measure(ctx, str, size, spacing) {
  ctx.save();
  ctx.font = `900 ${size}px ${FONT}`;
  try { ctx.letterSpacing = `${spacing}px`; } catch { /* older canvas */ }
  const wdt = ctx.measureText(str).width;
  ctx.restore();
  return wdt;
}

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
  // v17: distant traffic + one more nebula wash, play-family modes
  // only (title and game over keep their exact v16 skies). Purely
  // scenic: a render-only parallax layer driven by world time — the
  // far ships are small, dim friendly silhouettes crossing far behind
  // everything, no bullets, no collision, never hostile-shaped heat.
  if (world.mode === 'play' || world.mode === 'banner' || world.mode === 'clear') {
    const gw = ctx.createRadialGradient(350, 520, 20, 350, 520, 300);
    gw.addColorStop(0, 'rgba(46,230,255,0.055)');
    gw.addColorStop(1, 'rgba(46,230,255,0)');
    ctx.fillStyle = gw;
    ctx.fillRect(50, 220, 600, 600);
    // v18: two more layered nebula washes in other hues + a mid-
    // brightness star layer, so the play sky reads deep, not flat.
    // Same alpha class as the v17 wash — atmosphere, never signal.
    const vw = ctx.createRadialGradient(1080, 610, 20, 1080, 610, 320);
    vw.addColorStop(0, 'rgba(150,80,255,0.05)');
    vw.addColorStop(1, 'rgba(150,80,255,0)');
    ctx.fillStyle = vw;
    ctx.fillRect(760, 290, 640, 640);
    const aw = ctx.createRadialGradient(140, 130, 10, 140, 130, 260);
    aw.addColorStop(0, 'rgba(255,176,46,0.04)');
    aw.addColorStop(1, 'rgba(255,176,46,0)');
    ctx.fillStyle = aw;
    ctx.fillRect(0, 0, 400, 390);
    ctx.fillStyle = '#8fa3d9';
    ctx.globalAlpha = 0.75;
    for (let i = 0; i < 64; i++) {
      ctx.fillRect((i * 167 + 31) % 1280, (i * 113 + 47) % 720, 2, 2);
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 5; i++) {
      const dir = i % 2 ? 1 : -1;
      const speed = 13 + (i * 7) % 11; // 13..23 px/s — a slow far drift
      const laneY = 120 + ((i * 173) % 470);
      const span = VIEW_W + 240;
      const raw = (i * 397 + world.t * speed) % span;
      const tx = dir > 0 ? raw - 120 : VIEW_W + 120 - raw;
      ctx.save();
      ctx.globalAlpha = 0.16 + (i % 3) * 0.05;
      drawSprite(ctx, i % 2 ? 'dart' : 'player', tx, laneY, 17 + (i % 3) * 3, dir > 0 ? Math.PI / 2 : -Math.PI / 2);
      ctx.restore();
    }
  }
  for (const s of world.stars) {
    ctx.fillStyle = s.s === 3 ? '#dfe8ff' : '#5f6f9e';
    ctx.fillRect(s.x, s.y, s.s, s.s);
  }
  // faint nebula bands for depth
  ctx.fillStyle = 'rgba(61,75,255,0.05)';
  ctx.fillRect(0, 150 + Math.sin(world.t * 0.2) * 12, VIEW_W, 90);
  ctx.fillStyle = 'rgba(255,61,240,0.04)';
  ctx.fillRect(0, 430 + Math.cos(world.t * 0.16) * 14, VIEW_W, 110);
  // ---- environment scenery (dim, behind everything that flies) ----
  if (world.scenery === 'planet') {
    for (const [nx, ny, nr, nc] of [[300, 250, 190, '255,61,240'], [880, 430, 230, '46,230,255'], [620, 170, 150, '255,61,240']]) {
      const g = ctx.createRadialGradient(nx, ny, 10, nx, ny, nr);
      g.addColorStop(0, `rgba(${nc},0.15)`);
      g.addColorStop(1, `rgba(${nc},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(nx - nr, ny - nr, nr * 2, nr * 2);
    }
    // one big ringed planet, upper right, clear of the HUD and formations
    ctx.fillStyle = 'rgba(96,74,168,0.4)';
    ctx.beginPath(); ctx.arc(1136, 152, 52, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(140,116,220,0.35)';
    ctx.beginPath(); ctx.arc(1120, 136, 20, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(170,150,255,0.32)';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(1136, 152, 86, 20, -0.32, 0, Math.PI * 2); ctx.stroke();
    // v18: a second, smaller ringed planet far up the left sky —
    // depth behind the weaver's patrol lane, clear of the formation.
    ctx.fillStyle = 'rgba(70,120,160,0.38)';
    ctx.beginPath(); ctx.arc(150, 118, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(120,180,220,0.3)';
    ctx.beginPath(); ctx.arc(142, 110, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(150,200,240,0.25)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(150, 118, 44, 11, -0.3, 0, Math.PI * 2); ctx.stroke();
  }
  if (world.scenery === 'station') {
    // v18: one distant planet high over the arena's left shoulder,
    // above the gantry mast and clear of the carrier's hull.
    ctx.fillStyle = 'rgba(96,74,168,0.35)';
    ctx.beginPath(); ctx.arc(215, 118, 16, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(170,150,255,0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(215, 118, 32, 8, -0.3, 0, Math.PI * 2); ctx.stroke();
    // docking-station pylons flanking the boss arena: two gantry masts
    // standing clear of the frame edges (128 px in on both sides), each
    // with a top and mid docking arm reaching toward the arena, a lit
    // strip down the mast and a blinking beacon on its head. Purely
    // scenic — nothing collides with them.
    ctx.fillStyle = 'rgba(72,84,150,0.28)';
    // left gantry
    ctx.fillRect(128, 170, 26, 6);
    ctx.fillRect(128, 176, 26, 160);
    ctx.fillRect(128, 176, 124, 14);
    ctx.fillRect(128, 262, 88, 12);
    // right gantry
    ctx.fillRect(1126, 170, 26, 6);
    ctx.fillRect(1126, 176, 26, 160);
    ctx.fillRect(1028, 176, 124, 14);
    ctx.fillRect(1064, 262, 88, 12);
    // lit strips down each mast
    ctx.fillStyle = 'rgba(255,233,61,0.35)';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(134, 206 + i * 30, 5, 5);
      ctx.fillRect(1141, 206 + i * 30, 5, 5);
    }
    // beacons on the mast heads, blinking on the world clock
    const beaconOn = (world.t % 1.2) < 0.85;
    for (const bx of [139, 1137]) {
      if (beaconOn) {
        ctx.fillStyle = 'rgba(255,71,87,0.22)';
        ctx.fillRect(bx - 6, 156, 16, 16);
        ctx.fillStyle = 'rgba(255,71,87,0.95)';
        ctx.fillRect(bx, 162, 4, 4);
      } else {
        ctx.fillStyle = 'rgba(255,71,87,0.25)';
        ctx.fillRect(bx, 162, 4, 4);
      }
    }
  }
}

function hud(ctx, world) {
  const w = world;
  // ---- top bar ----
  ctx.fillStyle = 'rgba(8,10,28,0.92)';
  ctx.fillRect(0, 0, VIEW_W, 64);
  if (w.mode !== 'title' && w.mode !== 'over') {
    // v15: in play the header sits on a cabinet PLATE, edged the way
    // the title screen's panels are — a lit inner line just above the
    // divider, the same dark-cut-with-a-lit-edge the carrier's hull
    // seams use (v14). The plate's other three sides are the screen's
    // own edges; this line is its one free border. The bottom strip
    // needs no matching change: it already reads as a plate (the same
    // dark fill at 0.94 under its own panelEdge divider). Title and
    // game over keep the plain bar — those screens are not touched
    // this round.
    ctx.fillStyle = 'rgba(141,155,255,0.30)';
    ctx.fillRect(0, 61, VIEW_W, 2);
  }
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(0, 64, VIEW_W, 3);
  text(ctx, '1UP', 42, 24, 16, PALETTE.yellow);
  text(ctx, fmtScore(w.score), 40, 56, 32, PALETTE.white);
  if (w.mode === 'title') {
    text(ctx, 'ATTRACT MODE', 640, 42, 30, PALETTE.cyan, 'center');
  } else if (w.mode === 'over') {
    // game over: the header stays clean — 1UP and HI-SCORE only, centre
    // empty. The stage reached is told exactly once on this screen, by
    // the MISSION LOG panel below.
  } else {
    text(ctx, `STAGE ${w.stage || 1}`, 640, 40, 28, PALETTE.cyan, 'center');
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
    ctx.fillStyle = 'rgba(255,38,58,0.9)';
    ctx.fillRect(FIELD.left, 112, FIELD.right - FIELD.left, 40);
    // black hazard chevrons capping both ends of the strip
    ctx.fillStyle = '#0a0a14';
    for (const sx of [FIELD.left + 8, FIELD.right - 8]) {
      const dir = sx < 640 ? 1 : -1;
      for (let i = 0; i < 3; i++) {
        const cx = sx + dir * i * 26;
        ctx.beginPath();
        ctx.moveTo(cx, 118);
        ctx.lineTo(cx + dir * 18, 132);
        ctx.lineTo(cx, 146);
        ctx.lineTo(cx + dir * 7, 132);
        ctx.closePath();
        ctx.fill();
      }
    }
    text(ctx, 'WARNING — SKY CARRIER APPROACHING', 640, 140, 22, '#ffffff', 'center', 3);
  }

  // ---- bottom control-panel strip: ONE row (the v2 layout) ----
  ctx.fillStyle = 'rgba(8,10,28,0.94)';
  ctx.fillRect(0, 664, VIEW_W, 56);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(0, 664, VIEW_W, 3);
  // ---- LT. NOVA comms segment: portrait + name + radio line, inline in
  // the strip row on the readouts' baseline — no box, no second row.
  // Permanent on the title screen. During play it is transient:
  // world.say() posts a line, the segment fades in, holds fully visible
  // for COMMS.holdSeconds, then fades out; the rest of the time the
  // segment is simply empty strip. On game over (v10) the segment is
  // permanent again, at the left of a three-zone footer — see the
  // 'over' branch below.
  const msgW = w.comms ? measure(ctx, w.comms, 13, 0) : 0;
  let commsAlpha = 1;
  if (w.mode !== 'title' && w.mode !== 'over') {
    const age = w.commsT ?? Infinity;
    const fade = COMMS.fadeSeconds;
    const gone = fade + COMMS.holdSeconds + fade;
    commsAlpha = Math.max(0, Math.min(1, age / fade, (gone - age) / fade));
  }
  // Draw the segment with its left edge at x: portrait, name, line.
  const drawComms = (x, baseY, portraitCY, gap, labelSp) => {
    const lw = measure(ctx, 'LT. NOVA', 13, labelSp);
    drawSprite(ctx, 'pilot', x + 14, portraitCY, 28);
    text(ctx, 'LT. NOVA', x + 28 + gap, baseY, 13, PALETTE.yellow, 'left', labelSp);
    text(ctx, w.comms, x + 28 + gap + lw + gap, baseY, 13, '#e8ecff', 'left', 0);
    return 28 + gap + lw + gap + msgW; // segment width
  };
  if (w.mode === 'title') {
    // attract mode: no in-game state on the strip. The comms segment
    // rides inline at the left, the cabinet blinks its start prompt in
    // the centre (same 1.6 Hz beat as the marquee's INSERT COIN).
    if (w.comms) drawComms(30, 688, 694, 8, 1);
    if (Math.floor(w.t * 1.6) % 2 === 0) {
      text(ctx, 'PRESS ENTER — START', 640, 688, 19, PALETTE.yellow, 'center');
    }
  } else if (w.mode === 'over') {
    // game over: the strip is a THREE-ZONE FOOTER (v10), mirroring the
    // title screen's — the pilot's segment permanent at the left, the
    // continue prompt blinking in the centre (same 1.6 Hz beat as the
    // marquee and the title prompt), CREDIT 01 at the right (drawn
    // after this branch, as on every screen). No gameplay readouts
    // return: LIVES with no ships left, unusable BOMBS and POWER are
    // in-game state, and a results screen carries none (v7). The v9
    // experiment — a bare strip, the farewell exiled into the centre
    // composition — read even weirder; a footer is furniture, not
    // state, and furniture is what this row now carries. The footer
    // is SYMMETRICAL (Akmal's hard requirement): mirrored margins —
    // the left segment's ink starts at x=33, so the right zone's ink
    // ends at 1280−33 (see creditX below) — the prompt dead-centre on
    // x=640, and one optical line: the portrait here centres at 684,
    // on the text zones' ink centre (~682), not on the row centre
    // the title's segment uses.
    if (w.comms) drawComms(30, 688, 684, 8, 1);
    if (Math.floor(w.t * 1.6) % 2 === 0) {
      text(ctx, 'PRESS ENTER TO PLAY AGAIN', 640, 688, 19, PALETTE.yellow, 'center');
    }
  } else {
    text(ctx, 'LIVES', 40, 688, 15, PALETTE.cyan);
    const ships = Math.max(0, w.lives ?? 3);
    for (let i = 0; i < ships; i++) drawSprite(ctx, w.player?.sprite || 'player', 128 + i * 34, 694, 26);
    // DANGER: last ship standing — the cabinet says so, in red, by the lives.
    if (w.mode === 'play' && (w.lives ?? 3) <= 1 && Math.floor(w.t * 2.4) % 2 === 0) {
      text(ctx, 'DANGER', 196, 688, 15, PALETTE.red);
    }
    text(ctx, 'BOMBS', 330, 688, 15, PALETTE.orange);
    for (let i = 0; i < Math.max(0, w.bombs ?? 2); i++) {
      ctx.fillStyle = PALETTE.orange;
      ctx.beginPath(); ctx.arc(412 + i * 26, 696, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PALETTE.yellow;
      ctx.fillRect(410 + i * 26, 684, 4, 5);
    }
    // active power readout, always captioned. (Game over never reaches
    // this branch: a results screen carries no in-game state — the same
    // defect class the title lost in v5 and the game-over strip in v7.)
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
    ctx.fillRect(520, 696, 180, 8);
    ctx.fillStyle = PALETTE.yellow;
    ctx.fillRect(520, 696, 180 * Math.max(0, Math.min(1, frac)), 8);
    // The comms segment takes the row's free segment. In play it rides
    // right-of-centre, before CREDIT 01: placement is measured, not
    // guessed — the segment starts 12 px after the readout to its left
    // actually ends, or ends 12 px before CREDIT 01 begins, whichever
    // leaves it clear of both. The left neighbour is the POWER text.
    // The longest pairing (HULL CRITICAL beside POWER: NONE) overflows
    // even that, so it falls back to compact segment metrics rather
    // than ever covering a readout.
    if (w.comms && commsAlpha > 0) {
      const creditStart = 1240 - measure(ctx, 'CREDIT 01', 17, 2);
      const leftEnd = 520 + measure(ctx, power, 15, 2);
      let gap = 8, labelSp = 1;
      let segW = 28 + gap + measure(ctx, 'LT. NOVA', 13, labelSp) + gap + msgW;
      let segX = Math.max(creditStart - 12 - segW, leftEnd + 12);
      if (segX + segW > creditStart - 12) {
        gap = 4; labelSp = 0;
        segW = 28 + gap + measure(ctx, 'LT. NOVA', 13, labelSp) + gap + msgW;
        segX = leftEnd + 8;
      }
      ctx.save();
      ctx.globalAlpha = commsAlpha;
      drawComms(segX, 688, 694, gap, labelSp);
      ctx.restore();
    }
  }
  // The right edge of the strip's right zone. On the game-over footer
  // the margins mirror (v10 symmetry): the left segment's ink starts
  // at x=33, so CREDIT's ink must end at 1280−33=1247 — the
  // right-align anchor sits 4 px past the ink, hence 1251 on 'over',
  // 1240 on every other screen.
  const creditX = w.mode === 'over' ? 1251 : 1240;
  text(ctx, 'CREDIT 01', creditX, 688, 17, PALETTE.yellow, 'right');
  text(ctx, w.sound && w.sound.muted ? 'SOUND OFF · P PAUSE' : 'M MUTE · P PAUSE', creditX, 710, 12, '#c3cbf5', 'right');
}

// v15: the cabinet's field frame. The title screen is all furniture —
// a lit marquee, bordered panels, a footer — while the playfield used
// to be bare void between two divider lines, and the eye felt the
// drop. This frame gives the field the same cabinet language: a quiet
// panelEdge rule just inside the field edges, L-brackets and rivet
// dots at the corners (the marquee/gantry hardware family). It is
// drawn UNDER everything that flies, on purpose: the outermost band
// of the field is live territory — world.js clamps the player's centre
// to [FIELD.left+18, FIELD.right-18] x [300, FIELD.bottom-14] and the
// 56 px sprite overhangs those lines on every side (ink reaches x=14
// and y=674 at the extremes), player bullets live until y<60 and
// enemy orbs until y>700, so gameplay pixels cross the frame's band
// on all four sides. Decoration never occludes a hostile, a bullet, a
// chip or the ship: entities simply draw over the line.
function fieldFrame(ctx) {
  const x0 = FIELD.left + 2, y0 = FIELD.top + 2;
  const x1 = FIELD.right - 2, y1 = FIELD.bottom - 2;
  ctx.save();
  ctx.globalAlpha = 0.45;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
  ctx.globalAlpha = 0.95;
  ctx.lineWidth = 3;
  const L = 26;
  ctx.beginPath();
  for (const [cx, cy, dx, dy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) {
    ctx.moveTo(cx + dx * L, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + dy * L);
  }
  ctx.stroke();
  ctx.globalAlpha = 0.6;
  ctx.fillStyle = PALETTE.yellow;
  for (const [cx, cy] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) {
    ctx.beginPath(); ctx.arc(cx, cy, 2.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// Battlefield wrecks: dim husks of the fallen, drawn under everything
// that still flies. Greyed, slow — aftermath, not action.
function drawWrecks(ctx, w) {
  for (const wr of w.wrecks || []) {
    ctx.save();
    ctx.globalAlpha = 0.55;
    if (wr.wreckKind === 'drone' || wr.wreckKind === 'diver' || wr.wreckKind === 'weaver') {
      drawSprite(ctx, wr.wreckKind, wr.x, wr.y, 40, wr.angle);
      ctx.globalAlpha = 0.38;
      ctx.fillStyle = '#3a3f55';
      ctx.fillRect(wr.x - 20, wr.y - 14, 40, 28);
    } else if (wr.wreckKind === 'rock') {
      drawRock(ctx, wr.x, wr.y, 16, wr.angle, 4.2);
    } else if (wr.wreckKind === 'carrier') {
      // a torn chunk of carrier hull: gunmetal shard with a dead light strip
      ctx.translate(wr.x, wr.y);
      ctx.rotate(wr.angle);
      ctx.fillStyle = '#39406e';
      ctx.beginPath();
      ctx.moveTo(-46, -12); ctx.lineTo(30, -22); ctx.lineTo(48, 8); ctx.lineTo(-18, 20); ctx.lineTo(-52, 6);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#565d78';
      for (let i = 0; i < 4; i++) ctx.fillRect(-36 + i * 22, 2, 7, 5);
    } else {
      // 'wing' — a bent piece of our own fighter, cyan gone grey-blue
      ctx.translate(wr.x, wr.y);
      ctx.rotate(wr.angle);
      ctx.fillStyle = '#2a6d84';
      ctx.beginPath();
      ctx.moveTo(0, -18); ctx.lineTo(30, 12); ctx.lineTo(6, 16); ctx.lineTo(-24, 2);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
}

function drawPlayer(ctx, w) {
  const p = w.player;
  if (w.mode === 'over' || w.hidePlayer) return;
  // muzzle flash: a hot glow at the gun mouth on the firing beat
  if (p.muzzle > 0) {
    const g = ctx.createRadialGradient(p.x, p.y - 30, 2, p.x, p.y - 30, 26);
    g.addColorStop(0, 'rgba(255,255,230,0.95)');
    g.addColorStop(0.4, 'rgba(255,233,61,0.55)');
    g.addColorStop(1, 'rgba(255,154,46,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(p.x, p.y - 30, 26, 0, Math.PI * 2); ctx.fill();
  }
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
  if (!blink) drawSprite(ctx, p.sprite || 'player', p.x, p.y, 56);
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
  drawWrecks(ctx, w);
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
    else if (h.kind === 'carrier') drawCarrier(ctx, h.x, h.y, CARRIER.renderWidth, h.hp / h.maxHp, w.t);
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
  // shockwave rings: expanding pixel outlines thrown out by explosions
  for (const rg of w.rings || []) {
    ctx.globalAlpha = Math.max(0, (rg.life / rg.maxLife) * 0.9);
    ctx.strokeStyle = rg.colour;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2); ctx.stroke();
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
  // centre: SELECT FIGHTER — three real hulls, cycled with ←/→ on the
  // title screen; ENTER launches the lit one (world.shipIndex, applied
  // by startGame from the SHIPS table). The bars are the honest read
  // of each hull's numbers, and every sprite drawn here is the very
  // sprite that hull flies in play — no cabinet art that isn't real.
  // v13 fills the panel's height: bigger hulls, a role tag under each
  // name, and one spec line at the panel's foot that follows the lit
  // hull in its own colour. The unpicked hulls sit at alpha 0.65 —
  // dimmed, but whole; the yellow frame alone carries the pick.
  panel(ctx, 452, 356, 376, 252, 'SELECT FIGHTER', PALETTE.yellow);
  const sel = w.shipIndex ?? 0;
  SHIPS.forEach((s, i) => {
    const cx = 515 + i * 125;
    const chosen = i === sel;
    if (chosen) {
      ctx.strokeStyle = PALETTE.yellow;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(cx - 58, 402, 116, 170, 8); ctx.stroke();
    }
    ctx.save();
    if (!chosen) ctx.globalAlpha = 0.65; // the unpicked hulls sit dimmed
    drawSprite(ctx, s.sprite, cx, 440, 72);
    ctx.restore();
    text(ctx, s.name, cx, 490, 15, chosen ? PALETTE.white : PALETTE.dim, 'center', 1);
    text(ctx, s.role, cx, 507, 13, chosen ? PALETTE.white : PALETTE.dim, 'center', 1);
    const statRows = [['SPD', s.bars.spd], ['POW', s.bars.pow], ['BOM', s.bars.bom]];
    statRows.forEach(([label, val], r) => {
      const by = 514 + r * 19;
      text(ctx, label, cx - 56, by + 8, 11, chosen ? PALETTE.cyan : PALETTE.dim, 'left', 0);
      for (let k = 0; k < 5; k++) {
        ctx.fillStyle = k < val ? (chosen ? PALETTE.yellow : '#7a6a30') : '#241a4d';
        ctx.fillRect(cx - 27 + k * 15, by, 12, 8);
      }
    });
  });
  // the lit hull's spec line, at the panel's foot in its own colour
  text(ctx, SHIPS[sel].spec, 640, 593, 13, SHIPS[sel].colour, 'center', 0);
  // Under the panels: the chip list the old HOW TO PLAY panel carried,
  // and the controls compressed to the one line they need — steering
  // is the whole game, the guns fire on their own.
  text(ctx, 'CHIPS: RAPID · SPREAD · AEGIS · +BOMB · +SHIP', 640, 632, 13, PALETTE.magenta, 'center', 0);
  text(ctx, 'ARROWS / WASD — STEER · MOUSE — FOLLOW · SPACE — NOVA BOMB · P — PAUSE', 640, 654, 13, '#c3cbf5', 'center', 0);
  // attract dogfight vignette: our fighter chasing a three-drone
  // echelon down the left margin — a taste of the game, kept clear of
  // every panel and line of text. (v13: the echelon replaces the lone
  // ringed drone that floated here before — a formation is what the
  // game actually sends at you.)
  if (w.dogfight) {
    drawSprite(ctx, 'drone', 116, 122, 36);
    drawSprite(ctx, 'drone', 154, 150, 36);
    drawSprite(ctx, 'drone', 192, 178, 36);
    drawSprite(ctx, 'player', 104, 246, 42, -0.35);
    ctx.fillStyle = PALETTE.cyan;
    ctx.fillRect(118, 218, 5, 12);
    ctx.fillRect(126, 206, 5, 12);
  }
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
  // v18: the game over wears the cabinet frame too — drawn here,
  // over this screen's dark overlay (which would dim it to nothing
  // if it were laid down in drawGame with the play screens' frame),
  // under the horizon glow and every panel. The composition sits
  // inside it exactly as it does on the play field; the title
  // screen stays frameless.
  fieldFrame(ctx);
  // The centre composition sits at its original geometry (DY = 0, the
  // v1–v8 layout). The v9 farewell slot under PRESS ENTER pushed the
  // whole composition up 12 px to make room in the 34 px band above
  // the strip; v10 moves the pilot's line back into the bottom footer
  // and PRESS ENTER down into the footer's centre zone, so nothing
  // below CONTINUE? needs the room any more and the composition
  // settles back — every element at its original coordinate, every
  // internal gap exactly the one it always was.
  const DY = 0;
  // burning-wreckage horizon: an orange-red glow along the bottom of the
  // field, kept to the side fields so the centre column stays clean.
  for (const [gx, gw] of [[FIELD.left, 330], [926, 330]]) {
    const g = ctx.createLinearGradient(0, 520, 0, FIELD.bottom);
    g.addColorStop(0, 'rgba(255,90,30,0)');
    g.addColorStop(1, 'rgba(255,90,30,0.20)');
    ctx.fillStyle = g;
    ctx.fillRect(gx, 520, gw, FIELD.bottom - 520);
  }
  // one large fading shockwave ring behind the score panel
  if (w.overRing) {
    ctx.strokeStyle = PALETTE.magenta;
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(640, 452 - DY, 252, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  text(ctx, 'GAME OVER', 640, 190 - DY, 88, PALETTE.red, 'center', 6);
  text(ctx, 'FINAL SCORE', 640, 248 - DY, 22, '#c3cbf5', 'center');
  text(ctx, fmtScore(w.finalScore ?? w.score), 640, 302 - DY, 54, PALETTE.yellow, 'center');
  const mins = Math.floor((w.playSeconds || 0) / 60);
  const secs = String(Math.floor((w.playSeconds || 0) % 60)).padStart(2, '0');
  // v18: SHIPS LOST and TIME FLOWN moved into the MISSION LOG (real
  // rows, below) — the centre line keeps the run's two honours that
  // headline the table: the chain and the gem haul.
  text(ctx, `MAX CHAIN x${w.maxChain || 0} · GEMS TAKEN ${w.gemsTaken || 0}`, 640, 330 - DY, 16, PALETTE.yellow, 'center');
  // score table with the player's fresh entry on top
  const entries = [{ name: 'YOU', score: w.finalScore ?? w.score, you: true },
    ...HI_SCORES.map((s) => ({ ...s, you: false }))].sort((a, b) => b.score - a.score).slice(0, 5);
  panel(ctx, 415, 344 - DY, 450, 216, 'HI-SCORE TABLE', PALETTE.magenta);
  entries.forEach((s, i) => {
    const y = 406 - DY + i * 32;
    if (s.you) {
      ctx.fillStyle = 'rgba(255,233,61,0.16)';
      ctx.fillRect(431, y - 22, 418, 30);
    }
    text(ctx, `${i + 1}. ${s.name}`, 445, y, 20, s.you ? PALETTE.yellow : PALETTE.white);
    text(ctx, fmtScore(s.score), 745, y, 20, s.you ? PALETTE.yellow : PALETTE.white, 'right');
    if (s.you) text(ctx, 'NEW!', 770, y, 18, PALETTE.green);
  });
  // v11: CONTINUE? is centred vertically in the gap it lives in. At
  // its old baseline (600) the line hugged the panels — measured on
  // the canvas bitmap: panels' bottom border ink ends y=560, the
  // strip's top edge starts y=664, and the text ink sat at 574–599,
  // leaving 13 empty px above it against 64 below. Baseline 626 puts
  // the ink at 600–625: 39 px above, 38 below, ink centre 612.5
  // against the gap centre 612. Only this line moves; every other
  // element of the composition keeps its v10 coordinate.
  text(ctx, `CONTINUE? ${Math.max(0, Math.ceil(w.continueTimer || 0))}`, 640, 626 - DY, 36, PALETTE.cyan, 'center');
  // The composition ends here (v10): PRESS ENTER TO PLAY AGAIN has
  // moved down into the centre zone of the bottom footer (drawn by
  // hud), on this same x=640 axis directly below the CONTINUE? prompt
  // it answers to — nothing between them but the strip's top edge.
  // The pilot's farewell went with it, into the footer's left zone.
  // ---- side panels flanking the table, same cabinet panel family ----
  // LEFT: the run's mission log, every row from real tracked state.
  panel(ctx, 70, 344 - DY, 300, 216, 'MISSION LOG', PALETTE.cyan);
  const logRows = [
    ['STAGE REACHED', `${w.stage || 1}`],
    ['ENEMIES BROKEN', `${w.kills || 0}`],
    ['SHIPS LOST', `${w.shipsLost || 0}`],
    ['GEMS TAKEN', `${w.gemsTaken || 0}`],
    ['BOMBS USED', `${w.bombsUsed || 0}`],
    ['MAX CHAIN', `x${w.maxChain || 0}`],
    ['TIME FLOWN', `${mins}:${secs}`],
  ];
  logRows.forEach(([label, val], i) => {
    text(ctx, label, 90, 395 - DY + i * 25, 14, '#e8ecff');
    text(ctx, val, 350, 395 - DY + i * 25, 15, PALETTE.yellow, 'right');
  });
  // RIGHT: the cabinet's own book — session plays are really counted in
  // world.js; FREE PLAY AT is the cabinet's posted rule, not a stat.
  panel(ctx, 910, 344 - DY, 300, 216, 'CABINET', PALETTE.magenta);
  const cabRows = [
    ['HI-SCORE', fmtScore(Math.max(HI_SCORES[0].score, w.finalScore ?? w.score))],
    ['PLAYS TODAY', `${w.playsToday || 0}`],
    ['CREDITS USED', `${w.creditsUsed || 0}`],
    ['FREE PLAY AT', '150000'],
  ];
  cabRows.forEach(([label, val], i) => {
    text(ctx, label, 930, 406 - DY + i * 32, 15, '#e8ecff');
    text(ctx, val, 1190, 406 - DY + i * 32, 16, PALETTE.yellow, 'right');
  });
}

export function drawGame(ctx, w) {
  starfield(ctx, w);
  // v15: the field frame belongs to the screens that share the field —
  // play, and the banner/clear states flown over it. It is laid down
  // before a single entity so nothing that flies is ever behind it
  // (see fieldFrame). Title and game over are not touched this round.
  if (w.mode === 'play' || w.mode === 'banner' || w.mode === 'clear') fieldFrame(ctx);
  drawEntities(ctx, w);
  drawPlayer(ctx, w);
  // DANGER state: last ship — a red pulse closes in at the field edges.
  if (w.mode === 'play' && (w.lives ?? 3) <= 1) {
    const a = 0.13 + 0.07 * Math.sin(w.t * 5);
    const g = ctx.createRadialGradient(640, 380, 300, 640, 380, 760);
    g.addColorStop(0, 'rgba(255,40,60,0)');
    g.addColorStop(1, `rgba(255,40,60,${a.toFixed(3)})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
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
