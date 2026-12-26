[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/diwenxigemali-jpg/wickwake/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/diwenxigemali-jpg/wickwake/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

# Windward Post — The Vess Islands

An offline 2D top-down open-world postal adventure built for the [make.fun Best Open World Game competition](https://make.fun/c/best-open-world-game-20261224-0000) (`best-open-world-game-20261224-0000`).

## Gameplay

You are the postie of the **Vess Islands**, a seamless 4800 × 3600 coastal archipelago spanning meadows, heather moors, dense woods, sandy beaches, rocky ridges, snowy peaks, bridges, tidal fords, and stone campfires.

- **Five Letters Before Nightfall**: Carry five letters across the islands to five distinct landmark recipients before the storm lands at the end of a 14-minute full day cycle (dawn, day, dusk, and night with shifting wind, rain, and fog).
- **Wind-Sled Traversal**: Ride your sail-driven wind-sled along roads and open country—catch tailwinds for a speed boost, coast smoothly on momentum, and step off on foot to wade fords, slip through off-road woods, or climb deep snow.
- **Sail & Stamina Progression**: Collect 24 feathers scattered across the archipelago; every 4 feathers widen your sail (up to Level 6) and increase your maximum breath.
- **Mist Wolves & Lantern Flare**: After dark or in fog, glowing amber wolf eyes pierce the mist. Press `F` or `Space` to flare your lantern (1.2s cooldown)—knocking wolves back in a white flash and mist burst with crisp hit-stop, shockwave ring, and warm light bloom. Wolf contact triggers hit-stop, red vignette, knockback, and drops a feather if carried.
- **Painterly Atmosphere**: Procedural biome textures (sand stipple, grass strokes, rock strata, snow sparkle), plank nails, roof shingles, stone masonry, shimmering water glints, soft contact shadows, cached film grain, drifting fireflies/pollen motes, delivery stamp-ring bursts, and fading snow/sand tracks.
- **Charting & Autosave**: Uncover the parchment island chart, follow your trail, read signposts, and resume from `localStorage` autosaves.

## Controls

| Key | Action |
| --- | --- |
| `W A S D` / Arrow Keys | Walk on foot, or steer the wind-sled |
| `Shift` | Sprint on foot (spends breath) |
| `E` / `Enter` | Talk to islanders, deliver letters, read signposts, mount or park the sled |
| `F` / `Space` | Lantern flare — shoo mist wolves with hit-stop & shockwave |
| `Q` | Call the parked wind-sled back to your side |
| `M` / `Tab` | Open or close the parchment island chart |
| `Esc` / `P` | Pause (`R` to restart the round) |
| `Enter` / `Space` (Title) | Start a new round, or continue a saved round (`N` starts fresh) |
| `C` / `R` (End Screen) | `C` continues in free-roam after victory; `R` starts a new round |

## Running Offline

No build step, bundler, or internet connection is required. Every file inside `game/` is plain static HTML and ES modules with zero network requests and zero external dependencies.

### Play Locally (Node.js 22.18+)

```bash
node serve.ts
```

Then open `http://localhost:8080` in a desktop browser (use `node serve.ts --port 3000` to pick another port). Any local static file server pointed at `game/` also runs the game completely offline.

### Build the Competition Dossier Locally

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` into `out/` and writes `out/dossier.json` using the vendored kit library (`vendor/makefun-game.ts`).

## Repository Structure

```text
.
├── README.md                  # Project overview, controls, and offline run guide
├── LICENSE                    # MIT License (SPDX-License-Identifier: MIT)
├── main.ts                    # Competition hand-in script (builds dossier.json)
├── serve.ts                   # Zero-dependency local static server for game/
├── vendor/
│   └── makefun-game.ts        # Vendored make.fun dossier builder library
├── screenshots/               # Showcase captures for submission
└── game/
    ├── index.html             # Static entry point (1280×720 responsive canvas)
    └── src/
        ├── main.js            # Boot, input handling, state machine, frame loop
        ├── config.js          # Palette, fonts, physics, weather, and balance constants
        ├── noise.js           # Seeded PRNG, value/fBm noise, math helpers
        ├── worlddata.js       # Island sites, deliveries, islanders, roads, bridges, fords
        ├── terrain.js         # Procedural elevation, biomes, roads, gradients
        ├── props.js           # Trees, boulders, reeds, heather, and spatial collisions
        ├── landmarks.js       # Hand-drawn island structures and landmark colliders
        ├── world.js           # Unified world state, fog of war, trail, terrain rules
        ├── player.js          # On-foot movement, stamina, wind-sled physics, mount/recall
        ├── actors.js          # Postie, wind-sled, islanders, wolves, feather rendering
        ├── npcs.js            # Interaction targeting, signposts, and dialogue state
        ├── quests.js          # Letter deliveries, storm timer, win/loss, wolf respawn
        ├── creatures.js       # Mist wolf spawning, night/fog hunting, campfire safety
        ├── lighting.js        # Day-night tinting, weather transitions, rain/fog/wind
        ├── particles.js       # Dust, snow, spray, campfire sparks, pickup sparkles
        ├── render.js          # Chunked terrain cache, camera, layered world renderer
        ├── hud.js             # HUD plates, compass, clock, toasts, dialogue, menus
        ├── map.js             # Parchment chart overlay with fog, trail, and markers
        ├── audio.js           # Procedural Web Audio footsteps, wind ambience, chimes
        ├── save.js            # LocalStorage autosave and restore
        └── shots.js           # Deterministic showcase camera presets (?shot=...)
```
