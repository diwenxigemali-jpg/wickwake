// The world as the game uses it: terrain, props, landmark colliders, the feathers to find,
// the fog of war on the chart, and the rules of what a walker or a sled may cross.

import { WORLD_W, WORLD_H, BIOME, SEA_LEVEL, SLED, PLAYER } from './config.js';
import { SITES, FORDS, BRIDGES } from './worlddata.js';
import { buildTerrain } from './terrain.js';
import { buildProps } from './props.js';
import { buildLandmarks } from './landmarks.js';
import { makeRng, clamp } from './noise.js';

export const FOG_CELL = 40;
const FEATHER_COUNT = 24;

export function createWorld(seed) {
  const terrain = buildTerrain(seed);
  const props = buildProps(terrain, seed);
  const { colliders } = buildLandmarks();
  const rng = makeRng(seed + 4242);

  const world = {
    seed,
    terrain,
    props,
    colliders,
    feathers: [],
    fog: null,
    trail: [],
  };

  const fogCols = Math.ceil(WORLD_W / FOG_CELL);
  const fogRows = Math.ceil(WORLD_H / FOG_CELL);
  world.fogCols = fogCols;
  world.fogRows = fogRows;
  world.fog = new Uint8Array(fogCols * fogRows);

  world.reset = () => {
    world.fog.fill(0);
    world.trail.length = 0;
    world.feathers = scatterFeathers(terrain, rng);
  };

  world.reveal = (x, y, radius) => {
    const c0 = Math.max(0, Math.floor((x - radius) / FOG_CELL));
    const c1 = Math.min(fogCols - 1, Math.floor((x + radius) / FOG_CELL));
    const r0 = Math.max(0, Math.floor((y - radius) / FOG_CELL));
    const r1 = Math.min(fogRows - 1, Math.floor((y + radius) / FOG_CELL));
    for (let j = r0; j <= r1; j++) {
      for (let i = c0; i <= c1; i++) {
        const cx = (i + 0.5) * FOG_CELL;
        const cy = (j + 0.5) * FOG_CELL;
        if (Math.hypot(cx - x, cy - y) <= radius) world.fog[j * fogCols + i] = 1;
      }
    }
  };

  world.isRevealed = (x, y) => {
    const i = clamp(Math.floor(x / FOG_CELL), 0, fogCols - 1);
    const j = clamp(Math.floor(y / FOG_CELL), 0, fogRows - 1);
    return world.fog[j * fogCols + i] === 1;
  };

  world.revealedShare = () => {
    let seen = 0;
    for (let k = 0; k < world.fog.length; k++) seen += world.fog[k];
    return seen / world.fog.length;
  };

  world.markTrail = (x, y) => {
    const last = world.trail[world.trail.length - 1];
    if (last && Math.hypot(last.x - x, last.y - y) < 26) return;
    world.trail.push({ x, y });
    if (world.trail.length > 900) world.trail.shift();
  };

  world.inBounds = (x, y, margin = 14) => x > margin && y > margin && x < WORLD_W - margin && y < WORLD_H - margin;

  // Water stops everyone; a ford lets boots through but not the sled; a sled cannot leave
  // the road inside a wood.
  world.canStand = (x, y, onSled) => {
    if (!world.inBounds(x, y)) return false;
    if (terrain.isWater(x, y)) return terrain.isFord(x, y) && !onSled;
    if (onSled && terrain.biomeAt(x, y) === BIOME.FOREST && terrain.roadDistAt(x, y) > 30) return false;
    if (onSled && terrain.heightAt(x, y) > 0.8) return false;
    return true;
  };

  world.resolveSolid = (pos, radius) => {
    let moved = props.resolve(pos, radius);
    for (const c of colliders) {
      const dx = pos.x - c.x;
      const dy = pos.y - c.y;
      const min = radius + c.r;
      const d = Math.hypot(dx, dy);
      if (d < min && d > 0.001) {
        pos.x = c.x + (dx / d) * min;
        pos.y = c.y + (dy / d) * min;
        moved = true;
      }
    }
    return moved;
  };

  world.surfaceAt = (x, y) => {
    if (terrain.isBridge(x, y)) return 'bridge';
    if (terrain.isFord(x, y)) return 'ford';
    if (terrain.roadDistAt(x, y) < 20) return 'road';
    const h = terrain.heightAt(x, y);
    if (h < SEA_LEVEL) return 'water';
    const biome = terrain.biomeAt(x, y);
    if (biome === BIOME.FOREST) return 'forest';
    if (biome === BIOME.MOOR) return 'moor';
    if (biome === BIOME.BEACH) return 'sand';
    if (biome === BIOME.ROCK) return 'rock';
    if (biome === BIOME.SNOW) return 'snow';
    return 'meadow';
  };

  const FOOT = { road: 1.12, bridge: 1.12, ford: 0.55, meadow: 1, moor: 0.94, forest: 0.86, sand: 0.88, rock: 0.8, snow: 0.72, water: 0.5 };
  const SLED_SPEED = { road: PLAYER.sledRoadBonus, bridge: PLAYER.sledRoadBonus, meadow: 1, moor: 0.88, sand: 0.8, rock: 0.5, snow: 0.35, forest: 0, ford: 0, water: 0 };

  world.speedFactor = (x, y, onSled) => {
    const surface = world.surfaceAt(x, y);
    return (onSled ? SLED_SPEED : FOOT)[surface] ?? 1;
  };

  world.nearestSite = (x, y, filter) => {
    let best = null;
    let bestD = Infinity;
    for (const site of SITES) {
      if (filter && !filter(site)) continue;
      const d = Math.hypot(site.x - x, site.y - y);
      if (d < bestD) {
        bestD = d;
        best = site;
      }
    }
    return best ? { site: best, distance: bestD } : null;
  };

  world.nearestFord = (x, y) => nearestOf(FORDS, x, y);
  world.nearestBridge = (x, y) => nearestOf(BRIDGES, x, y);

  world.reset();
  return world;
}

function nearestOf(list, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const item of list) {
    const d = Math.hypot(item.x - x, item.y - y);
    if (d < bestD) {
      bestD = d;
      best = item;
    }
  }
  return best ? { item: best, distance: bestD } : null;
}

function scatterFeathers(terrain, rng) {
  const feathers = [];
  let guard = 0;
  while (feathers.length < FEATHER_COUNT && guard < 6000) {
    guard++;
    const x = 120 + rng() * (WORLD_W - 240);
    const y = 120 + rng() * (WORLD_H - 240);
    if (terrain.isWater(x, y) || terrain.isFord(x, y) || terrain.isBridge(x, y)) continue;
    if (terrain.heightAt(x, y) > 0.82) continue;
    if (SITES.some((s) => Math.hypot(s.x - x, s.y - y) < s.radius + 60)) continue;
    if (feathers.some((f) => Math.hypot(f.x - x, f.y - y) < 300)) continue;
    feathers.push({ id: feathers.length, x, y, taken: false, bob: rng() * 6 });
  }
  return feathers;
}

export function sledBlockedReason(world, x, y) {
  if (world.terrain.isWater(x, y)) return world.terrain.isFord(x, y) ? 'The sled cannot wade the ford' : 'Water';
  if (world.terrain.biomeAt(x, y) === BIOME.FOREST && world.terrain.roadDistAt(x, y) > 30) return 'Too dense for the sled';
  if (world.terrain.heightAt(x, y) > 0.8) return 'The snow is too deep for the sled';
  return SLED.forestBlock ? null : null;
}
