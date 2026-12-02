// NOVA STRIKE '86 — staged scenes for the maker's screenshots (?shot=…).
// Each scene is a real state of the real game, frozen mid-action: the same
// entities, HUD and renderer the player gets, arranged at their best angle.

import { makeDrone, makeDiver, makeWeaver, makeRock, makeCarrier, makePlayerBullet, makeEnemyBullet, makeDrop, makePopup, makeParticle, makeRing, makeWreck, explosion } from './entities.js';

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
    w.hidePlayer = true; // no stray ship on the panel edges; the fighters live in the SELECT FIGHTER panel
    w.dogfight = true; // attract-mode dogfight vignette down the left margin
    for (let i = 0; i < 60; i++) {
      w.stars.push({ x: (i * 211 + 40) % 1280, y: (i * 97 + 15) % 720, s: i % 3 ? 2 : 3, v: 12 });
    }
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
    // Third formation row, staggered half a column, one slot shot away.
    for (let col = 0; col < 7; col++) {
      if (col === 3) continue;
      const d = makeDrone(349 + col * 98, 300, col, 2);
      d.x = d.homeX; d.y = d.homeY;
      w.hostiles.push(d);
    }
    // v18 density: the third row runs its full width, and a FOURTH
    // formation row packs the band under it. Two fourth-row slots
    // stay empty where divers already own the air (col 0: the diver
    // at 300,380; col 2: the diver at 470,372) — rows aligned, no
    // sprite ever hides another's shape.
    const d3x = makeDrone(349 + 7 * 98, 300, 7, 2);
    d3x.x = d3x.homeX; d3x.y = d3x.homeY;
    w.hostiles.push(d3x);
    for (const col of [1, 3, 4, 5, 6, 7]) {
      const d = makeDrone(300 + col * 98, 366, col, 3);
      d.x = d.homeX; d.y = d.homeY;
      w.hostiles.push(d);
    }
    w.hostiles.push(makeDiver(880, 300, 560));
    w.hostiles.push(makeDiver(300, 380, 560));
    w.hostiles.push(makeDiver(1060, 210, 700));
    w.hostiles.push(makeDiver(455, 470, 560));
    w.hostiles.push(makeDiver(905, 415, 700));
    // Second dive wave crossing the mid band on a clean diagonal,
    // staged mid-flight between the formation and the ship.
    w.hostiles.push(makeDiver(470, 372, 610));
    w.hostiles.push(makeDiver(630, 412, 770));
    w.hostiles.push(makeDiver(790, 452, 930));
    w.hostiles.push(makeDiver(950, 492, 1090));
    const wv1 = makeWeaver(180, 300); wv1.x = 210; wv1.y = 320;
    const wv2 = makeWeaver(1020, 430); wv2.x = 1050; wv2.y = 430;
    const wv3 = makeWeaver(120, 200); wv3.x = 120; wv3.y = 200;
    // v18: a fourth weaver skims the right-mid lane, clear of the
    // rock at 1182,418 and the diver crossing at 1060,210.
    const wv4 = makeWeaver(1150, 330); wv4.x = 1150; wv4.y = 330;
    w.hostiles.push(wv1, wv2, wv3, wv4);
    // v18: one more diver low on the right, under the dive wave and
    // clear of the ship's angled bullet streams.
    w.hostiles.push(makeDiver(720, 540, 640));
    // Tumbling asteroid rocks drifting through the fight, plus a thin
    // belt pair riding the far left/right edges of the mid band.
    const rk1 = makeRock(140, 480, 24); rk1.y = 480; rk1.angle = 0.7;
    const rk2 = makeRock(1090, 520, 20); rk2.y = 520; rk2.angle = 2.1;
    const rk3 = makeRock(92, 378, 18); rk3.y = 378; rk3.angle = 1.4;
    const rk4 = makeRock(1182, 418, 22); rk4.y = 418; rk4.angle = 2.8;
    w.hostiles.push(rk1, rk2, rk3, rk4);
    // v17: a low cluster so the bottom corners are not bare field —
    // clear of the ship at (560,566) and its bullet fan above it.
    const rk5 = makeRock(212, 610, 15); rk5.y = 610; rk5.angle = 0.4;
    const rk6 = makeRock(1012, 620, 17); rk6.y = 620; rk6.angle = 1.7;
    const rk7 = makeRock(330, 646, 12); rk7.y = 646; rk7.angle = 2.4;
    w.hostiles.push(rk5, rk6, rk7);
    w.queue = { divers: 0, weavers: 0, rocks: 0 };
    w.scenery = 'planet'; // nebula clouds + the ringed planet behind the fight
    w.comms = 'CHAIN x5 — KEEP IT HOT!';
    w.commsT = 1.2; // staged inside the transient window: the box fully visible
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
    // Second interleaved centre stream: the fan reads twice as dense.
    for (let i = 0; i < 6; i++) w.pbullets.push(makePlayerBullet(560, 494 - i * 52, 0));
    for (let i = 0; i < 8; i++) w.ebullets.push(makeEnemyBullet(240 + i * 110, 300 + (i % 3) * 90, 20, 200));
    for (let i = 0; i < 5; i++) w.ebullets.push(makeEnemyBullet(180 + i * 230, 420 + (i % 2) * 110, -14, 205));
    for (let i = 0; i < 5; i++) w.ebullets.push(makeEnemyBullet(200 + i * 220, 250, 12, 200));
    for (let i = 0; i < 6; i++) w.ebullets.push(makeEnemyBullet(300 + i * 150, 480, -10, 205));
    // v18: two more orb lanes in the same lanes' rhythm — one under
    // the fourth formation row, one low over the asteroid cluster.
    for (let i = 0; i < 6; i++) w.ebullets.push(makeEnemyBullet(280 + i * 140, 395, -8, 205));
    for (let i = 0; i < 4; i++) w.ebullets.push(makeEnemyBullet(360 + i * 170, 520, 10, 200));
    // Weaver aimed fire: two short streaks of orbs lanced at the ship,
    // so the mid band carries aimed bullet traffic too.
    for (const [sx, sy] of [[174, 245], [220, 283], [266, 322]]) {
      w.ebullets.push(makeEnemyBullet(sx, sy, 165, 138));
    }
    for (const [sx, sy] of [[983, 449], [925, 467], [868, 486]]) {
      w.ebullets.push(makeEnemyBullet(sx, sy, -207, 57));
    }
    explosion(w.particles, 402, 168, '#ff3df0', 18);
    explosion(w.particles, 986, 234, '#ff9a2e', 14);
    // A formation drone (col 2, row 0) caught mid-explosion, popup at the burst.
    explosion(w.particles, 496, 168, '#ff3df0', 22);
    for (let i = 0; i < 12; i++) {
      const bp = makeParticle(496 + (i % 4 - 1.5) * 13, 168 + (Math.floor(i / 4) - 1) * 13, i % 2 ? '#ff9a2e' : '#ff3df0', 20);
      bp.vx = 0; bp.vy = 0; bp.life = 0.85; bp.maxLife = 0.85; bp.r = 4;
      w.particles.push(bp);
    }
    // Second burst, on the row-1 drone at col 5 — chunky, with its ring.
    for (let i = 0; i < 12; i++) {
      const bp = makeParticle(798 + (i % 4 - 1.5) * 13, 234 + (Math.floor(i / 4) - 1) * 13, i % 2 ? '#ffe93d' : '#ff9a2e', 20);
      bp.vx = 0; bp.vy = 0; bp.life = 0.85; bp.maxLife = 0.85; bp.r = 4;
      w.particles.push(bp);
    }
    w.rings.push(makeRing(496, 168, '#ff3df0', 36, 0));
    w.rings.push(makeRing(798, 234, '#ff9a2e', 27, 0));
    w.popups.push(makePopup(496, 138, '+100'));
    w.popups.push(makePopup(402, 140, '+100'));
    w.popups.push(makePopup(798, 204, '+100'));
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
    w.drops.push(makeDrop(1005, 330, 'RAPID'));
    // v18: a fourth chip rides the low-left lane, clear of the new
    // rock cluster and the engine trail.
    w.drops.push(makeDrop(430, 545, 'BOMB'));
    w.player.muzzle = 0.06; // muzzle flash caught on the firing beat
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
    w.lives = 1; // LAST SHIP — the DANGER state: red vignette + DANGER label
    w.bombs = 1;
    w.hostiles = [];
    const carrier = makeCarrier(700, 244, 130);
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
    // Escort swarm: two arcs curving away from the carrier's flanks.
    for (const [ax, ay] of [[360, 350], [408, 306], [462, 272], [1040, 350], [992, 306], [938, 272]]) {
      const d = makeDrone(ax, ay, 0, 3);
      d.x = d.homeX; d.y = d.homeY;
      w.hostiles.push(d);
    }
    w.hostiles.push(makeDiver(240, 430, 430));
    w.hostiles.push(makeDiver(1120, 260, 800));
    const wv = makeWeaver(620, 458); wv.x = 620; wv.y = 458;
    w.hostiles.push(wv);
    // Fill for the empty side fields: a weaver working the mid-left and
    // a diver crossing the mid-right, inside the escort arcs' outer edge.
    const wvL = makeWeaver(300, 470); wvL.x = 300; wvL.y = 470;
    w.hostiles.push(wvL);
    w.hostiles.push(makeDiver(1100, 470, 900));
    // v18 density: the escort screen thickens to 30 hostiles — a
    // second weaver inside the left arc, a diver under the right
    // gantry, one low-left diver, and a bottom arc of four drones
    // sweeping under the carrier, every slot checked clear of the
    // turret fans, the BOMB drop and the player's bullet fan.
    const wvB = makeWeaver(430, 430); wvB.x = 430; wvB.y = 430;
    w.hostiles.push(wvB);
    w.hostiles.push(makeDiver(1150, 380, 980));
    w.hostiles.push(makeDiver(380, 520, 500));
    for (const [ax, ay] of [[455, 500], [545, 528], [880, 530], [975, 515]]) {
      const d = makeDrone(ax, ay, 0, 4);
      d.x = d.homeX; d.y = d.homeY;
      w.hostiles.push(d);
    }
    const rk = makeRock(150, 210, 21); rk.y = 210; rk.angle = 1.2;
    w.hostiles.push(rk);
    w.queue = { divers: 0, weavers: 0, rocks: 0 };
    w.scenery = 'station'; // docking-station pylons flanking the boss arena
    w.comms = 'CORE EXPOSED — HIT IT!';
    w.commsT = 1.2; // staged inside the transient window: the box fully visible
    w.chain = 7; w.chainTimer = 1.0; w.maxChain = 7; // CHAIN x7, decay bar at 40%
    w.shotWarning = true; // the red WARNING strip, frozen across the playfield top
    // Player parked in the carrier's firing lane: the stream lands on the hull.
    w.player.x = 640; w.player.y = 572;
    w.player.shieldTimer = 0;
    w.player.aegis = true;
    w.player.rapidTimer = 7.5;
    w.player.muzzle = 0.06;
    bulletFan(w, 640, 520, 8, 4, 0, true);
    // Impact sparks where the stream bites the carrier, with a fat popup.
    explosion(w.particles, 640, 320, '#ff9a2e', 14);
    explosion(w.particles, 626, 306, '#ff3df0', 8);
    w.rings.push(makeRing(640, 320, '#ff3df0', 24, 0));
    w.popups.push(makePopup(700, 352, '+500'));
    // TWO turret fans in flight at once from both carrier turrets —
    // seven orbs a row now, spaced tight enough to read as curtains.
    for (const off of [-127, 127]) {
      for (let i = -3; i <= 3; i++) {
        w.ebullets.push(makeEnemyBullet(700 + off + i * 27, 330 + Math.abs(i) * 14, i * 40, 190));
        w.ebullets.push(makeEnemyBullet(700 + off + i * 31, 388 + Math.abs(i) * 15, i * 55, 200));
        // v18: a third, wider row under each fan — the curtain reads
        // as a curtain, same geometry, one beat lower.
        w.ebullets.push(makeEnemyBullet(700 + off + i * 34, 446 + Math.abs(i) * 16, i * 70, 210));
      }
    }
    // Wing-pod fans: a diagonal curtain of orbs raking down-outward from
    // each wing pod, so the side fields carry bullet patterns too.
    for (let k = 0; k < 8; k++) {
      w.ebullets.push(makeEnemyBullet(486 - k * 27, 306 + k * 29, -64 - k * 14, 196));
      w.ebullets.push(makeEnemyBullet(914 + k * 27, 306 + k * 29, 64, 196));
    }
    // Hull damage: grey smoke + flame licking two hull plates.
    for (const [hx, hy] of [[560, 208], [848, 216]]) {
      for (let i = 0; i < 6; i++) {
        const sp = makeParticle(hx + (i % 3 - 1) * 16, hy - Math.floor(i / 3) * 14, '#565d78', 10);
        sp.vx = 0; sp.vy = 0; sp.life = 0.85; sp.maxLife = 0.85; sp.r = 8 + (i % 3) * 2.5;
        w.particles.push(sp);
      }
      for (let i = 0; i < 6; i++) {
        const fp = makeParticle(hx + (i % 3 - 1) * 10, hy + 8, i % 2 ? '#ff4757' : '#ff9a2e', 10);
        fp.vx = 0; fp.vy = 0; fp.life = 0.85; fp.maxLife = 0.85; fp.r = 3.5;
        w.particles.push(fp);
      }
    }
    // One turret caught mid-explosion: chunky burst + shockwave ring.
    for (let i = 0; i < 12; i++) {
      const bp = makeParticle(573 + (i % 4 - 1.5) * 12, 240 + (Math.floor(i / 4) - 1) * 12, i % 2 ? '#ff9a2e' : '#ff3df0', 20);
      bp.vx = 0; bp.vy = 0; bp.life = 0.85; bp.maxLife = 0.85; bp.r = 4;
      w.particles.push(bp);
    }
    w.rings.push(makeRing(573, 240, '#ff9a2e', 30, 0));
    w.popups.push(makePopup(540, 200, '+100'));
    w.popups.push(makePopup(512, 330, '+10'));
    w.popups.push(makePopup(898, 318, '+250', '#ff9a2e'));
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
    w.kills = 87; // ENEMIES BROKEN, for the MISSION LOG panel
    w.gemsTaken = 12;
    w.bombsUsed = 2;
    w.playsToday = 3; // the cabinet's third play of the day (really counted live)
    w.creditsUsed = 3;
    w.comms = 'SIGNAL LOST… COIN TO CONTINUE.';
    w.shipsLost = 3;
    w.playSeconds = 277; // TIME 4:37
    w.maxChain = 7;
    w.continueTimer = 8.6; // CONTINUE? 9
    w.queue = { divers: 0, weavers: 0, rocks: 0 };
    w.hostiles = [];
    w.pbullets = [];
    w.ebullets = [];
    w.overRing = true; // one large fading shockwave ring behind the panels
    // Denser starfield + drifting wreck embers behind the panel.
    for (let i = 0; i < 90; i++) {
      w.stars.push({ x: (i * 137) % 1280, y: (i * 89) % 720, s: i % 3 ? 2 : 3, v: 10 });
    }
    // BATTLEFIELD AFTERMATH: wreck husks scattered through the open side
    // fields only — the centre column (title, score, table, CONTINUE)
    // keeps a clean dark halo, nothing staged within x 360..920.
    w.wrecks = [
      makeWreck('drone', 120, 180, 0.7),
      makeWreck('carrier', 1095, 175, 0.3),
      makeWreck('rock', 225, 300, 1.9),
      makeWreck('diver', 1150, 330, 2.4),
      makeWreck('wing', 135, 465, 0.9),
      makeWreck('drone', 1085, 480, 1.8),
      makeWreck('weaver', 250, 585, 0.4),
      makeWreck('rock', 1015, 595, 0.8),
      makeWreck('drone', 315, 175, 2.9),
      makeWreck('carrier', 180, 615, 1.1),
      // v17: aftermath thickened in the side + lower fields only —
      // every added husk stays outside the x 360..920 centre column.
      makeWreck('diver', 88, 262, 1.3),
      makeWreck('drone', 96, 560, 2.6),
      makeWreck('rock', 1200, 590, 0.5),
      makeWreck('diver', 322, 636, 1.5),
      makeWreck('weaver', 962, 640, 0.9),
    ];
    // Grey smoke puffs hanging over the bigger wrecks.
    for (const [sx, sy] of [[120, 162], [1095, 158], [135, 448], [1085, 463], [250, 568], [96, 545], [1200, 575], [322, 620]]) {
      for (let i = 0; i < 2; i++) {
        const sp = makeParticle(sx + i * 22 - 10, sy - i * 12, '#565d78', 10);
        sp.vx = 0; sp.vy = 0; sp.life = 0.85; sp.maxLife = 0.85; sp.r = 9 + i * 3.5;
        w.particles.push(sp);
      }
    }
    // ~40 embers rising through the side fields (v17: 64 — denser
    // aftermath, same side bands, never the centre column).
    for (let i = 0; i < 64; i++) {
      const ep = makeParticle(
        i % 2 ? 940 + ((i * 47) % 280) : 60 + ((i * 53) % 280),
        380 + ((i * 61) % 260),
        ['#ff9a2e', '#ff4757', '#ffe93d'][i % 3], 10);
      ep.vx = 0; ep.vy = 0; ep.life = 0.85; ep.maxLife = 0.85; ep.r = 2 + (i % 2);
      w.particles.push(ep);
    }
    // v17: drifting debris chunks in the lower side fields, below the
    // panels and outside the centre column — grey hull shards with a
    // few still-warm orange edges.
    for (let i = 0; i < 12; i++) {
      const left = i % 2 === 0;
      const dp = makeParticle(
        left ? 80 + ((i * 67) % 240) : 960 + ((i * 71) % 230),
        578 + ((i * 29) % 66),
        i % 3 ? '#8a93b8' : '#ff9a2e', 10);
      dp.vx = 0; dp.vy = 0; dp.life = 0.85; dp.maxLife = 0.85; dp.r = 2.5 + (i % 2);
      w.particles.push(dp);
    }
    explosion(w.particles, 290, 605, '#2ee6ff', 22);
    explosion(w.particles, 268, 210, '#ff9a2e', 10);
    explosion(w.particles, 1010, 250, '#ff4757', 10);
    explosion(w.particles, 470, 500, '#ff9a2e', 8);
    w.t = 1.2;
    return;
  }
}
