// The islands themselves: a seeded height field, the river and fords carved into it, the
// roads measured into a distance grid, and the painter that turns all of that into the
// pre-rendered ground chunks the renderer blits.

import { WORLD_W, WORLD_H, SEA_LEVEL, CHUNK, BIOME, PALETTE } from './config.js';
import { SITES, ROADS, RIVER, RIVER_HALF_WIDTH, FORDS, BRIDGES, ROAD_HALF_WIDTH } from './worlddata.js';
import { fbm, valueNoise, hash2, clamp, lerp, smoothstep, distToPolyline } from './noise.js';

export const CELL = 8;

function rawHeight(x, y, seed) {
  const nx = x / WORLD_W;
  const ny = y / WORLD_H;
  const edge = Math.min(nx, 1 - nx, ny, 1 - ny);
  const mask = smoothstep(0.035, 0.2, edge);
  const n = fbm(x * 0.0012, y * 0.0012, seed, 5);
  let h = 0.16 + mask * (0.12 + n * 0.42);
  h += 0.44 * Math.exp(-(((x - 3750) / 1000) ** 2 + ((y - 850) / 620) ** 2)) * (0.7 + 0.3 * valueNoise(x * 0.005, y * 0.005, seed + 11));
  h += 0.16 * Math.exp(-(((x - 1750) / 800) ** 2 + ((y - 1050) / 520) ** 2));
  h += 0.1 * Math.exp(-(((x - 3300) / 800) ** 2 + ((y - 2650) / 600) ** 2));
  h -= 0.3 * Math.exp(-(((x - 1350) / 210) ** 2 + ((y - 1750) / 150) ** 2));
  return h;
}

function carveRiver(x, y, h) {
  const d = distToPolyline(x, y, RIVER);
  if (d > RIVER_HALF_WIDTH * 1.9) return h;
  const bank = smoothstep(RIVER_HALF_WIDTH * 1.9, RIVER_HALF_WIDTH * 0.9, d);
  return lerp(h, SEA_LEVEL - 0.06, bank);
}

function flattenSites(x, y, h) {
  for (const site of SITES) {
    const d = Math.hypot(x - site.x, y - site.y);
    if (d > site.radius * 1.5) continue;
    const w = smoothstep(site.radius * 1.5, site.radius * 0.8, d);
    h = lerp(h, site.elev, w);
  }
  return h;
}

// Each landmark also fixes how wet its ground is, so a saltworks stays bare sand and a
// stone ring stands on open heather instead of in the middle of a wood.
function siteMoisture(x, y, m) {
  for (const site of SITES) {
    if (site.moist === undefined) continue;
    const d = Math.hypot(x - site.x, y - site.y);
    if (d > site.radius * 1.6) continue;
    m = lerp(m, site.moist, smoothstep(site.radius * 1.6, site.radius * 0.8, d));
  }
  return m;
}

export function biomeOf(h, m) {
  if (h < SEA_LEVEL) return BIOME.SEA;
  if (h < SEA_LEVEL + 0.032) return BIOME.BEACH;
  if (h > 0.8) return BIOME.SNOW;
  if (h > 0.655) return BIOME.ROCK;
  if (m > 0.55 && h < 0.62) return BIOME.FOREST;
  if (h > 0.505) return BIOME.MOOR;
  return BIOME.MEADOW;
}

export function buildTerrain(seed) {
  const cols = Math.floor(WORLD_W / CELL) + 1;
  const rows = Math.floor(WORLD_H / CELL) + 1;
  const height = new Float32Array(cols * rows);
  const moisture = new Float32Array(cols * rows);
  const roadDist = new Float32Array(cols * rows).fill(9999);
  const ford = new Uint8Array(cols * rows);
  const bridge = new Uint8Array(cols * rows);

  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const x = i * CELL;
      const y = j * CELL;
      let h = rawHeight(x, y, seed);
      h = flattenSites(x, y, h);
      h = carveRiver(x, y, h);
      for (const f of FORDS) {
        const d = Math.hypot(x - f.x, y - f.y);
        if (d < f.radius * 1.5) {
          const w = smoothstep(f.radius * 1.5, f.radius * 0.7, d);
          h = lerp(h, SEA_LEVEL - 0.012, w);
          if (d < f.radius) ford[j * cols + i] = 1;
        }
      }
      for (const b of BRIDGES) {
        if (Math.abs(x - b.x) <= b.halfW && Math.abs(y - b.y) <= b.halfH) bridge[j * cols + i] = 1;
      }
      height[j * cols + i] = clamp(h, 0, 1);
      moisture[j * cols + i] = siteMoisture(x, y, fbm(x * 0.0016, y * 0.0016, seed + 31, 4));
    }
  }

  // Roads: a distance grid, plus a guarantee that a road never dips into open water.
  for (const road of ROADS) {
    const pts = road.points;
    for (let s = 0; s < pts.length - 1; s++) {
      const [ax, ay] = pts[s];
      const [bx, by] = pts[s + 1];
      const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - 90) / CELL));
      const i1 = Math.min(cols - 1, Math.ceil((Math.max(ax, bx) + 90) / CELL));
      const j0 = Math.max(0, Math.floor((Math.min(ay, by) - 90) / CELL));
      const j1 = Math.min(rows - 1, Math.ceil((Math.max(ay, by) + 90) / CELL));
      for (let j = j0; j <= j1; j++) {
        for (let i = i0; i <= i1; i++) {
          const d = distToPolyline(i * CELL, j * CELL, [pts[s], pts[s + 1]]);
          const k = j * cols + i;
          if (d < roadDist[k]) roadDist[k] = d;
        }
      }
    }
  }
  for (let k = 0; k < height.length; k++) {
    if (roadDist[k] < ROAD_HALF_WIDTH + 8 && height[k] > SEA_LEVEL - 0.02 && height[k] < SEA_LEVEL + 0.025 && !ford[k]) {
      height[k] = SEA_LEVEL + 0.025;
    }
  }

  const terrain = {
    seed,
    cols,
    rows,
    cell: CELL,
    height,
    moisture,
    roadDist,
    ford,
    bridge,
  };

  terrain.sample = (grid, x, y) => {
    const fx = clamp(x / CELL, 0, cols - 1.001);
    const fy = clamp(y / CELL, 0, rows - 1.001);
    const i = Math.floor(fx);
    const j = Math.floor(fy);
    const tx = fx - i;
    const ty = fy - j;
    const k = j * cols + i;
    const a = grid[k];
    const b = grid[k + 1];
    const c = grid[k + cols];
    const d = grid[k + cols + 1];
    return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
  };
  terrain.heightAt = (x, y) => terrain.sample(height, x, y);
  terrain.moistureAt = (x, y) => terrain.sample(moisture, x, y);
  terrain.roadDistAt = (x, y) => terrain.sample(roadDist, x, y);
  terrain.flagAt = (grid, x, y) => {
    const i = clamp(Math.round(x / CELL), 0, cols - 1);
    const j = clamp(Math.round(y / CELL), 0, rows - 1);
    return grid[j * cols + i] === 1;
  };
  terrain.isFord = (x, y) => terrain.flagAt(ford, x, y);
  terrain.isBridge = (x, y) => terrain.flagAt(bridge, x, y);
  terrain.gradientAt = (x, y) => ({
    gx: (terrain.heightAt(x + 12, y) - terrain.heightAt(x - 12, y)) / 24,
    gy: (terrain.heightAt(x, y + 12) - terrain.heightAt(x, y - 12)) / 24,
  });
  terrain.slopeAt = (x, y) => {
    const g = terrain.gradientAt(x, y);
    return Math.hypot(g.gx, g.gy);
  };
  terrain.biomeAt = (x, y) => biomeOf(terrain.heightAt(x, y), terrain.moistureAt(x, y));
  terrain.isWater = (x, y) => terrain.heightAt(x, y) < SEA_LEVEL && !terrain.isBridge(x, y);
  terrain.waterDepth = (x, y) => Math.max(0, SEA_LEVEL - terrain.heightAt(x, y));

  return terrain;
}

function hexToRgb(hex) {
  const v = parseInt(hex.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

const RGB = {};
for (const [key, hex] of Object.entries(PALETTE)) RGB[key] = hexToRgb(hex);

function mixInto(out, rgb, t) {
  out[0] += (rgb[0] - out[0]) * t;
  out[1] += (rgb[1] - out[1]) * t;
  out[2] += (rgb[2] - out[2]) * t;
}

// The colour of one point of ground: water by depth, land by height and moisture, roads
// painted over, contour lines and a north-west hill-shade on top.
export function shadeTerrain(terrain, x, y, out) {
  const h = terrain.heightAt(x, y);
  const m = terrain.moistureAt(x, y);
  const rd = terrain.roadDistAt(x, y);
  const grain = hash2(Math.floor(x), Math.floor(y), 9173) - 0.5;

  if (h < SEA_LEVEL) {
    const depth = clamp((SEA_LEVEL - h) / 0.11, 0, 1);
    out[0] = RGB.seaShallow[0];
    out[1] = RGB.seaShallow[1];
    out[2] = RGB.seaShallow[2];
    mixInto(out, RGB.seaMid, smoothstep(0.05, 0.5, depth));
    mixInto(out, RGB.seaDeep, smoothstep(0.45, 1, depth));
    if (terrain.isFord(x, y)) mixInto(out, RGB.sandWet, 0.42);
    const foam = 1 - smoothstep(0, 0.012, SEA_LEVEL - h);
    mixInto(out, RGB.foam, foam * 0.55);
    const ripple = valueNoise(x * 0.05, y * 0.12, 4411);
    const k = 0.94 + ripple * 0.12 + grain * 0.03;
    out[0] *= k;
    out[1] *= k;
    out[2] *= k;
    return;
  }

  out[0] = RGB.meadow[0];
  out[1] = RGB.meadow[1];
  out[2] = RGB.meadow[2];
  const patch = valueNoise(x * 0.012, y * 0.012, 2203);
  mixInto(out, patch > 0.5 ? RGB.meadowLight : RGB.meadowDark, Math.abs(patch - 0.5) * 0.9);
  mixInto(out, RGB.moor, smoothstep(0.47, 0.555, h));
  mixInto(out, RGB.moorLight, smoothstep(0.56, 0.63, h) * 0.5);
  const forest = smoothstep(0.5, 0.6, m) * (1 - smoothstep(0.6, 0.66, h)) * smoothstep(SEA_LEVEL + 0.05, SEA_LEVEL + 0.09, h);
  mixInto(out, RGB.forest, forest * 0.78);
  mixInto(out, RGB.rock, smoothstep(0.63, 0.69, h));
  mixInto(out, RGB.rockDark, smoothstep(0.7, 0.76, h) * 0.45);
  mixInto(out, RGB.snow, smoothstep(0.78, 0.84, h));
  mixInto(out, RGB.snowShade, smoothstep(0.86, 0.94, h) * 0.35);
  mixInto(out, RGB.sand, 1 - smoothstep(SEA_LEVEL + 0.018, SEA_LEVEL + 0.055, h));
  mixInto(out, RGB.sandWet, (1 - smoothstep(SEA_LEVEL, SEA_LEVEL + 0.014, h)) * 0.7);

  if (rd < ROAD_HALF_WIDTH + 5) {
    const road = smoothstep(ROAD_HALF_WIDTH + 5, ROAD_HALF_WIDTH - 4, rd);
    mixInto(out, RGB.roadEdge, road * 0.6);
    mixInto(out, RGB.road, smoothstep(ROAD_HALF_WIDTH, ROAD_HALF_WIDTH - 7, rd));
  }

  const contour = (h * 100) % 6;
  if (contour < 0.4 && rd > ROAD_HALF_WIDTH + 4) {
    const k = 0.93;
    out[0] *= k;
    out[1] *= k;
    out[2] *= k;
  }

  const g = terrain.gradientAt(x, y);
  const shade = clamp(1 + (g.gx * -0.6 + g.gy * -0.75) * 16, 0.74, 1.24);
  const k = shade * (1 + grain * 0.07);
  out[0] = clamp(out[0] * k, 0, 255);
  out[1] = clamp(out[1] * k, 0, 255);
  out[2] = clamp(out[2] * k, 0, 255);
}

export function renderChunk(terrain, cx, cy) {
  const canvas = document.createElement('canvas');
  canvas.width = CHUNK;
  canvas.height = CHUNK;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(CHUNK, CHUNK);
  const data = image.data;
  const out = [0, 0, 0];
  const ox = cx * CHUNK;
  const oy = cy * CHUNK;
  let p = 0;
  for (let py = 0; py < CHUNK; py++) {
    for (let px = 0; px < CHUNK; px++) {
      shadeTerrain(terrain, ox + px + 0.5, oy + py + 0.5, out);
      data[p++] = out[0];
      data[p++] = out[1];
      data[p++] = out[2];
      data[p++] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  // Pre-rendered per-biome surface texture (cached once per 512px chunk).
  ctx.lineWidth = 1;
  for (let i = 0; i < 420; i++) {
    const lx = hash2(cx * 31 + i, cy * 17, 613) * CHUNK;
    const ly = hash2(cx * 19, cy * 29 + i, 977) * CHUNK;
    const wx = ox + lx, wy = oy + ly;
    if (terrain.roadDistAt(wx, wy) < ROAD_HALF_WIDTH + 3) continue;
    const b = terrain.biomeAt(wx, wy);
    if (b === BIOME.SEA) continue;
    if (b === BIOME.BEACH) {
      ctx.fillStyle = i % 2 ? 'rgba(130,104,72,0.28)' : 'rgba(255,248,230,0.34)';
      ctx.fillRect(lx, ly, 2, 1.5);
    } else if (b === BIOME.MEADOW || b === BIOME.MOOR || b === BIOME.FOREST) {
      ctx.strokeStyle = b === BIOME.MOOR ? 'rgba(92,70,104,0.3)' : 'rgba(46,72,44,0.28)';
      ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + (i % 3) - 1, ly - 4); ctx.stroke();
    } else if (b === BIOME.ROCK) {
      ctx.strokeStyle = 'rgba(46,50,58,0.32)';
      ctx.beginPath(); ctx.moveTo(lx - 5, ly); ctx.lineTo(lx + 6, ly + 2); ctx.stroke();
    } else if (b === BIOME.SNOW) {
      ctx.fillStyle = i % 3 ? 'rgba(255,255,255,0.65)' : 'rgba(164,188,206,0.35)';
      ctx.fillRect(lx, ly, 2, 2);
    }
  }
  return canvas;
}

export function chunkCount() {
  return { cx: Math.ceil(WORLD_W / CHUNK), cy: Math.ceil(WORLD_H / CHUNK) };
}
