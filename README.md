# NOVA STRIKE '86

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/AkmalJ/nova-strike/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/AkmalJ/nova-strike/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

A one-coin vertical arcade cabinet shooter that runs from its own static files in a desktop browser — no network, no build step. You steer the last Nova fighter; the guns fire on their own. On the title screen you pick your fighter — VX-1 NOVA the balanced all-rounder, VX-2 DART the fastest hull with a rapid tight stream and a single bomb, or VX-3 MAUL, slow and heavy with a permanent triple volley and three bombs — and the pick is real, not cabinet art: hull sprite, movement speed, base volley and starting bombs all change in play. Swaying drone formations, divebombers that peel off and dive, zig-zag weavers, tumbling asteroid rocks, and every fifth stage the SKY CARRIER, a carrier boss with fan-spread turrets and wing pods that rake the side fields with their own fans. Grab falling chips — RAPID fire, SPREAD shot, AEGIS shield, +BOMB, +SHIP — chase the hi-score table, and when the cabinet asks CONTINUE? 9… you know what to do.

Quick kills build a CHAIN (cap x8) that multiplies every score, and every explosion throws a shockwave ring and leaves a wreck on the field. LT. NOVA rides along in the cabinet's bottom strip, her comms line inline with the readouts — during play it stays out of the way and only fades in when she has something to say: encouragement when the chain runs hot, a HULL CRITICAL warning when your last ship is one hit from the wreck field herself. Lose that last ship and the cabinet flips to DANGER: red edges, no mercy. The game-over screen keeps the whole story: a MISSION LOG of the run, the CABINET book, the battlefield you left behind, and a three-zone footer closing the screen — her last transmission at the left, the continue prompt blinking in the centre under the CONTINUE? countdown, the credit at the right.

**Play it:** open `game/index.html` in Chrome, or serve the folder:

```sh
node serve.ts   # then open http://localhost:8080
```

**Controls:** ARROWS / WASD or mouse to steer · SPACE Nova Bomb · P pause · M mute · ENTER start · ←/→ on the title screen choose your fighter.

**Hand it in** (Node 22):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored `buildDossier` from `vendor/makefun-game.ts`.

Layout: `game/src/` splits the game one job per file — `config.js` tuning, `audio.js` WebAudio synth, `input.js` keys/mouse, `sprites.js` chunky pixel art, `entities.js` factories, `world.js` rules and combat, `render.js` HUD and screens, `shots.js` staged screenshot scenes, `main.js` the frame loop.

---

<sub>Entered on [make.fun](https://make.fun/?ref=51szqt4x&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
