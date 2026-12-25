[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/diwenxigemali-jpg/wickwake/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/diwenxigemali-jpg/wickwake/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

# Wickwake — The Lamplighter's Road

An original open-world browser game for the make.fun **Best Open World Game** bounty (2026-12-24).
One small lantern. Seven sleeping waystones. A valley sinking into the Gloam before morning.

You are the lamplighter of **Hollowmere**, a 5200 × 3800-pixel hand-painted valley seen from above.
Dusk falls at 17:30. You have one night — about ten real minutes of game clock — to walk the old
road, row the Slowwake, wake all seven waystones and thin the Gloam before dawn breaks over the
valley. Everything runs offline: plain static files, ES modules, zero libraries, zero network
requests.

![Dusk on the old road](screenshots/01_dusk_on_the_old_road.jpg)

## How to play

No build step. Either:

- `node serve.ts` (Node 22.18+, no dependencies) then open `http://localhost:8080`, or
- serve `game/` with any static file server and open `index.html`, or
- open `game/index.html` in a browser that allows file:// ES modules.

| Key | Action |
| --- | --- |
| `W A S D` / arrows | walk, or row the skiff on water |
| `Shift` | hasten (burns a little more lamp oil) |
| `E` / `Enter` | interact: light road lanterns, wake waystones, talk, board or leave the skiff |
| `Space` | flare: scatter nearby Gloam (costs oil, has a short cooldown) |
| `M` / `Tab` | open the hand-drawn map of Hollowmere |
| `Esc` | pause / fold the map |
| `Enter` on menus | confirm |

### What is in the valley

- **Seven waystones** — The Crooked Ford, Windmill Rise, Mossgate Abbey, Crow's Perch,
  The Drowned Bell, Emberkiln, The Spire Beacon. Each unlit stone answers the compass at the
  bottom-right ("nearest dark stone · N paces"). Waking a stone costs oil, clears the Gloam
  around it and lights a beacon beam you can see across the valley.
- **Road lanterns and lantern-lilies** — spend oil to light roadside posts (they stay lit and
  push back the dark), refill oil at glowing golden flowers along the trails.
- **Eighteen glow-moths** — let them follow you. Every third one deepens the lantern
  (Lv 1 → Lv 5: wider glow, deeper oil reserve, stronger flare).
- **The Gloam** — shadow-wisps that gather as night deepens, drift toward your warmth and drain
  your lamp if they reach you. A flare scatters them; a woken waystone or the Marrow Lamp's yard
  holds them off.
- **Three lanternfolk** at the crossroads, the lake ferry and Crow's Perch, with hints for the road.
- **A living night** — a full cycle dusk → night → dawn (10 real minutes), drifting fireflies,
  falling leaves, mist at dawn, water ripples and boat wakes, a painted 2.5D world with
  hill-shading, film grain and a lamp-lit dark that recedes around every light.
- **A map that remembers** — hand-drawn chart of Hollowmere with fog of war over ground you have
  not walked, your breadcrumb trail, glyphs for landmarks, waystone plaques and a ledger.
- **Save and restart** — the game autosaves (localStorage) as you go; the title screen offers
  *Continue* when a save exists. Win the night and you may keep wandering the dawn, or walk the
  road again.

| Dawn on the Slowwake | Night below Crow's Perch |
| --- | --- |
| ![Rowing Hollowmere](screenshots/02_rowing_hollowmere.jpg) | ![Night below Crow's Perch](screenshots/03_night_below_crows_perch.jpg) |

![Map of Hollowmere](screenshots/04_map_of_hollowmere.jpg)

## Repository layout

```
game/                     the whole game: static, offline, no dependencies
  index.html              canvas + status line, loads src/main.js as an ES module
  src/config.js           view/world constants, player/boat/gloam/time tuning, fonts, palette
  src/rng.js              seeded PRNG used for every procedural detail
  src/worlddata.js        world layout data: region names, trails, waystone/landmark/NPC spots
  src/terrain.js          lake/river fields, region colours with blended edges, hill-shading, water
  src/lighting.js         time-of-day environment ramp, lamp-lit darkness pass, dawn finish
  src/props.js            trees, rocks, reeds, fences, road lanterns, houses (with colliders)
  src/landmarks.js        landmark set-pieces: abbey, windmill, bell, stones, spire, kiln, bridges
  src/world.js            world state factory, collision queries, lane/lantern radius rules
  src/player.js           walking, rowing, lantern oil, pickups, interaction prompts, waystones
  src/gloam.js            the Gloam wisps: spawn, hunt, scatter, drain
  src/particles.js        puffs, splashes, flare rings, embers, fireflies, drifting motes
  src/actors.js           sprites: lamplighter, skiff, waystone, moths, blooms, lanternfolk
  src/render.js           world render pipeline: layers, lights, glow pass, labels, mist, dust
  src/map.js              charted map: parchment, fog of war, glyphs, route, ledger
  src/hud.js              HUD, prompts, toasts, title/pause/victory screens, dialogue
  src/audio.js            WebAudio synthesised sound effects and night ambience
  src/save.js             localStorage save/load, settings
  src/shots.js            deterministic showcase scenes used for screenshots (?shot=cover|row|night|map)
  src/main.js             boot, state machine, input, camera, autosave, debug hooks
screenshots/              four 1280x720 JPEG screenshots (first by name is the cover)
vendor/makefun-game.ts    kit library that builds dossier.json (vendored from the starter)
main.ts                   entry: copies game/ and screenshots/ to the output dir and writes dossier.json
serve.ts                  tiny static server for local play (node serve.ts)
shots.json                how the four screenshots were captured
LICENSE                   MIT
```

## Building the hand-in dossier

```
MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` into `out/` and writes `out/dossier.json` with the kit's
caps (text 160 KiB, 3–4 screenshots ≤ 256 KiB each, ≤ 993 files / 48 MiB in `game/`).
On Windows PowerShell: `$env:MAKEFUN_OUTPUT_DIR="out"; node main.ts`.

## How it was tested

All runs are offline Chromium (Playwright driving the installed Chrome) against a loopback
static server, with every non-loopback request aborted:

- `node --check` on every module under `game/src/` — all pass.
- Title screen + four showcase scenes (`?shot=cover|row|night|map`): each scene renders, zero
  page errors, zero console errors, zero external requests.
- Interactive playtest with real keyboard input: title → Begin → walk → light a road lantern
  (oil 100 → 97) → wake The Crooked Ford → save / reload / Continue → map toggle → flare →
  board the skiff, row, step ashore → wake the remaining six stones → dawn sweep → victory
  screen. Zero page errors, zero external requests.
- `node serve.ts` verified on Node 22: `/` → 200 `text/html`, `/src/main.js` → 200
  `text/javascript`, path traversal → 404.

## Credits

Design, code, art direction and audio synthesis are original work written for this bounty.
`vendor/makefun-game.ts`, `serve.ts` and the dossier-refusal block of `main.ts` are from the
make.fun game kit starter (MIT). Everything under `game/` and `screenshots/` is original. MIT —
see [LICENSE](LICENSE).