// NOVA STRIKE '86 — chunky pixel sprites. Each ship is a string map painted
// once onto an offscreen canvas at cabinet scale, then blitted with
// image-smoothing off so the pixels stay crisp and bold at any size.

const MAPS = {
  // The player's Nova fighter: cyan wings, white spine, amber cockpit.
  player: {
    scale: 4,
    palette: { C: '#2ee6ff', c: '#1593b8', W: '#f4f7ff', A: '#ffb02e', D: '#0b2a4a' },
    rows: [
      '.......WW.......',
      '.......WW.......',
      '......WAAW......',
      '......WAAW......',
      '.....CCCCCC.....',
      '.....CWWWWC.....',
      '.C..CCCCCCCC..C.',
      '.CC.CCWWWWCC.CC.',
      '.CCC.CCCCCD.CCC.',
      '..CC.CC..CC.CC..',
      '..C..C....C..C..',
      '......D..D......',
    ],
  },
  // VX-2 DART: the slim white-cyan dart — same family as the Nova
  // fighter, narrower hull, built for speed.
  dart: {
    scale: 4,
    palette: { C: '#2ee6ff', W: '#f4f7ff', A: '#ffb02e', D: '#0b2a4a' },
    rows: [
      '.....WW.....',
      '.....WW.....',
      '....WAAW....',
      '....WCCW....',
      '.....CC.....',
      '....CCCC....',
      '...CCCCCC...',
      '.CCCCCCCCCC.',
      '.CCC.CC.CCC.',
      '..C..DD..C..',
      '.....DD.....',
    ],
  },
  // VX-3 MAUL: the heavy gunship (redrawn v13 — the old flat wedge
  // read as a brown blob). Blunt flat nose, a cream cockpit canopy
  // behind it, and two short wings whose tips carry dark cannon pods
  // with red muzzles raised — the widest hull of the three.
  maul: {
    scale: 4,
    palette: { O: '#ff9a2e', o: '#c05e0a', W: '#fff3d6', R: '#ff4757', D: '#571f04' },
    rows: [
      '......OOOOOO......',
      '.....OOOOOOOO.....',
      '.....OOOWWOOO.....',
      '....OOOWWWWOOO....',
      '....OOOOWWOOOO....',
      '..R.OOOOOOOOOO.R..',
      '.oooOOOOOOOOOOooo.',
      '.oooOOOOOOOOOOooo.',
      '..OOOOOOOOOOOOOO..',
      '...OOOOOOOOOOOO...',
      '....OODDOODDOO....',
      '......DD..DD......',
    ],
  },
  // Formation drone: magenta saucer bug with a single white eye.
  drone: {
    scale: 4,
    palette: { L: '#ff9df7', M: '#ff3df0', m: '#a1179e', W: '#ffffff', D: '#3d0a3a' },
    rows: [
      '.....LLLL.....',
      '...MLLLLLLM...',
      '..MLWWMLLLMM..',
      '.MLMMMMMMMmMM.',
      '.MmMMMMMmMMDM.',
      '..MMMMmMMmMM..',
      '...m.MM.MM....',
      '....m...m.....',
    ],
  },
  // Divebomber: orange dart that peels out of the formation and dives.
  diver: {
    scale: 4,
    palette: { L: '#ffc46b', o: '#c05e0a', O: '#ff9a2e', R: '#ff4757', W: '#fff3d6', D: '#571f04' },
    rows: [
      '......LL......',
      '......LL......',
      '.....OWWO.....',
      '.....OLLO.....',
      '.L..OLLLLO..O.',
      '.OO.OOOOoO.OO.',
      '.OoO.O..O.OoO.',
      '..o..D..D..o..',
      '......RR......',
    ],
  },
  // Weaver: green zig-zag skimmer.
  weaver: {
    scale: 4,
    palette: { L: '#a4ffc0', Y: '#ffe93d', G: '#59ff7a', g: '#1d9e42', W: '#eaffea', D: '#0a3818' },
    rows: [
      '..LL......LL..',
      '...LL....LL...',
      '....GLLLLG....',
      '..GLWWWWWLG...',
      '.GGGGGGYGGGGG.',
      '.GgGGGGGGGGgG.',
      '..GG.G..G.GG..',
      '....D....D....',
    ],
  },
  // LT. NOVA: the pilot's helmet portrait for the comms box.
  pilot: {
    scale: 4,
    palette: { H: '#2ee6ff', S: '#f2c094', K: '#141433', A: '#ffb02e' },
    rows: [
      '....HHH....',
      '..HHHHHHH..',
      '.HHHHHHHHH.',
      '.HHSSSSSHH.',
      '.HSSSSSSSH.',
      '.HSSKSSKSH.',
      '.HSSSSSSSH.',
      '..SSAAASS..',
      '..HHHHHHH..',
      '....HHH....',
    ],
  },
  // Bonus gem: amber diamond that drifts down from a wreck.
  gem: {
    scale: 4,
    palette: { Y: '#ffe93d', W: '#fffbe0', O: '#ff9a2e' },
    rows: [
      '....YYYY....',
      '..YYWWYYYY..',
      '.YWWYYYYYYO.',
      'YYYYYYYYYYO.',
      '.YYYYYYYO...',
      '..YYYYYO....',
      '...YYYO.....',
      '....Y.......',
    ],
  },
};

const cache = new Map();

export function spriteCanvas(name) {
  if (cache.has(name)) return cache.get(name);
  const def = MAPS[name];
  const w = Math.max(...def.rows.map((r) => r.length));
  const h = def.rows.length;
  const cv = document.createElement('canvas');
  cv.width = w * def.scale;
  cv.height = h * def.scale;
  const g = cv.getContext('2d');
  def.rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      const colour = def.palette[ch];
      if (!colour) return;
      g.fillStyle = colour;
      g.fillRect(x * def.scale, y * def.scale, def.scale, def.scale);
    });
  });
  cache.set(name, cv);
  return cv;
}

export function drawSprite(ctx, name, cx, cy, w, angle = 0) {
  const cv = spriteCanvas(name);
  const h = (w * cv.height) / cv.width;
  ctx.save();
  ctx.translate(cx, cy);
  if (angle) ctx.rotate(angle);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(cv, -w / 2, -h / 2, w, h);
  ctx.restore();
  return h;
}

export function spriteSize(name, w) {
  const cv = spriteCanvas(name);
  return { w, h: (w * cv.height) / cv.width };
}

// Asteroid rock: a tumbling grey boulder, drawn as a jagged polygon with
// crater shading — no sprite map, pure cabinet vector work.
export function drawRock(ctx, x, y, r, angle, seed) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  const points = 9;
  for (let i = 0; i < points; i++) {
    const a = (i / points) * Math.PI * 2;
    const wobble = 0.78 + 0.3 * Math.abs(Math.sin(seed * 7.3 + i * 2.1));
    const px = Math.cos(a) * r * wobble;
    const py = Math.sin(a) * r * wobble;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = '#7d7468';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#4a4238';
  ctx.stroke();
  ctx.fillStyle = '#5d554a';
  ctx.beginPath();
  ctx.arc(-r * 0.25, -r * 0.1, r * 0.22, 0, Math.PI * 2);
  ctx.arc(r * 0.3, r * 0.28, r * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// The SKY CARRIER boss: a wide gunmetal carrier deck with a magenta core,
// twin turret domes and running lights — drawn fresh each frame so the
// lights can chase and the core can pulse as it takes damage.
export function drawCarrier(ctx, x, y, w, hpFrac, t) {
  const h = w * 0.36;
  ctx.save();
  ctx.translate(x, y);
  // hull — bright gunmetal plates so the boss reads as the frame's star
  ctx.fillStyle = '#4d57a0';
  ctx.strokeStyle = '#12142e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-w / 2, -h * 0.18);
  ctx.lineTo(-w * 0.34, -h / 2);
  ctx.lineTo(w * 0.34, -h / 2);
  ctx.lineTo(w / 2, -h * 0.18);
  ctx.lineTo(w * 0.4, h / 2);
  ctx.lineTo(-w * 0.4, h / 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // bright hull plates + seams
  ctx.fillStyle = '#6773c4';
  ctx.fillRect(-w * 0.44, -h * 0.1, w * 0.2, h * 0.34);
  ctx.fillRect(w * 0.24, -h * 0.1, w * 0.2, h * 0.34);
  ctx.fillStyle = '#39406e';
  ctx.fillRect(-w * 0.2, h * 0.02, w * 0.4, h * 0.3);
  // deck stripes
  ctx.fillStyle = '#323a78';
  ctx.fillRect(-w * 0.36, -h * 0.34, w * 0.72, h * 0.16);
  // ---- hull surface detail: seams, rivets, vents, stencil marking ----
  // Clipped to the hull silhouette so every line lands on steel; drawn
  // over the base plates, under the lights, turrets and core.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-w / 2, -h * 0.18);
  ctx.lineTo(-w * 0.34, -h / 2);
  ctx.lineTo(w * 0.34, -h / 2);
  ctx.lineTo(w / 2, -h * 0.18);
  ctx.lineTo(w * 0.4, h / 2);
  ctx.lineTo(-w * 0.4, h / 2);
  ctx.closePath();
  ctx.clip();
  // plate tint variation — no two hull plates catch the light alike
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  ctx.fillRect(-w * 0.5, -h * 0.2, w * 0.16, h * 0.7);
  ctx.fillStyle = 'rgba(6,8,24,0.16)';
  ctx.fillRect(w * 0.17, -h * 0.05, w * 0.33, h * 0.55);
  ctx.fillRect(-w * 0.17, h * 0.32, w * 0.34, h * 0.18);
  // panel seams: a dark cut line with a lit edge just past it
  ctx.lineWidth = 2;
  for (const sx of [-0.34, -0.17, 0.17, 0.34]) {
    ctx.strokeStyle = 'rgba(14,16,40,0.6)';
    ctx.beginPath(); ctx.moveTo(w * sx, -h / 2); ctx.lineTo(w * sx, h / 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(190,200,250,0.2)';
    ctx.beginPath(); ctx.moveTo(w * sx + 2, -h / 2); ctx.lineTo(w * sx + 2, h / 2); ctx.stroke();
  }
  for (const sy of [-0.17, 0.02, 0.33]) {
    ctx.strokeStyle = 'rgba(14,16,40,0.6)';
    ctx.beginPath(); ctx.moveTo(-w / 2, h * sy); ctx.lineTo(w / 2, h * sy); ctx.stroke();
    ctx.strokeStyle = 'rgba(190,200,250,0.2)';
    ctx.beginPath(); ctx.moveTo(-w / 2, h * sy + 2); ctx.lineTo(w / 2, h * sy + 2); ctx.stroke();
  }
  // rivet rows beaded along the horizontal seams
  ctx.fillStyle = 'rgba(226,232,255,0.4)';
  for (const sy of [0.02, 0.33]) {
    for (let rx = -w * 0.44; rx <= w * 0.44; rx += w * 0.04) {
      ctx.fillRect(rx - 1, h * sy - 5, 2, 2);
    }
  }
  // vent grille low on the centre plate
  ctx.fillStyle = 'rgba(8,10,28,0.55)';
  for (let i = 0; i < 6; i++) ctx.fillRect(-w * 0.055 + i * w * 0.022, h * 0.1, w * 0.011, h * 0.15);
  // hull marking stencilled on the centre plate's starboard side
  ctx.font = '900 14px "Arial Black", "Segoe UI", Arial, sans-serif';
  try { ctx.letterSpacing = '1px'; } catch { /* older canvas */ }
  ctx.fillStyle = 'rgba(226,232,255,0.55)';
  ctx.fillText('SC-05', w * 0.095, h * 0.235);
  ctx.fillRect(w * 0.095, h * 0.27, w * 0.115, 3);
  ctx.restore();
  // running lights
  for (let i = 0; i < 9; i++) {
    const lx = -w * 0.4 + (i * w * 0.8) / 8;
    ctx.fillStyle = Math.floor(t * 6 + i) % 2 ? '#ffe93d' : '#8a6d1f';
    ctx.fillRect(lx - 3, h * 0.28, 6, 6);
  }
  // navigation lights: port red, starboard green, spine strobe — real
  // blink phases off the same clock that runs everything else. Lit most
  // of each cycle, with a dim fixture dot while dark.
  const navOn = (t % 1.2) < 0.85;
  const strobeP = t % 1.8;
  const strobeOn = strobeP < 0.06 || (strobeP > 0.14 && strobeP < 0.2);
  const navLight = (lx, ly, colour, on) => {
    if (on) {
      ctx.fillStyle = colour;
      ctx.globalAlpha = 0.25;
      ctx.beginPath(); ctx.arc(lx, ly, 10, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillRect(lx - 3, ly - 3, 6, 6);
    } else {
      ctx.fillStyle = colour;
      ctx.globalAlpha = 0.3;
      ctx.fillRect(lx - 2, ly - 2, 4, 4);
      ctx.globalAlpha = 1;
    }
  };
  navLight(-w * 0.465, -h * 0.13, '#ff4757', navOn);
  navLight(w * 0.465, -h * 0.13, '#59ff7a', navOn);
  navLight(0, -h * 0.46, '#ffffff', strobeOn);
  // turret domes with long visible barrels pointing down at the player
  for (const tx of [-w * 0.27, w * 0.27]) {
    ctx.fillStyle = '#7984d6';
    ctx.beginPath();
    ctx.arc(tx, -h * 0.08, w * 0.055, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#12142e';
    ctx.fillRect(tx - 4, -h * 0.08, 8, h * 0.46);
    ctx.fillStyle = '#ff4757';
    ctx.fillRect(tx - 5, h * 0.34, 10, 6); // hot muzzle tip
  }
  // wing turret pods: domes riding both wing tips, barrels raked down at
  // the side fields — world.js fires real fans from these same mounts.
  for (const px of [-w * 0.44, w * 0.44]) {
    ctx.fillStyle = '#7984d6';
    ctx.beginPath();
    ctx.arc(px, h * 0.06, w * 0.042, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#12142e';
    ctx.fillRect(px - 4, h * 0.06, 8, h * 0.26);
    ctx.fillStyle = '#ff4757';
    ctx.fillRect(px - 5, h * 0.30, 10, 6); // hot muzzle tip
    ctx.fillStyle = '#ffe93d';
    ctx.fillRect(px - 2, -h * 0.02, 4, 4); // pod beacon light
  }
  // pulsing core — glowing magenta heart, flashes faster as the hull fails
  const pulse = 0.6 + 0.4 * Math.sin(t * (4 + (1 - hpFrac) * 10));
  ctx.fillStyle = '#ff3df0';
  ctx.globalAlpha = 0.22 * pulse;
  ctx.beginPath();
  ctx.arc(0, 0, w * 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = pulse;
  ctx.beginPath();
  ctx.arc(0, 0, w * 0.092, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, w * 0.04, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
