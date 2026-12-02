// NOVA STRIKE '86 — hand-in program (Node 22, standard library only).
//
// The game itself is the static site in game/ (open game/index.html in a
// desktop browser, no network, no build step). This program's one job is to
// hand that site in the way the bounty asks: copy game/ and screenshots/
// into the output directory and write dossier.json there with the vendored
// buildDossier, so the grader and the judge read exactly what sits in this
// repository. Run it locally with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's own limits, restated so buildDossier refuses anything the
// scorer would refuse anyway (too many or too heavy screenshots, an
// overgrown game/ tree, an over-long path).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outDir, { recursive: true });
cpSync(join(repoDir, 'game'), join(outDir, 'game'), { recursive: true });
if (existsSync(join(repoDir, 'screenshots'))) {
  cpSync(join(repoDir, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(outDir, caps);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(`main.ts: handed in game/ + screenshots/ + dossier.json (${dossier.length} bytes) to ${outDir}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: dossier refused — ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
