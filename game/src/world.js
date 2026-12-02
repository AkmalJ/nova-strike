// NOVA STRIKE '86 — the living cabinet: state machine, spawning, combat,
// collisions and scoring. Modes: title → banner → play → clear → banner …
// and play → over when the last ship burns.

import { FIELD, PLAYER, SCORES, STAGES, CARRIER, CHAIN, DROP_CHANCE, POWERUP_KINDS, SHIPS } from './config.js';
import {
  makePlayer, makeDrone, makeDiver, makeWeaver, makeRock, makeCarrier,
  makePlayerBullet, makeEnemyBullet, makeDrop, makePopup, makeParticle, explosion, shockwave, makeWreck, HOSTILE_KINDS,
} from './entities.js';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export class World {
  constructor(sound) {
    this.sound = sound;
    this.t = 0;
    // Age of the current comms line in seconds. During play the box is
    // transient (render.js fades it on this clock); it starts at
    // Infinity — "posted long ago" — so nothing shows until say().
    this.commsT = Infinity;
    // Cabinet-session counters: real plays through this page load. They
    // are NOT reset by toTitle/startGame — the game-over CABINET panel
    // reads them, and a fresh page load honestly starts them again.
    this.playsToday = 0;
    this.creditsUsed = 0;
    // SELECT FIGHTER: which SHIPS row the pilot last picked on the
    // title screen. The cabinet remembers it across runs — toTitle
    // and startGame never reset it; startGame applies it.
    this.shipIndex = 0;
    // Two-layer parallax starfield: a far layer of small dim slow stars
    // and a near layer of bigger bright fast ones, ~210 in all.
    this.stars = Array.from({ length: 210 }, () => {
      const near = Math.random() < 0.45;
      return {
        x: Math.random() * 1280, y: Math.random() * 720,
        s: near ? 3 : 2, v: near ? 55 + Math.random() * 55 : 14 + Math.random() * 30,
      };
    });
    this.toTitle();
  }

  toTitle() {
    this.mode = 'title';
    this.comms = 'READY WHEN YOU ARE, PILOT.';
    this.scenery = null;
    this.dogfight = false;
    this.overRing = false;
    this.score = 0;
    this.hostiles = [];
    this.pbullets = [];
    this.ebullets = [];
    this.particles = [];
    this.popups = [];
    this.drops = [];
    this.rings = [];
    this.wrecks = [];
    this.player = makePlayer();
    this.flash = 0;
    this.chain = 0;
    this.chainTimer = 0;
    this.maxChain = 0;
    this.shipsLost = 0;
    this.gemsTaken = 0;
    this.bombsUsed = 0;
    this.playSeconds = 0;
    this.warningTimer = 0;
    this.shotWarning = false;
    this.hidePlayer = false;
    this.queue = { divers: 0, weavers: 0, rocks: 0 };
    this.spec = this.stageSpec(1);
    this.stage = 1;
    this.lives = PLAYER.startLives;
    this.bombs = PLAYER.startBombs;
    // A quiet formation idles behind the attract screen.
    this.hostiles = this.formation(16, 176);
  }

  // Title-screen ship select: ←/→ (or A/D) walk the highlight through
  // the SHIPS table, wrapping at both ends.
  cycleShip(d) {
    this.shipIndex = (this.shipIndex + d + SHIPS.length) % SHIPS.length;
    this.sound.pickup();
  }

  startGame() {
    this.score = 0;
    this.lives = PLAYER.startLives;
    this.kills = 0;
    this.stagesCleared = 0;
    this.playSeconds = 0;
    this.chain = 0;
    this.chainTimer = 0;
    this.maxChain = 0;
    this.shipsLost = 0;
    this.gemsTaken = 0;
    this.bombsUsed = 0;
    this.rings = [];
    this.wrecks = [];
    this.playsToday++;
    this.creditsUsed++;
    this.warningTimer = 0;
    this.shotWarning = false;
    this.hidePlayer = false;
    this.player = makePlayer();
    // The picked fighter is real: its sprite, speed, base fire and
    // starting bombs all come from its SHIPS row, and they ride the
    // player object through stage advances and respawns untouched.
    const ship = SHIPS[this.shipIndex] || SHIPS[0];
    this.player.shipId = ship.id;
    this.player.sprite = ship.sprite;
    this.player.speedMul = ship.speedMul;
    this.player.fireInterval = ship.fireInterval;
    this.player.baseSpread = ship.baseSpread;
    this.bombs = ship.startBombs;
    this.startStage(1);
    this.sound.coin();
  }

  // Post a radio line from LT. NOVA: replaces whatever she was saying
  // and restarts the transient clock, so the box fades in fresh.
  say(text) {
    this.comms = text;
    this.commsT = 0;
  }

  stageSpec(n) {
    const row = STAGES[Math.min(n - 1, STAGES.length - 1)];
    const extra = Math.max(0, n - STAGES.length);
    return {
      drones: row.drones + extra * 4,
      divers: row.divers + extra,
      weavers: row.weavers + extra,
      rocks: row.rocks + extra,
      enemySpeed: row.enemySpeed + extra * 0.05,
      fireRate: row.fireRate + extra * 0.001,
      boss: n % 5 === 0,
    };
  }

  formation(count, topY) {
    const out = [];
    const cols = 8;
    const rows = Math.ceil(count / cols);
    for (let i = 0; i < count; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      out.push(makeDrone(300 + col * 98, topY + row * 62, col, row));
    }
    return out;
  }

  startStage(n) {
    this.stage = n;
    this.spec = this.stageSpec(n);
    if (this.spec.boss) this.say('CARRIER INBOUND — BRACE!');
    else this.say(`STAGE ${n} — GIVE 'EM FIRE!`);
    this.mode = 'banner';
    this.bannerTimer = 1.9;
    this.pbullets = [];
    this.ebullets = [];
    this.drops = [];
    this.player.x = 640;
    this.player.y = 592;
    this.player.shieldTimer = Math.max(this.player.shieldTimer, 1.2);
    this.hostiles = this.formation(this.spec.drones, 150);
    this.queue = { divers: this.spec.divers, weavers: this.spec.weavers, rocks: this.spec.rocks };
    this.spawnTimer = 1.2;
    this.carrier = null;
    if (this.spec.boss) {
      this.carrier = makeCarrier(640, 168, CARRIER.hp);
      this.hostiles.push(this.carrier);
      this.warningTimer = 2.6; // the red WARNING strip flashes as the boss arrives
    }
  }

  hostilesLeft() {
    return this.hostiles.filter((h) => !h.dead).length +
      this.queue.divers + this.queue.weavers + this.queue.rocks;
  }

  addScore(n, x, y, label) {
    this.score += n;
    if (label) this.popups.push(makePopup(x, y, label, '#ffe93d'));
  }

  killHostile(h) {
    h.dead = true;
    this.kills++;
    const colours = { drone: '#ff3df0', diver: '#ff9a2e', weaver: '#59ff7a', rock: '#b8ab98', carrier: '#ff3df0' };
    explosion(this.particles, h.x, h.y, colours[h.kind] || '#ffffff', h.kind === 'carrier' ? 60 : 16);
    // Every explosion throws a shockwave ring, and the wreck stays behind.
    shockwave(this, h.x, h.y, colours[h.kind] || '#ffffff');
    if (this.wrecks.length < 12) this.wrecks.push(makeWreck(h.kind, h.x, h.y, Math.random() * 6.28));
    // CHAIN scoring: chainTier is the chain built BEFORE this kill (0 cold),
    // so the kill pays base × (1 + 0.5 × chainTier); then the chain grows
    // by one (cap x8) and its 2.5 s decay window restarts.
    const base = SCORES[h.kind] || 100;
    const tierBefore = this.chain;
    const pts = Math.round(base * (1 + 0.5 * tierBefore));
    this.chain = Math.min(CHAIN.cap, tierBefore + 1);
    if (this.chain === 4) this.say('CHAIN x4 — KEEP IT HOT!');
    if (this.chain === CHAIN.cap && tierBefore < CHAIN.cap) this.say('MAX CHAIN — UNSTOPPABLE!');
    this.chainTimer = CHAIN.window;
    if (this.chain > this.maxChain) this.maxChain = this.chain;
    this.addScore(pts, h.x, h.y, `+${pts}`);
    if (h.kind === 'carrier') {
      this.sound.bigBoom();
      this.carrier = null;
      this.flash = Math.max(this.flash, 0.3);
    } else {
      this.sound.boom();
      if (Math.random() < DROP_CHANCE) {
        const kind = POWERUP_KINDS[Math.floor(Math.random() * POWERUP_KINDS.length)];
        this.drops.push(makeDrop(h.x, h.y, kind));
      }
    }
  }

  hurtPlayer() {
    const p = this.player;
    if (p.shieldTimer > 0 || this.mode !== 'play') return;
    if (p.aegis) {
      p.aegis = false;
      p.shieldTimer = 1.6;
      this.sound.hurt();
      return;
    }
    this.lives--;
    this.shipsLost++;
    explosion(this.particles, p.x, p.y, '#2ee6ff', 30);
    this.sound.hurt();
    this.ebullets = [];
    if (this.lives < 0) {
      this.mode = 'over';
      this.say('SIGNAL LOST… COIN TO CONTINUE.');
      this.continueTimer = 9.9;
      this.finalScore = this.score;
    } else {
      if (this.lives <= 1) this.say('HULL CRITICAL — ONE SHIP LEFT!');
      p.x = 640; p.y = 592;
      p.shieldTimer = PLAYER.respawnShieldSeconds;
    }
  }

  fireBomb() {
    if (this.bombs <= 0 || this.mode !== 'play') return;
    this.bombs--;
    this.bombsUsed++;
    this.flash = 0.45;
    this.sound.bomb();
    for (const h of this.hostiles) {
      if (h.dead) continue;
      if (h.kind === 'carrier') { h.hp -= 30; this.addScore(SCORES.carrierHit * 3, h.x, h.y, 'BOMB!'); }
      else { this.score += 25; this.killHostile(h); }
    }
    this.ebullets = [];
  }

  applyDrop(d) {
    const p = this.player;
    this.sound.pickup();
    if (d.dropKind === 'RAPID') { p.rapidTimer = 12; this.popups.push(makePopup(p.x, p.y - 30, 'RAPID FIRE!', '#2ee6ff')); }
    else if (d.dropKind === 'SPREAD') { p.spreadTimer = 14; this.popups.push(makePopup(p.x, p.y - 30, 'SPREAD SHOT!', '#ff3df0')); }
    else if (d.dropKind === 'AEGIS') { p.aegis = true; this.popups.push(makePopup(p.x, p.y - 30, 'AEGIS SHIELD!', '#59ff7a')); }
    else if (d.dropKind === 'BOMB') { this.bombs++; this.popups.push(makePopup(p.x, p.y - 30, '+1 BOMB', '#ff9a2e')); }
    else if (d.dropKind === 'LIFE') { this.lives++; this.popups.push(makePopup(p.x, p.y - 30, '+1 SHIP', '#ff4757')); }
    else { this.gemsTaken++; this.addScore(SCORES.gem, d.x, d.y, `GEM +${SCORES.gem}`); }
  }

  update(dt, input) {
    this.t += dt;
    this.commsT += dt; // the transient comms clock (Infinity + dt stays Infinity)
    // Chain decay: let the window run out and the chain goes cold.
    if (this.chainTimer > 0) {
      this.chainTimer -= dt;
      if (this.chainTimer <= 0) { this.chainTimer = 0; this.chain = 0; }
    }
    if (this.warningTimer > 0) this.warningTimer -= dt;
    for (const s of this.stars) {
      s.y += s.v * dt * (this.mode === 'play' ? 2.2 : 1);
      if (s.y > 724) { s.y = -4; s.x = Math.random() * 1280; }
    }
    this.updateFx(dt);
    if (this.flash > 0) this.flash -= dt;

    if (this.mode === 'title') {
      this.swayFormation(dt, 0.5);
      if (input.take('ArrowLeft') || input.take('KeyA')) this.cycleShip(-1);
      if (input.take('ArrowRight') || input.take('KeyD')) this.cycleShip(1);
      if (input.take('Enter')) { this.sound.unlock(); this.startGame(); }
      return;
    }
    if (this.mode === 'banner') {
      this.bannerTimer -= dt;
      this.swayFormation(dt, 0.7);
      if (this.bannerTimer <= 0) this.mode = 'play';
      return;
    }
    if (this.mode === 'clear') {
      this.clearTimer -= dt;
      if (this.clearTimer <= 0) this.startStage(this.stage + 1);
      return;
    }
    if (this.mode === 'over') {
      this.continueTimer = Math.max(0, this.continueTimer - dt);
      if (input.take('Enter')) { this.sound.unlock(); this.startGame(); }
      return;
    }
    this.updatePlay(dt, input);
  }

  updateFx(dt) {
    for (const arr of [this.particles, this.popups]) {
      for (const e of arr) {
        e.life -= dt;
        if (e.life <= 0) e.dead = true;
        e.x += (e.vx || 0) * dt;
        e.y += (e.vy || 0) * dt;
      }
    }
    this.particles = this.particles.filter((e) => !e.dead);
    this.popups = this.popups.filter((e) => !e.dead);
    // Shockwave rings expand and fade; wrecks drift slowly down-field.
    for (const r of this.rings || []) {
      r.life -= dt;
      r.r += r.vr * dt;
      if (r.life <= 0) r.dead = true;
    }
    this.rings = (this.rings || []).filter((e) => !e.dead);
    for (const wr of this.wrecks || []) {
      wr.y += wr.drift * dt;
      wr.angle += dt * 0.15;
      if (wr.y > 700) wr.dead = true;
    }
    this.wrecks = (this.wrecks || []).filter((e) => !e.dead);
  }

  swayFormation(dt, strength) {
    for (const h of this.hostiles) {
      if (h.kind !== 'drone' || h.dead) continue;
      h.x = h.homeX + Math.sin(this.t * 0.9 + h.row * 0.4) * 38 * strength;
      h.y = h.homeY + Math.sin(this.t * 0.55 + h.col * 0.3) * 8;
    }
  }

  updatePlay(dt, input) {
    this.playSeconds += dt;
    const p = this.player;
    const spec = this.spec;

    // Steering: keys always work; the mouse steers when it has moved lately.
    // The picked hull's speed multiplier shapes both.
    const steer = input.steer();
    const speed = PLAYER.speed * (p.speedMul || 1);
    if (steer.x || steer.y) {
      p.x += steer.x * speed * dt;
      p.y += steer.y * speed * dt;
    } else if (input.mouse.inside) {
      const dx = input.mouse.x - p.x;
      const dy = input.mouse.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d > 6) {
        const step = Math.min(d, speed * 1.25 * dt);
        p.x += (dx / d) * step;
        p.y += (dy / d) * step;
      }
    }
    p.x = clamp(p.x, FIELD.left + 18, FIELD.right - 18);
    p.y = clamp(p.y, 300, FIELD.bottom - 14);
    p.thrust = (p.thrust + dt * 14) % 2;
    // Engine trail: a short ribbon of fading sparks behind the ship.
    if (Math.random() < 0.75) {
      const tp = makeParticle(p.x + (Math.random() - 0.5) * 8, p.y + 26, Math.random() < 0.5 ? '#ff9a2e' : '#2ee6ff', 30);
      tp.vx = (Math.random() - 0.5) * 20;
      tp.vy = 130 + Math.random() * 60;
      tp.life = 0.32; tp.maxLife = 0.32; tp.r = 2;
      this.particles.push(tp);
    }
    if (p.shieldTimer > 0) p.shieldTimer -= dt;
    if (p.rapidTimer > 0) p.rapidTimer -= dt;
    if (p.spreadTimer > 0) p.spreadTimer -= dt;

    // Auto-fire: the cabinet never stops shooting. The hull's own base
    // interval sets the beat (the RAPID chip still overdrives any hull),
    // and the MAUL's base volley always carries the angled side shots
    // the SPREAD chip lends the other hulls.
    p.fireTimer -= dt;
    const interval = p.rapidTimer > 0 ? PLAYER.rapidInterval : (p.fireInterval || PLAYER.fireInterval);
    if (p.muzzle > 0) p.muzzle -= dt;
    if (p.fireTimer <= 0) {
      p.fireTimer = interval;
      p.muzzle = 0.06; // muzzle-flash glow, drawn by render.js
      this.pbullets.push(makePlayerBullet(p.x, p.y - 22, 0));
      if (p.spreadTimer > 0 || p.baseSpread) {
        this.pbullets.push(makePlayerBullet(p.x - 10, p.y - 14, -150));
        this.pbullets.push(makePlayerBullet(p.x + 10, p.y - 14, 150));
      }
      this.sound.shoot();
    }

    if (input.take('Space')) this.fireBomb();

    // Timed spawns from this stage's queue.
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = 1.5;
      if (this.queue.divers > 0) {
        this.queue.divers--;
        this.hostiles.push(makeDiver(140 + Math.random() * 1000, 120, p.x));
      } else if (this.queue.weavers > 0) {
        this.queue.weavers--;
        this.hostiles.push(makeWeaver(160 + Math.random() * 960, 96));
      } else if (this.queue.rocks > 0) {
        this.queue.rocks--;
        this.hostiles.push(makeRock(120 + Math.random() * 1040, 90, 20 + Math.random() * 14));
      }
    }

    this.swayFormation(dt, 1);
    const speedMul = spec.enemySpeed;

    for (const h of this.hostiles) {
      if (h.dead) continue;
      if (h.kind === 'diver') {
        h.diveT += dt;
        h.vy = Math.min(430, 66 + h.diveT * 240); // accelerates as it dives
        h.x += h.vx * dt * speedMul;
        h.vx += clamp(p.x - h.x, -60, 60) * dt * 1.4;
        h.y += h.vy * dt * speedMul;
        if (h.y > 760) h.dead = true;
      } else if (h.kind === 'weaver') {
        h.y += h.vy * dt * speedMul;
        h.x = h.baseX + Math.sin(this.t * 2.6 + h.phase) * 96;
        if (h.y > 760) h.dead = true;
      } else if (h.kind === 'rock') {
        h.y += h.vy * dt * speedMul;
        h.angle += h.spin * dt;
        if (h.y > 770) h.dead = true;
      } else if (h.kind === 'carrier') {
        h.x += h.dir * 62 * dt;
        if (h.x < 330 || h.x > 950) h.dir *= -1;
        h.turretTimer -= dt;
        if (h.turretTimer <= 0) {
          h.turretTimer = CARRIER.turretEvery;
          for (const off of [-110, 110]) {
            for (let i = -2; i <= 2; i++) {
              const a = Math.PI / 2 + i * 0.22;
              this.ebullets.push(makeEnemyBullet(h.x + off, h.y + 30, Math.cos(a) * 190, Math.sin(a) * 190));
            }
          }
        }
        // Wing turret pods: real emitters on both carrier wings, raking
        // the side fields with their own fans between turret volleys.
        h.podTimer -= dt;
        if (h.podTimer <= 0) {
          h.podTimer = CARRIER.podEvery;
          const cw = CARRIER.renderWidth, ch = cw * 0.36;
          for (const side of [-1, 1]) {
            const px = h.x + side * cw * 0.44, py = h.y + ch * 0.32;
            for (let i = -2; i <= 2; i++) {
              this.ebullets.push(makeEnemyBullet(px, py, side * 64 + i * 36, 196));
            }
          }
        }
        h.spawnTimer -= dt;
        if (h.spawnTimer <= 0) {
          h.spawnTimer = CARRIER.spawnEvery;
          if (this.hostiles.filter((e) => !e.dead && e.kind === 'drone').length < 12) {
            this.hostiles.push(makeDrone(h.x - 60, h.y + 70, 0, 9));
            this.hostiles.push(makeDrone(h.x + 60, h.y + 70, 1, 9));
          }
        }
      } else if (h.kind === 'drone') {
        // Formation drones drift down the field very slowly, then reset up.
        h.homeY += 3.2 * dt * speedMul;
        if (h.homeY > 470) h.homeY = 140;
        if (spec.fireRate > 0 && Math.random() < spec.fireRate) {
          this.ebullets.push(makeEnemyBullet(h.x, h.y + 14, (p.x - h.x) * 0.25, 215));
        }
        // Carrier-spawned drones have no home column sway anchor row 9: let them dive.
        if (h.row === 9) { h.y += 60 * dt; h.x = h.homeX; if (h.y > 760) h.dead = true; }
      }
    }

    // Bullets.
    for (const b of this.pbullets) { b.x += b.vx * dt; b.y += b.vy * dt; if (b.y < 60 || b.x < 0 || b.x > 1280) b.dead = true; }
    for (const b of this.ebullets) { b.x += b.vx * dt; b.y += b.vy * dt; if (b.y > 700 || b.y < 40 || b.x < 0 || b.x > 1280) b.dead = true; }
    for (const d of this.drops) { d.y += d.vy * dt; d.phase += dt * 5; if (d.y > 690) d.dead = true; }

    this.collide();
    this.hostiles = this.hostiles.filter((h) => !h.dead);
    this.pbullets = this.pbullets.filter((b) => !b.dead);
    this.ebullets = this.ebullets.filter((b) => !b.dead);
    this.drops = this.drops.filter((d) => !d.dead);
    if (this.carrier && this.carrier.dead) this.carrier = null;

    // Boss core exposed: the first time the carrier's hull falls to
    // half, the core is bare — LT. NOVA calls it, once per carrier.
    if (this.carrier && !this.carrier.coreExposed && this.carrier.hp <= this.carrier.maxHp / 2) {
      this.carrier.coreExposed = true;
      this.say('CORE EXPOSED — HIT IT!');
    }

    // Stage clear: nothing left alive and nothing left to come.
    if (this.hostilesLeft() === 0 && this.mode === 'play') {
      this.stagesCleared++;
      this.addScore(SCORES.stageClear, 640, 340, `STAGE CLEAR +${SCORES.stageClear}`);
      this.sound.stageClear();
      this.mode = 'clear';
      this.clearTimer = 2.0;
    }
  }

  collide() {
    const p = this.player;
    const hit = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r;
    for (const b of this.pbullets) {
      if (b.dead) continue;
      for (const h of this.hostiles) {
        if (h.dead || !HOSTILE_KINDS.has(h.kind)) continue;
        const rr = h.kind === 'carrier' ? 150 : h.r;
        if (Math.hypot(b.x - h.x, b.y - h.y) < rr + b.r) {
          b.dead = true;
          h.hp--;
          if (h.kind === 'carrier') this.addScore(SCORES.carrierHit, b.x, b.y, null);
          if (h.hp <= 0) this.killHostile(h);
          break;
        }
      }
    }
    for (const b of this.ebullets) {
      if (!b.dead && hit(b, p)) { b.dead = true; this.hurtPlayer(); }
    }
    for (const h of this.hostiles) {
      if (h.dead || h.kind === 'carrier') continue;
      if (hit(h, p)) { this.killHostile(h); this.hurtPlayer(); }
    }
    for (const d of this.drops) {
      if (!d.dead && Math.hypot(d.x - p.x, d.y - p.y) < d.r + p.r + 6) {
        d.dead = true;
        this.applyDrop(d);
      }
    }
  }
}
