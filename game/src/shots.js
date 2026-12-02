// NOVA STRIKE '86 — staged scenes for the maker's screenshots (?shot=…).
// Each scene is a real state of the real game, frozen mid-action: the same
// entities, HUD and renderer the player gets, arranged at their best angle.

import { makeDrone, makeDiver, makeWeaver, makeRock, makeCarrier, makePlayerBullet, makeEnemyBullet, makeDrop, makePopup, makeParticle, explosion } from './entities.js';

function bulletFan(world, x, y, n, spread, speed, up) {
  for (let i = 0; i < n; i++) {
    const yy = y - i * 46;
    if (yy < 90) break;
    world.pbullets.push(makePlayerBullet(x + (i % 2 ? spread : -spread) * (i / n), yy, 0));
    void speed; void up;
  }
}

export function applyShot(world, name) {
  const w = world;
  if (name === 'title') {
    w.toTitle();
    w.t = 0.5; // INSERT COIN blink caught in its ON beat
    w.hidePlayer = true; // no stray ship on the panel edges; the hero ship lives in the HOW TO PLAY panel
    return;
  }

  if (name === 'stage3') {
    w.startGame();
    w.mode = 'play';
    w.stage = 3;
    w.spec = w.stageSpec(3);
    w.score = 84720;
    w.kills = 41;
    w.hostiles = [];
    // Two ragged formation rows — a few slots already shot away.
    const gaps = new Set([3, 11]);
    for (let i = 0; i < 16; i++) {
      if (gaps.has(i)) continue;
      const col = i % 8, row = Math.floor(i / 8);
      const d = makeDrone(300 + col * 98, 168 + row * 66, col, row);
      d.x = d.homeX; d.y = d.homeY;
      w.hostiles.push(d);
    }
    w.hostiles.push(makeDiver(880, 300, 560));
    w.hostiles.push(makeDiver(300, 380, 560));
    w.hostiles.push(makeDiver(1060, 210, 700));
    const wv1 = makeWeaver(180, 300); wv1.x = 210; wv1.y = 320;
    const wv2 = makeWeaver(1020, 430); wv2.x = 1050; wv2.y = 430;
    w.hostiles.push(wv1, wv2);
    // Two tumbling asteroid rocks drifting through the fight.
    const rk1 = makeRock(140, 480, 24); rk1.y = 480; rk1.angle = 0.7;
    const rk2 = makeRock(1090, 520, 20); rk2.y = 520; rk2.angle = 2.1;
    w.hostiles.push(rk1, rk2);
    w.queue = { divers: 0, weavers: 0, rocks: 0 };
    w.chain = 5; w.chainTimer = 1.5; w.maxChain = 6; // CHAIN x5, decay bar at 60%
    // The player, mid-strafe, SPREAD shot blazing.
    w.player.x = 560; w.player.y = 566;
    w.player.shieldTimer = 0;
    w.player.spreadTimer = 9.4;
    for (let i = 0; i < 7; i++) {
      w.pbullets.push(makePlayerBullet(560, 520 - i * 52, 0));
      w.pbullets.push(makePlayerBullet(548 - i * 9, 528 - i * 50, -150));
      w.pbullets.push(makePlayerBullet(572 + i * 9, 528 - i * 50, 150));
    }
    for (let i = 0; i < 8; i++) w.ebullets.push(makeEnemyBullet(240 + i * 110, 300 + (i % 3) * 90, 20, 200));
    for (let i = 0; i < 5; i++) w.ebullets.push(makeEnemyBullet(180 + i * 230, 420 + (i % 2) * 110, -14, 205));
    explosion(w.particles, 402, 168, '#ff3df0', 18);
    explosion(w.particles, 986, 234, '#ff9a2e', 14);
    // A formation drone (col 2, row 0) caught mid-explosion, popup at the burst.
    explosion(w.particles, 496, 168, '#ff3df0', 22);
    for (let i = 0; i < 12; i++) {
      const bp = makeParticle(496 + (i % 4 - 1.5) * 13, 168 + (Math.floor(i / 4) - 1) * 13, i % 2 ? '#ff9a2e' : '#ff3df0', 20);
      bp.vx = 0; bp.vy = 0; bp.life = 0.85; bp.maxLife = 0.85; bp.r = 4;
      w.particles.push(bp);
    }
    w.popups.push(makePopup(496, 138, '+100'));
    w.popups.push(makePopup(402, 140, '+100'));
    w.popups.push(makePopup(986, 206, '+250', '#ff9a2e'));
    w.popups.push(makePopup(700, 330, '+500', '#59ff7a'));
    // Engine trail ribbon behind the player ship.
    for (let i = 0; i < 7; i++) {
      const tp = makeParticle(560 + (i % 3 - 1) * 5, 596 + i * 9, i % 2 ? '#ff9a2e' : '#2ee6ff', 20);
      tp.vx = 0; tp.vy = 0; tp.life = 0.8 - i * 0.09; tp.maxLife = 0.85; tp.r = 3 - (i > 3 ? 1 : 0);
      w.particles.push(tp);
    }
    w.drops.push(makeDrop(760, 380, 'SPREAD'));
    w.drops.push(makeDrop(240, 470, 'GEM'));
    w.t = 3.2;
    return;
  }

  if (name === 'boss') {
    w.startGame();
    w.mode = 'play';
    w.stage = 5;
    w.spec = w.stageSpec(5);
    w.score = 152300;
    w.kills = 96;
    w.lives = 2;
    w.bombs = 1;
    w.hostiles = [];
    const carrier = makeCarrier(700, 210, 130);
    carrier.hp = 78;
    w.carrier = carrier;
    w.hostiles.push(carrier);
    for (let i = 0; i < 6; i++) {
      const d = makeDrone(180 + i * 60, 300 + (i % 2) * 60, i, 0);
      d.x = d.homeX; d.y = d.homeY;
      w.hostiles.push(d);
    }
    for (let i = 0; i < 4; i++) {
      const d = makeDrone(880 + i * 62, 330 + (i % 2) * 56, i, 1);
      d.x = d.homeX; d.y = d.homeY;
      w.hostiles.push(d);
    }
    w.hostiles.push(makeDiver(240, 430, 430));
    w.hostiles.push(makeDiver(1120, 260, 800));
    const wv = makeWeaver(620, 420); wv.x = 640; wv.y = 420;
    w.hostiles.push(wv);
    const rk = makeRock(150, 210, 21); rk.y = 210; rk.angle = 1.2;
    w.hostiles.push(rk);
    w.queue = { divers: 0, weavers: 0, rocks: 0 };
    w.chain = 3; w.chainTimer = 1.0; w.maxChain = 5; // CHAIN x3, decay bar at 40%
    w.shotWarning = true; // the red WARNING strip, frozen across the playfield top
    // Player parked in the carrier's firing lane: the stream lands on the hull.
    w.player.x = 640; w.player.y = 572;
    w.player.shieldTimer = 0;
    w.player.aegis = true;
    w.player.rapidTimer = 7.5;
    bulletFan(w, 640, 520, 8, 4, 0, true);
    // Impact sparks where the stream bites the carrier, with a fat popup.
    explosion(w.particles, 640, 284, '#ff9a2e', 14);
    explosion(w.particles, 628, 270, '#ff3df0', 8);
    w.popups.push(makePopup(664, 326, '+500'));
    // turret fans falling from both carrier turrets
    for (const off of [-110, 110]) {
      for (let i = -2; i <= 2; i++) {
        w.ebullets.push(makeEnemyBullet(700 + off + i * 34, 292 + Math.abs(i) * 22, i * 40, 190));
      }
    }
    explosion(w.particles, 590, 176, '#ff3df0', 16);
    w.popups.push(makePopup(512, 330, '+10'));
    w.popups.push(makePopup(812, 330, '+250', '#ff9a2e'));
    w.drops.push(makeDrop(980, 470, 'BOMB'));
    w.t = 5.1;
    return;
  }

  if (name === 'gameover') {
    w.startGame();
    w.mode = 'over';
    w.stage = 6;
    w.score = 127450;
    w.finalScore = 127450;
    w.lives = -1;
    w.shipsLost = 3;
    w.playSeconds = 277; // TIME 4:37
    w.maxChain = 7;
    w.continueTimer = 8.6; // CONTINUE? 9
    w.queue = { divers: 0, weavers: 0, rocks: 0 };
    w.hostiles = [];
    w.pbullets = [];
    w.ebullets = [];
    // Denser starfield + drifting wreck embers behind the panel.
    for (let i = 0; i < 90; i++) {
      w.stars.push({ x: (i * 137) % 1280, y: (i * 89) % 720, s: i % 3 ? 2 : 3, v: 10 });
    }
    explosion(w.particles, 640, 560, '#2ee6ff', 22);
    explosion(w.particles, 268, 210, '#ff9a2e', 10);
    explosion(w.particles, 1010, 250, '#ff4757', 10);
    explosion(w.particles, 470, 500, '#ff9a2e', 8);
    w.t = 1.2;
    return;
  }
}
