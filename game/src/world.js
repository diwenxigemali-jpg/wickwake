// Assembles the living world from the authored data: terrain, props, waystones, moths,
// lantern-lilies, npcs, and every collision rule that keeps walkers on land and skiffs on water.

import { createTerrain } from './terrain.js';
import { buildProps, collidersNear } from './props.js';
import { WORLD_W, WORLD_H, WAYSTONES, LANDMARKS, NPCS, MOTH_SITES, BLOOM_SITES, LAKE, ISLE } from './worlddata.js';
import { TAU, makeRng, clamp, lerpAngle } from './rng.js';
import { PLAYER, BOAT, TIME } from './config.js';

export const BOAT_HOME = { x: 2400, y: 2945 };
export const START = { x: 936, y: 3040 };
export const BOY = 26; // visual foot offset of a walker's sprite base

export function createWorld(seed) {
  const terr = createTerrain(seed);
  const props = buildProps(terr, seed);
  const world = {
    seed, terr, props,
    waystones: WAYSTONES.map((w) => ({ ...w, lit: false, pulse: 0, angle: Math.atan2(w.y - 1900, w.x - 2900) })),
    landmarks: LANDMARKS,
    npcs: NPCS.map((n) => ({ ...n })),
    moths: MOTH_SITES.map(([x, y], i) => ({ x, y, got: false, ph: i * 1.7 })),
    blooms: BLOOM_SITES.map(([x, y], i) => ({ x, y, got: false, regrow: 0, ph: i * 2.3 })),
    litById: {},
    blocks: [],
    glm: null,
  };
  // solid cores of buildings and stones
  const B = (x, y, r) => world.blocks.push({ x, y, r });
  for (const lm of LANDMARKS) {
    if (lm.kind === 'marrow') B(lm.x, lm.y - 28, 50);
    else if (lm.kind === 'windmill') B(lm.x, lm.y - 16, 26);
    else if (lm.kind === 'abbey') B(lm.x, lm.y - 26, 68);
    else if (lm.kind === 'spire') B(lm.x, lm.y - 26, 30);
    else if (lm.kind === 'stones') {
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU + 0.28;
        B(lm.x + Math.cos(a) * 82, lm.y + Math.sin(a) * 40 + 2, 8);
      }
    } else if (lm.kind === 'kiln') B(lm.x, lm.y - 22, 38);
    else if (lm.kind === 'elder') B(lm.x, lm.y - 14, 24);
    else if (lm.kind === 'ferry') B(lm.x - 12, lm.y - 20, 34);
    else if (lm.kind === 'isle') B(lm.x, lm.y - 20, 14);
    else if (lm.kind === 'cairn') B(lm.x, lm.y - 12, 16);
  }
  return world;
}

/** Reset every mutable thing on the world for a new journey (or before loading a save). */
export function resetWorld(world) {
  for (const w of world.waystones) { w.lit = false; w.pulse = 0; }
  world.litById = {};
  for (const m of world.moths) m.got = false;
  for (const b of world.blooms) { b.got = false; b.regrow = 0; }
  for (const p of world.props.props) if (p.kind === 'post') p.lit = false;
  // A few posts near the Marrow Lamp are already burning for the lamplighter.
  for (const p of world.props.props) {
    if (p.kind === 'post' && Math.hypot(p.x - 900, p.y - 3000) < 760) p.lit = true;
  }
}

export function setWaystoneLit(world, index, lit) {
  const w = world.waystones[index];
  if (!w) return;
  w.lit = lit;
  w.pulse = lit ? 1 : 0;
  world.litById[w.id] = lit;
}

export function litCount(world) {
  let n = 0;
  for (const w of world.waystones) if (w.lit) n++;
  return n;
}

/** The unlit waystone nearest to (x, y). */
export function nearestUnlit(world, x, y) {
  let best = null, bd = 1e9;
  for (const w of world.waystones) {
    if (w.lit) continue;
    const d = Math.hypot(w.x - x, w.y - y);
    if (d < bd) { bd = d; best = w; }
  }
  return best ? { w: best, d: bd } : null;
}

export function blockHit(world, x, y, r) {
  for (const b of world.blocks) {
    const d = Math.hypot(x - b.x, y - b.y);
    if (d < b.r + r) return b;
  }
  return null;
}

export function propHit(world, x, y, r) {
  const list = collidersNear(world.props, x, y);
  for (const c of list) {
    if (c.ref && c.ref.kind === 'post') continue;
    const d = Math.hypot(x - c.x, y - c.y);
    if (d < c.r + r) return c;
  }
  return null;
}

/** Room for a walker's feet at (x, y)? */
export function walkable(world, x, y, r = PLAYER.radius) {
  if (x < 24 || y < 24 || x > WORLD_W - 24 || y > WORLD_H - 24) return false;
  const terr = world.terr;
  if (terr.isWater(x, y)) return false;
  if (terr.isWater(x + r * 0.8, y) || terr.isWater(x - r * 0.8, y) || terr.isWater(x, y + r * 0.8) || terr.isWater(x, y - r * 0.8)) return false;
  if (blockHit(world, x, y, r)) return false;
  if (propHit(world, x, y, r)) return false;
  return true;
}

export function boatable(world, x, y, r = BOAT.radius * 0.7) {
  if (x < 40 || y < 40 || x > WORLD_W - 40 || y > WORLD_H - 40) return false;
  const terr = world.terr;
  if (!terr.isWater(x, y)) return false;
  if (!terr.isWater(x + r, y) || !terr.isWater(x - r, y) || !terr.isWater(x, y + r) || !terr.isWater(x, y - r)) return false;
  return true;
}

/** Nearest walkable spot around (x, y) within maxR (used when stepping off the skiff). */
export function nearestLand(world, x, y, maxR = 90) {
  for (let r = 10; r <= maxR; r += 6) {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      if (walkable(world, px, py)) return { x: px, y: py };
    }
  }
  return null;
}

export function newPlayer() {
  return {
    x: START.x, y: START.y, vx: 0, vy: 0, facing: 'up', walkPhase: 0, moving: false, hasten: false,
    onBoat: false, oil: PLAYER.oilMax, warmth: PLAYER.warmthMax, lanternLevel: 1,
    flareCd: 0, hurtCd: 0, flareAnim: 0, stepAcc: 0, speedNow: 0,
  };
}

export function newBoat() {
  return { x: BOAT_HOME.x, y: BOAT_HOME.y, vx: 0, vy: 0, angle: -0.25, rowPhase: 0 };
}

export function lanternRadius(player) {
  return (player.onBoat ? BOAT.lanternR : PLAYER.lanternR) + (player.lanternLevel - 1) * PLAYER.lanternRPerLevel;
}

export function oilMax(player) {
  return PLAYER.oilMax + (player.lanternLevel - 1) * PLAYER.oilMaxPerLevel;
}

export function flareRadius(player) {
  return PLAYER.flareRadius + (player.lanternLevel - 1) * 24;
}

/** Create a fresh run state (optionally overlaying a loaded save in save.js). */
export function createGame(world, opts = {}) {
  resetWorld(world);
  const g = {
    world, seed: world.seed,
    clock: TIME.startClock, day: 1,
    player: newPlayer(), boat: newBoat(),
    gloam: [], parts: [], toasts: [], dust: [], ripples: [],
    dialogue: null, prompt: null, npcMet: {},
    trail: [], visited: new Uint8Array(Math.ceil(WORLD_W / 80) * Math.ceil(WORLD_H / 80)),
    stats: { steps: 0, wisps: 0, playTime: 0, moths: 0, oilCollected: 0 },
    cam: { x: START.x, y: START.y - 40 },
    time: 0, introT: 0, victoryT: 0, victory: false, dawnAnim: 0,
    screen: 'title', menuIndex: 0, hintT: 0, areaName: '', areaT: 0,
    saveFlash: 0, hurtFlash: 0, flareFlash: 0, autoSaveT: 0,
    muted: false, promptText: '', mapOpen: false, mapT: 0, hasSave: false,
    lastRegion: null, victoryScreenT: 0, shotMode: null, shotCam: null,
  };
  if (opts.clock !== undefined) g.clock = opts.clock;
  return g;
}

export { LAKE, ISLE, makeRng, clamp, lerpAngle };