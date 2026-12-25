// The land itself: lake and river fields, region colours, hill-shading, and the baked
// ground tiles. Everything here is a pure function of the seed, so the same seed always
// paints the same Hollowmere.

import { clamp, lerp, smoothstep, fbm2, valueNoise2, makeRng } from './rng.js';
import { LAKE, ISLE, RIVER, ROAD_PATHS, REGIONS } from './worlddata.js';

export const TILE = 512;
const LOW = 128;           // tile colour field is sampled at 4 px steps, then upscaled
const CELL = 96;

function cellKey(cx, cy) {
  return cx * 10007 + cy;
}

function mix3(a, b, t) {
  const u = 1 - t;
  return [a[0] * u + b[0] * t, a[1] * u + b[1] * t, a[2] * u + b[2] * t];
}

export function createTerrain(seed) {
  const terr = { seed, tiles: new Map(), elevBlocks: new Map(), riverGrid: new Map(), roadGrid: new Map() };
  terr.roadSamples = ROAD_PATHS[0].samples;
  terr.trailSamples = {};
  for (const r of ROAD_PATHS) terr.trailSamples[r.id.replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = r.samples;
  terr.trailSamples['spire'] = terr.trailSamples['spirePath'];
  terr.trailSamples['ferry'] = terr.trailSamples['ferryRoad'];
  terr.trailSamples['lake'] = terr.trailSamples['lakeTrail'];
  terr.trailSamples['ridge'] = terr.trailSamples['ridgeSouth'];
  terr.trailSamples['elder'] = terr.trailSamples['elderTrail'];
  terr.trailSamples['bell'] = terr.trailSamples['bellKiln'];

  for (let i = 0; i < RIVER.length; i++) {
    const p = RIVER[i];
    const k = cellKey(Math.floor(p.x / CELL), Math.floor(p.y / CELL));
    if (!terr.riverGrid.has(k)) terr.riverGrid.set(k, []);
    terr.riverGrid.get(k).push(i);
  }
  for (const road of ROAD_PATHS) {
    for (const p of road.samples) {
      const k = cellKey(Math.floor(p.x / CELL), Math.floor(p.y / CELL));
      if (!terr.roadGrid.has(k)) terr.roadGrid.set(k, []);
      terr.roadGrid.get(k).push(p);
    }
  }

  terr.lakeVal = (x, y) => {
    const d = Math.hypot((x - LAKE.x) / LAKE.rx, (y - LAKE.y) / LAKE.ry);
    return d + (valueNoise2(x * 0.0038, y * 0.0038, LAKE.seed) - 0.5) * 0.16;
  };

  terr.isleVal = (x, y) => {
    const d = Math.hypot(x - ISLE.x, y - ISLE.y) / ISLE.r;
    return d + (valueNoise2(x * 0.028, y * 0.028, ISLE.seed) - 0.5) * 0.3;
  };

  /** Distance to the nearest bank of the Slowwake: negative inside the water. */
  terr.riverEdge = (x, y) => {
    const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL);
    let best = 999;
    for (let oy = -1; oy <= 1; oy++) {
      for (let ox = -1; ox <= 1; ox++) {
        const list = terr.riverGrid.get(cellKey(cx + ox, cy + oy));
        if (!list) continue;
        for (const i of list) {
          const p = RIVER[i];
          const d = Math.hypot(x - p.x, y - p.y) - p.w;
          if (d < best) best = d;
        }
      }
    }
    return best;
  };

  terr.roadDist = (x, y) => {
    const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL);
    let best = 999;
    for (let oy = -1; oy <= 1; oy++) {
      for (let ox = -1; ox <= 1; ox++) {
        const list = terr.roadGrid.get(cellKey(cx + ox, cy + oy));
        if (!list) continue;
        for (const p of list) {
          const d = Math.hypot(x - p.x, y - p.y);
          if (d < best) best = d;
        }
      }
    }
    return best;
  };

  /** 0 land, 1 lake, 2 river, 3 isle. */
  terr.waterKind = (x, y) => {
    if (x < 0 || y < 0 || x > 5200 || y > 3800) return 1;
    if (terr.lakeVal(x, y) < 0.965) {
      if (terr.isleVal(x, y) < 1.0) return 3;
      return 1;
    }
    if (terr.riverEdge(x, y) < 0) return 2;
    return 0;
  };

  terr.isWater = (x, y) => {
    const k = terr.waterKind(x, y);
    return k === 1 || k === 2;
  };

  terr.isLake = (x, y) => {
    const k = terr.waterKind(x, y);
    return k === 1 || k === 3;
  };

  terr.regionAt = (x, y) => {
    let best = REGIONS[0], score = 1e9;
    for (const r of REGIONS) {
      const s = Math.hypot(x - r.x, y - r.y) / r.r + (valueNoise2(x * 0.003, y * 0.003, 7) - 0.5) * 0.22;
      if (s < score) { score = s; best = r; }
    }
    return best;
  };

  /** Slow-moving large-scale elevation, about 0.2 .. 1.3. */
  terr.elevation = (x, y) => {
    let e = 0.55 * fbm2(x * 0.00145, y * 0.00145, seed + 3, 4) + 0.3 * fbm2(x * 0.005, y * 0.005, seed + 11, 3);
    e += 0.46 * Math.exp(-((x - 2560) * (x - 2560) + (y - 330) * (y - 330)) / (2 * 430 * 430));
    e += 0.24 * Math.exp(-((x - 3720) * (x - 3720) + (y - 640) * (y - 640)) / (2 * 500 * 500));
    return e;
  };

  // Elevation blocks (64 x 64 samples at 8 px spacing): fast, shared relief lookups.
  terr.elev = (x, y) => {
    const bx = Math.floor(x / 512), by = Math.floor(y / 512);
    const key = bx * 1000 + by;
    let block = terr.elevBlocks.get(key);
    if (!block) {
      block = new Float32Array(64 * 64);
      for (let j = 0; j < 64; j++) {
        for (let i = 0; i < 64; i++) block[j * 64 + i] = terr.elevation(bx * 512 + i * 8, by * 512 + j * 8);
      }
      terr.elevBlocks.set(key, block);
    }
    const ix = clamp(Math.floor((x - bx * 512) / 8), 0, 63);
    const iy = clamp(Math.floor((y - by * 512) / 8), 0, 63);
    return block[iy * 64 + ix];
  };

  terr.groundColor = (x, y) => {
    // Softly blend the two nearest regions so biomes melt into each other instead of banding.
    const m1 = fbm2(x * 0.0075, y * 0.0075, seed + 21, 3);
    const wob = (valueNoise2(x * 0.003, y * 0.003, 7) - 0.5) * 0.22;
    let b1 = 1e9, b2 = 1e9, r1 = REGIONS[0], r2 = REGIONS[0];
    for (const r of REGIONS) {
      const s = Math.hypot(x - r.x, y - r.y) / r.r + wob;
      if (s < b1) { b2 = b1; r2 = r1; b1 = s; r1 = r; }
      else if (s < b2) { b2 = s; r2 = r; }
    }
    const c1 = mix3(r1.color, r1.alt, m1);
    const c2 = mix3(r2.color, r2.alt, m1);
    const wB = smoothstep(0, 0.3, b2 - b1);
    let c = [
      (c2[0] + c1[0]) * 0.5 + (c1[0] - (c2[0] + c1[0]) * 0.5) * wB,
      (c2[1] + c1[1]) * 0.5 + (c1[1] - (c2[1] + c1[1]) * 0.5) * wB,
      (c2[2] + c1[2]) * 0.5 + (c1[2] - (c2[2] + c1[2]) * 0.5) * wB,
    ];
    const m2 = fbm2(x * 0.0021, y * 0.0021, seed + 31, 3);
    const tone = 0.87 + 0.27 * m2;
    c = [c[0] * tone, c[1] * tone, c[2] * tone];
    // painterly grass patches: broad soft blotches of deeper or paler ground
    const patch = fbm2(x * 0.0062 + 31.7, y * 0.0062 - 17.3, seed + 44, 3);
    const deep = smoothstep(0.54, 0.8, patch) * 0.5;
    if (deep > 0.01) c = mix3(c, [c[0] * 0.78, c[1] * 0.85, c[2] * 0.76], deep);
    const pale = smoothstep(0.46, 0.2, patch) * 0.32;
    if (pale > 0.01) c = mix3(c, [c[0] * 1.12 + 6, c[1] * 1.1 + 6, c[2] * 0.98 + 2], pale);
    const e = terr.elev(x, y);
    if (e > 0.62) c = mix3(c, [158, 156, 148], clamp((e - 0.62) * 0.85, 0, 0.5));
    const relief = (terr.elev(x - 8, y - 6) - terr.elev(x + 8, y + 6)) * 5.2;
    const k = 1 + clamp(relief, -0.17, 0.2);
    c = [c[0] * k, c[1] * k, c[2] * k];

    // hollowmere shore: pale sand and reedy green
    const lv = terr.lakeVal(x, y);
    if (lv < 1.22) c = mix3(c, [190, 172, 130], smoothstep(1.22, 0.99, lv) * 0.85);
    if (lv < 0.965) c = [44, 82, 88];
    // island: a soft green heart
    if (lv < 0.965 && terr.isleVal(x, y) < 1.06) {
      const t = smoothstep(1.06, 0.9, terr.isleVal(x, y));
      c = mix3([94, 120, 74], [70, 100, 72], m1 * 0.6);
      if (t < 1) c = mix3([190, 172, 130], c, t);
    }
    const rd = terr.riverEdge(x, y);
    if (rd < 46) c = mix3(c, [172, 156, 118], smoothstep(46, 2, rd) * 0.72);
    if (rd < 0) c = [40, 78, 86];
    return c;
  };

  terr.path2d = buildWaterPaths(terr);
  return terr;
}

/** Lake polygon, island polygon and a smoothed river ribbon as Path2D shapes (world coords). */
function buildWaterPaths(terr) {
  const lakePts = [];
  for (let i = 0; i < 120; i++) {
    const a = (i / 120) * Math.PI * 2;
    let r = 1;
    // march outward until the lake field crosses its bank
    for (let s = 1.35; s > 0.3; s -= 0.02) {
      const x = LAKE.x + Math.cos(a) * LAKE.rx * s;
      const y = LAKE.y + Math.sin(a) * LAKE.ry * s;
      if (terr.lakeVal(x, y) < 0.965) { r = s; break; }
    }
    lakePts.push([LAKE.x + Math.cos(a) * LAKE.rx * r, LAKE.y + Math.sin(a) * LAKE.ry * r]);
  }
  const islePts = [];
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    let r = 1;
    for (let s = 1.3; s > 0.2; s -= 0.02) {
      const x = ISLE.x + Math.cos(a) * ISLE.r * s;
      const y = ISLE.y + Math.sin(a) * ISLE.r * s;
      if (terr.isleVal(x, y) < 1.0) { r = s; break; }
    }
    islePts.push([ISLE.x + Math.cos(a) * ISLE.r * r, ISLE.y + Math.sin(a) * ISLE.r * r]);
  }
  const lake = new Path2D();
  lakePts.forEach((p, i) => (i === 0 ? lake.moveTo(p[0], p[1]) : lake.lineTo(p[0], p[1])));
  lake.closePath();
  const isle = new Path2D();
  islePts.forEach((p, i) => (i === 0 ? isle.moveTo(p[0], p[1]) : isle.lineTo(p[0], p[1])));
  isle.closePath();
  return { lakePts, islePts, lake, isle };
}

/** Bake one 512 px ground tile: soft colour field, hill shade, then grass ticks, flowers and pebbles. */
function bakeTile(terr, tx, ty) {
  const canvas = document.createElement('canvas');
  canvas.width = TILE;
  canvas.height = TILE;
  const ctx = canvas.getContext('2d');
  const low = document.createElement('canvas');
  low.width = LOW;
  low.height = LOW;
  const lctx = low.getContext('2d');
  const img = lctx.createImageData(LOW, LOW);
  const d = img.data;
  for (let j = 0; j < LOW; j++) {
    for (let i = 0; i < LOW; i++) {
      const wx = tx * TILE + i * 4 + 1;
      const wy = ty * TILE + j * 4 + 1;
      const c = terr.groundColor(wx, wy);
      const o = (j * LOW + i) * 4;
      d[o] = c[0];
      d[o + 1] = c[1];
      d[o + 2] = c[2];
      d[o + 3] = 255;
    }
  }
  lctx.putImageData(img, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(low, 0, 0, TILE, TILE);

  const rng = makeRng((tx * 73856093) ^ (ty * 19349663) ^ (terr.seed * 83492791));
  const x0 = tx * TILE, y0 = ty * TILE;
  // Detail pass: grass ticks, leaf flecks, flowers and pebbles, tinted by the local ground colour.
  for (let n = 0; n < 210; n++) {
    const lx = rng() * TILE, ly = rng() * TILE;
    const wx = x0 + lx, wy = y0 + ly;
    const reg = terr.regionAt(wx, wy);
    const base = terr.groundColor(wx, wy);
    if (terr.isWater(wx, wy)) continue;
    const id = reg.id;
    const light = rng() > 0.45;
    const col = light ? base.map((v) => clamp(v * 1.22 + 12, 0, 255)) : base.map((v) => v * 0.8);
    ctx.fillStyle = `rgba(${col[0] | 0},${col[1] | 0},${col[2] | 0},${0.5 + rng() * 0.3})`;
    if (id === 'ridge' || id === 'kiln' || id === 'spire') {
      // pebbles and dry scratches
      ctx.beginPath();
      ctx.ellipse(lx, ly, 1.5 + rng() * 2.6, 1 + rng() * 1.6, rng() * 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 'downs') {
      ctx.fillRect(lx, ly, 1.4, 4 + rng() * 5);
    } else {
      // little grass ticks, two or three blades
      const h = 3 + rng() * 4;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx + (rng() - 0.5) * 2.4, ly - h);
      ctx.moveTo(lx + 2, ly);
      ctx.lineTo(lx + 2 + (rng() - 0.3) * 2.4, ly - h * 0.8);
      ctx.lineWidth = 1.1;
      ctx.strokeStyle = ctx.fillStyle;
      ctx.stroke();
    }
  }
  // Wildflowers in the open meadows and on the isle.
  const reg = terr.regionAt(x0 + TILE / 2, y0 + TILE / 2);
  if (reg.id === 'hearthfield' || reg.id === 'lake' || reg.id === 'downs') {
    const palette = ['#f3e6c0', '#e8c56a', '#d8e3f2', '#e7a4a0'];
    for (let n = 0; n < 14; n++) {
      const lx = rng() * TILE, ly = rng() * TILE;
      const wx = x0 + lx, wy = y0 + ly;
      if (terr.isWater(wx, wy) || terr.roadDist(wx, wy) < 16) continue;
      ctx.fillStyle = palette[Math.floor(rng() * palette.length)];
      ctx.globalAlpha = 0.8;
      for (let p = 0; p < 3; p++) {
        ctx.beginPath();
        ctx.arc(lx + (rng() - 0.5) * 8, ly + (rng() - 0.5) * 8, 1.4 + rng() * 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  // Roads: soft earth shoulders, packed centre, broken centre stipple.
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, TILE, TILE);
  ctx.clip();
  ctx.translate(-x0, -y0);
  for (const road of ROAD_PATHS) {
    const s = road.samples;
    let near = false;
    for (let i = 0; i < s.length; i += 4) {
      if (s[i].x > x0 - 90 && s[i].x < x0 + TILE + 90 && s[i].y > y0 - 90 && s[i].y < y0 + TILE + 90) { near = true; break; }
    }
    if (!near) continue;
    const w = road.main ? 30 : 20;
    strokePath(ctx, s, w + 16, 'rgba(92, 74, 46, 0.30)');
    strokePath(ctx, s, w, 'rgba(180, 150, 98, 0.78)');
    strokePath(ctx, s, w * 0.55, 'rgba(206, 180, 124, 0.62)');
    ctx.setLineDash([2, 16]);
    strokePath(ctx, s, 2.2, 'rgba(120, 96, 58, 0.4)');
    ctx.setLineDash([]);
  }
  ctx.restore();
  terr.tiles.set(tx * 1000 + ty, canvas);
}

function strokePath(ctx, pts, width, style) {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = style;
  ctx.stroke();
}

export function getTile(terr, tx, ty) {
  const key = tx * 1000 + ty;
  let tile = terr.tiles.get(key);
  if (!tile) {
    bakeTile(terr, tx, ty);
    tile = terr.tiles.get(key);
  }
  return tile;
}

/** Draw all tiles that overlap the view rectangle (world coords). */
export function drawTerrain(ctx, terr, left, top, right, bottom) {
  const tx0 = Math.floor(left / TILE), tx1 = Math.floor(right / TILE);
  const ty0 = Math.floor(top / TILE), ty1 = Math.floor(bottom / TILE);
  for (let ty = ty0; ty <= ty1; ty++) {
    for (let tx = tx0; tx <= tx1; tx++) {
      if (tx < 0 || ty < 0 || tx * TILE > 5200 || ty * TILE > 3800) continue;
      const tile = getTile(terr, tx, ty);
      ctx.drawImage(tile, tx * TILE, ty * TILE);
    }
  }
}

/** Draw the animated water: lake, isle, river ribbon, drifting ripples and light reflections. */
export function drawWater(ctx, terr, time, lights, env, view) {
  const { left, top, right, bottom } = view;
  const paths = terr.path2d;

  // ---- Lake
  if (right > 2250 && left < 3860 && bottom > 2440 && top < 3460) {
    const lg = ctx.createRadialGradient(LAKE.x - 120, LAKE.y - 90, 80, LAKE.x, LAKE.y, LAKE.rx * 1.02);
    lg.addColorStop(0, '#20606b');
    lg.addColorStop(0.55, '#194e5c');
    lg.addColorStop(1, '#123b4c');
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(222, 196, 140, 0.55)';
    ctx.lineWidth = 10;
    ctx.stroke(paths.lake);
    ctx.fillStyle = lg;
    ctx.fill(paths.lake);
    ctx.restore();

    // slow ripple arcs across the surface
    ctx.save();
    ctx.beginPath();
    ctx.clip(paths.lake);
    const rng = makeRng(901);
    for (let i = 0; i < 46; i++) {
      const rx = LAKE.x + (rng() - 0.5) * 1360;
      const ry = LAKE.y + (rng() - 0.5) * 800;
      const ph = rng() * Math.PI * 2;
      const a = 0.05 + 0.05 * Math.sin(time * 0.8 + ph);
      if (a <= 0.02) continue;
      ctx.strokeStyle = `rgba(196, 228, 228, ${a.toFixed(3)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      const len = 18 + rng() * 34;
      ctx.moveTo(rx - len / 2, ry);
      ctx.quadraticCurveTo(rx, ry - 3 - Math.sin(time * 1.1 + ph) * 2, rx + len / 2, ry);
      ctx.stroke();
    }
    // warm dusk sheen from the west
    const sheen = ctx.createLinearGradient(LAKE.x - LAKE.rx, 0, LAKE.x + LAKE.rx, 0);
    sheen.addColorStop(0, `rgba(255, 190, 120, ${(0.16 * (1 - env.dark) + 0.02).toFixed(3)})`);
    sheen.addColorStop(0.5, 'rgba(255, 190, 120, 0)');
    sheen.addColorStop(1, 'rgba(10, 20, 50, 0.12)');
    ctx.fillStyle = sheen;
    ctx.fillRect(LAKE.x - LAKE.rx, LAKE.y - LAKE.ry, LAKE.rx * 2, LAKE.ry * 2);
    ctx.restore();

    // the Hushed Isle sits in the lake
    ctx.save();
    ctx.fillStyle = 'rgba(214, 190, 136, 0.8)';
    ctx.strokeStyle = 'rgba(214, 190, 136, 0.8)';
    ctx.lineWidth = 8;
    ctx.stroke(paths.isle);
    ctx.fillStyle = '#5d7a52';
    ctx.fill(paths.isle);
    ctx.restore();
  }

  // ---- River Slowwake: ribbon stroked in short tapered pieces
  const rv = RIVER;
  let nearRiver = false;
  for (let i = 0; i < rv.length; i += 6) {
    const p = rv[i];
    if (p.x > left - 120 && p.x < right + 120 && p.y > top - 120 && p.y < bottom + 120) { nearRiver = true; break; }
  }
  if (nearRiver) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // smooth ribbon polygons offset from the river's centre line, so bends stay fluid
    const ribbon = (scale) => {
      const left = [], right = [];
      for (let i = 0; i < rv.length; i++) {
        const p = rv[i];
        const a = rv[Math.max(0, i - 1)], b = rv[Math.min(rv.length - 1, i + 1)];
        let tx = b.x - a.x, ty = b.y - a.y;
        const l = Math.hypot(tx, ty) || 1;
        tx /= l; ty /= l;
        const nx = -ty, ny = tx, w = p.w * scale;
        left.push([p.x + nx * w, p.y + ny * w]);
        right.push([p.x - nx * w, p.y - ny * w]);
      }
      const path = new Path2D();
      path.moveTo(left[0][0], left[0][1]);
      for (let i = 1; i < left.length; i++) path.lineTo(left[i][0], left[i][1]);
      for (let i = right.length - 1; i >= 0; i--) path.lineTo(right[i][0], right[i][1]);
      path.closePath();
      return path;
    };
    // reedy sandy bank, then layered water
    ctx.fillStyle = 'rgba(166, 150, 112, 0.6)';
    ctx.fill(ribbon(1.42));
    ctx.fillStyle = '#143947';
    ctx.fill(ribbon(1.06));
    ctx.fillStyle = '#1b4c5c';
    ctx.fill(ribbon(0.86));
    ctx.fillStyle = 'rgba(36, 100, 116, 0.7)';
    ctx.fill(ribbon(0.5));
    // soft shadow at the waterline
    ctx.strokeStyle = 'rgba(10, 26, 34, 0.32)';
    ctx.lineWidth = 3;
    ctx.stroke(ribbon(1.06));
    // dashed glints riding the current
    ctx.setLineDash([10, 52]);
    ctx.lineDashOffset = -time * 26;
    ctx.beginPath();
    ctx.moveTo(rv[0].x, rv[0].y);
    for (let i = 1; i < rv.length; i++) ctx.lineTo(rv[i].x, rv[i].y);
    ctx.strokeStyle = 'rgba(240, 226, 190, 0.36)';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // ---- Reflections of lamps and beams on water
  if (lights && lights.length) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const L of lights) {
      if (!L.reflect) continue;
      if (L.x < left - 60 || L.x > right + 60 || L.y < top - 60 || L.y > bottom + 60) continue;
      const kind = terr.waterKind(L.x, L.y);
      const nearLake = terr.lakeVal(L.x, L.y) < 1.12 || L.reflectForce;
      if (kind !== 1 && !nearLake) continue;
      const flick = 0.72 + 0.28 * Math.sin(time * 3.1 + L.x * 0.05);
      const len = (L.r || 90) * 0.9;
      for (let k = 0; k < 7; k++) {
        const yy = L.y + 8 + k * (len / 7);
        const w = (L.r || 90) * 0.22 * (1 - k / 9) * (0.7 + 0.3 * Math.sin(time * 2.2 + k));
        ctx.fillStyle = `rgba(${L.c[0]}, ${L.c[1]}, ${L.c[2]}, ${(0.16 * flick * L.a * (1 - k / 8)).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(L.x + Math.sin(time * 1.7 + k * 1.3) * 5, yy, w, 2.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}