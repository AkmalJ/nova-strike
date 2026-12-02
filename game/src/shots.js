// NOVA STRIKE '86 — staged scenes for the maker's screenshots (?shot=…).
// Each scene is a real state of the real game, frozen mid-action: the same
// entities, HUD and renderer the player gets, arranged at their best angle.

import { makeDrone, makeDiver, makeWeaver, makeCarrier, makePlayerBullet, makeEnemyBullet, makeDrop, makePopup, explosion } from './entities.js';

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
    w.player.x = 150; w.player.y = 618; // parked clear of the panels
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
    w.queue = { divers: 0, weavers: 0, rocks: 0 };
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
    explosion(w.particles, 402, 168, '#ff3df0', 18);
    explosion(w.particles, 986, 234, '#ff9a2e', 14);
    w.popups.push(makePopup(402, 140, '+100'));
    w.popups.push(makePopup(986, 206, '+250', '#ff9a2e'));
    w.popups.push(makePopup(700, 330, '+500', '#59ff7a'));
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
    const carrier = makeCarrier(700, 172, 130);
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
    w.queue = { divers: 0, weavers: 0, rocks: 0 };
    w.player.x = 430; w.player.y = 572;
    w.player.shieldTimer = 0;
    w.player.aegis = true;
    w.player.rapidTimer = 7.5;
    bulletFan(w, 430, 520, 8, 4, 0, true);
    // turret fans falling from both carrier turrets
    for (const off of [-110, 110]) {
      for (let i = -2; i <= 2; i++) {
        w.ebullets.push(makeEnemyBullet(700 + off + i * 34, 250 + Math.abs(i) * 22, i * 40, 190));
      }
    }
    explosion(w.particles, 590, 150, '#ff3df0', 16);
    w.popups.push(makePopup(590, 118, '+10'));
    w.popups.push(makePopup(812, 300, '+250', '#ff9a2e'));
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
    w.continueTimer = 8.6; // CONTINUE? 9
    w.queue = { divers: 0, weavers: 0, rocks: 0 };
    w.hostiles = [];
    w.pbullets = [];
    w.ebullets = [];
    explosion(w.particles, 640, 560, '#2ee6ff', 22);
    w.t = 1.2;
    return;
  }
}
