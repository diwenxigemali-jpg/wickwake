// Everything that grows or lies on the ground: pines, birches, heather, reeds, boulders and
// driftwood. Props are scattered from the terrain's own biomes, bucketed for fast drawing
// and the solid ones registered as colliders.

import { WORLD_W, WORLD_H, SEA_LEVEL, BIOME, PALETTE } from './config.js';
import { SITES, ROAD_HALF_WIDTH } from './worlddata.js';
import { makeRng, hash2, clamp } from './noise.js';

const BUCKET = 256;

function bucketKey(x, y) {
  return Math.floor(x / BUCKET) * 4096 + Math.floor(y / BUCKET);
}

function insideSite(x, y, scale) {
  for (const site of SITES) {
    if (Math.hypot(x - site.x, y - site.y) < site.radius * scale) return true;
  }
  return false;
}

export function buildProps(terrain, seed) {
  const rng = makeRng(seed + 771);
  const props = [];
  const buckets = new Map();
  const solidBuckets = new Map();
  const step = 46;

  const add = (prop) => {
    props.push(prop);
    const key = bucketKey(prop.x, prop.y);
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(prop);
    if (prop.solid) {
      if (!solidBuckets.has(key)) solidBuckets.set(key, []);
      solidBuckets.get(key).push(prop);
    }
  };

  for (let gy = 30; gy < WORLD_H - 30; gy += step) {
    for (let gx = 30; gx < WORLD_W - 30; gx += step) {
      const x = gx + (rng() - 0.5) * step * 0.9;
      const y = gy + (rng() - 0.5) * step * 0.9;
      const roll = rng();
      const variant = Math.floor(rng() * 1000);
      const scale = 0.8 + rng() * 0.5;
      const h = terrain.heightAt(x, y);
      if (h < SEA_LEVEL - 0.02) continue;
      if (terrain.roadDistAt(x, y) < ROAD_HALF_WIDTH + 16) continue;
      if (terrain.isBridge(x, y) || terrain.isFord(x, y)) continue;
      if (insideSite(x, y, 0.92)) continue;
      const biome = terrain.biomeAt(x, y);
      const shore = h < SEA_LEVEL + 0.03;

      if (shore) {
        if (roll < 0.34) add({ kind: 'reed', x, y, scale, variant, sway: 1 });
        else if (roll < 0.4) add({ kind: 'driftwood', x, y, scale, variant, solid: true, r: 12 });
        continue;
      }
      if (biome === BIOME.FOREST) {
        if (roll < 0.74) add({ kind: 'pine', x, y, scale, variant, solid: true, r: 9 });
        else if (roll < 0.86) add({ kind: 'birch', x, y, scale, variant, solid: true, r: 9 });
        else if (roll < 0.93) add({ kind: 'rock', x, y, scale, variant, solid: true, r: 11 });
        else add({ kind: 'heather', x, y, scale, variant });
        continue;
      }
      if (biome === BIOME.MEADOW) {
        if (roll < 0.1) add({ kind: 'birch', x, y, scale, variant, solid: true, r: 9 });
        else if (roll < 0.3) add({ kind: 'heather', x, y, scale, variant });
        else if (roll < 0.35) add({ kind: 'rock', x, y, scale, variant, solid: true, r: 11 });
        continue;
      }
      if (biome === BIOME.MOOR) {
        if (roll < 0.42) add({ kind: 'heather', x, y, scale, variant });
        else if (roll < 0.52) add({ kind: 'rock', x, y, scale, variant, solid: true, r: 11 });
        else if (roll < 0.56) add({ kind: 'pine', x, y, scale, variant, solid: true, r: 9 });
        continue;
      }
      if (biome === BIOME.ROCK || biome === BIOME.SNOW) {
        if (roll < (biome === BIOME.ROCK ? 0.24 : 0.09)) {
          add({ kind: 'boulder', x, y, scale, variant, solid: true, r: 14 });
        }
      }
    }
  }

  const api = {
    list: props,
    near(x, y, range) {
      const found = [];
      const b0x = Math.floor((x - range) / BUCKET);
      const b1x = Math.floor((x + range) / BUCKET);
      const b0y = Math.floor((y - range) / BUCKET);
      const b1y = Math.floor((y + range) / BUCKET);
      for (let bx = b0x; bx <= b1x; bx++) {
        for (let by = b0y; by <= b1y; by++) {
          const cell = buckets.get(bx * 4096 + by);
          if (cell) for (const p of cell) found.push(p);
        }
      }
      return found;
    },
    // Push a circle out of every solid prop it touches; returns true when it had to move.
    resolve(pos, radius) {
      let moved = false;
      const b0x = Math.floor((pos.x - radius - 20) / BUCKET);
      const b1x = Math.floor((pos.x + radius + 20) / BUCKET);
      const b0y = Math.floor((pos.y - radius - 20) / BUCKET);
      const b1y = Math.floor((pos.y + radius + 20) / BUCKET);
      for (let bx = b0x; bx <= b1x; bx++) {
        for (let by = b0y; by <= b1y; by++) {
          const cell = solidBuckets.get(bx * 4096 + by);
          if (!cell) continue;
          for (const p of cell) {
            const dx = pos.x - p.x;
            const dy = pos.y - p.y;
            const min = radius + p.r * p.scale;
            const d = Math.hypot(dx, dy);
            if (d < min && d > 0.001) {
              pos.x = p.x + (dx / d) * min;
              pos.y = p.y + (dy / d) * min;
              moved = true;
            }
          }
        }
      }
      return moved;
    },
  };
  return api;
}

function shadow(ctx, x, y, rx, ry) {
  ctx.fillStyle = 'rgba(12,18,26,0.18)';
  ctx.beginPath(); ctx.ellipse(x, y, rx * 1.18, ry * 1.18, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(10,14,22,0.34)';
  ctx.beginPath(); ctx.ellipse(x - rx * 0.08, y, rx * 0.78, ry * 0.78, 0, 0, Math.PI * 2); ctx.fill();
}

function drawPine(ctx, p, sway) {
  const s = p.scale;
  shadow(ctx, p.x + 10 * s, p.y + 3 * s, 17 * s, 7 * s);
  ctx.fillStyle = '#4a3a2e';
  ctx.fillRect(p.x - 2.5 * s, p.y - 10 * s, 5 * s, 11 * s);
  const tiers = 3;
  for (let i = 0; i < tiers; i++) {
    const w = (22 - i * 5) * s;
    const top = p.y - (52 - i * 14) * s;
    const base = p.y - (10 + i * 14) * s;
    const lean = sway * (i + 1) * 2.2 * s;
    ctx.fillStyle = i === 0 ? PALETTE.forestDark : PALETTE.forest;
    ctx.beginPath();
    ctx.moveTo(p.x - w, base);
    ctx.lineTo(p.x + lean, top);
    ctx.lineTo(p.x + w, base);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(190,214,160,0.22)';
    ctx.beginPath();
    ctx.moveTo(p.x - w, base);
    ctx.lineTo(p.x + lean, top);
    ctx.lineTo(p.x - w * 0.2, base);
    ctx.closePath();
    ctx.fill();
  }
}

function drawBirch(ctx, p, sway) {
  const s = p.scale;
  shadow(ctx, p.x + 9 * s, p.y + 3 * s, 16 * s, 6 * s);
  ctx.fillStyle = '#e6e1d6';
  ctx.fillRect(p.x - 2 * s, p.y - 26 * s, 4 * s, 27 * s);
  ctx.fillStyle = 'rgba(60,50,45,0.5)';
  for (let i = 0; i < 3; i++) ctx.fillRect(p.x - 2 * s, p.y - (8 + i * 7) * s, 4 * s, 1.4 * s);
  const blobs = [
    [-9, -30, 11],
    [8, -34, 12],
    [0, -44, 13],
  ];
  for (const [bx, by, br] of blobs) {
    ctx.fillStyle = PALETTE.meadowDark;
    ctx.beginPath();
    ctx.arc(p.x + bx * s + sway * 2 * s, p.y + by * s, br * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(214,226,160,0.3)';
    ctx.beginPath();
    ctx.arc(p.x + (bx - 3) * s + sway * 2 * s, p.y + (by - 3) * s, br * 0.55 * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHeather(ctx, p) {
  const s = p.scale;
  const tone = (p.variant % 3) / 3;
  ctx.fillStyle = tone > 0.6 ? PALETTE.moorLight : tone > 0.3 ? PALETTE.moor : PALETTE.moorDark;
  for (let i = 0; i < 4; i++) {
    const ox = (hash2(p.variant, i, 31) - 0.5) * 20 * s;
    const oy = (hash2(p.variant, i, 57) - 0.5) * 10 * s;
    ctx.beginPath();
    ctx.ellipse(p.x + ox, p.y + oy, 6 * s, 3.4 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,236,250,0.28)';
  ctx.beginPath();
  ctx.ellipse(p.x - 2 * s, p.y - 2 * s, 4 * s, 1.8 * s, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawRock(ctx, p, big) {
  const s = p.scale * (big ? 1.25 : 1);
  shadow(ctx, p.x + 6 * s, p.y + 3 * s, 15 * s, 6 * s);
  ctx.fillStyle = PALETTE.rockDark;
  ctx.beginPath();
  ctx.moveTo(p.x - 13 * s, p.y + 2 * s);
  ctx.lineTo(p.x - 8 * s, p.y - 11 * s);
  ctx.lineTo(p.x + 3 * s, p.y - 14 * s);
  ctx.lineTo(p.x + 13 * s, p.y - 5 * s);
  ctx.lineTo(p.x + 11 * s, p.y + 3 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.rock;
  ctx.beginPath();
  ctx.moveTo(p.x - 13 * s, p.y + 2 * s);
  ctx.lineTo(p.x - 8 * s, p.y - 11 * s);
  ctx.lineTo(p.x + 3 * s, p.y - 14 * s);
  ctx.lineTo(p.x - 1 * s, p.y + 1 * s);
  ctx.closePath();
  ctx.fill();
}

function drawReed(ctx, p, sway) {
  const s = p.scale;
  ctx.strokeStyle = '#b8b07a';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 5; i++) {
    const ox = (hash2(p.variant, i, 91) - 0.5) * 14 * s;
    const len = (12 + hash2(p.variant, i, 13) * 10) * s;
    ctx.beginPath();
    ctx.moveTo(p.x + ox, p.y);
    ctx.quadraticCurveTo(p.x + ox + sway * 3, p.y - len * 0.6, p.x + ox + sway * 6, p.y - len);
    ctx.stroke();
  }
}

function drawDriftwood(ctx, p) {
  const s = p.scale;
  shadow(ctx, p.x + 4 * s, p.y + 2 * s, 16 * s, 5 * s);
  ctx.strokeStyle = '#d9d2c2';
  ctx.lineWidth = 5 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(p.x - 14 * s, p.y - 3 * s);
  ctx.lineTo(p.x + 13 * s, p.y + 1 * s);
  ctx.stroke();
  ctx.lineWidth = 2.4 * s;
  ctx.beginPath();
  ctx.moveTo(p.x + 4 * s, p.y - 1 * s);
  ctx.lineTo(p.x + 9 * s, p.y - 9 * s);
  ctx.stroke();
  ctx.lineCap = 'butt';
}

export function drawProp(ctx, p, sway) {
  switch (p.kind) {
    case 'pine':
      drawPine(ctx, p, sway);
      break;
    case 'birch':
      drawBirch(ctx, p, sway);
      break;
    case 'heather':
      drawHeather(ctx, p);
      break;
    case 'rock':
      drawRock(ctx, p, false);
      break;
    case 'boulder':
      drawRock(ctx, p, true);
      break;
    case 'reed':
      drawReed(ctx, p, sway);
      break;
    case 'driftwood':
      drawDriftwood(ctx, p);
      break;
    default:
      break;
  }
}

export function propSortY(p) {
  return p.y;
}

export function propIsTall(p) {
  return p.kind === 'pine' || p.kind === 'birch';
}

export function clampPropSway(v) {
  return clamp(v, -1.6, 1.6);
}
