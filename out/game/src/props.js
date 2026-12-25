// Flora and roadside furniture: trees, rocks, bushes, reeds and lantern-posts, placed on
// seeded jittered grids by region, plus their hand-painted drawing routines and colliders.

import { makeRng, clamp, TAU } from './rng.js';
import { LAKE, LANDMARKS, WAYSTONES, NPCS, BLOOM_SITES, WORLD_W, WORLD_H } from './worlddata.js';

const CLEAR_RADIUS = {
  marrow: 118, windmill: 62, abbey: 112, spire: 78, stones: 122, bell: 64, kiln: 72,
  elder: 62, ferry: 92, isle: 70, cairn: 44, fordbridge: 44, plankbridge: 40,
};

const PROP_CELL = 256;

function cellKey(cx, cy) {
  return cx * 10007 + cy;
}

export function buildProps(terr, seed) {
  const rng = makeRng((seed ^ 0x9e3779b9) >>> 0);
  const props = [];
  const colliders = [];

  const nearClearing = (x, y, pad = 0) => {
    for (const lm of LANDMARKS) {
      if (Math.hypot(x - lm.x, y - lm.y) < (CLEAR_RADIUS[lm.kind] || 50) + pad) return true;
    }
    for (const w of WAYSTONES) {
      if (Math.hypot(x - w.x, y - w.y) < 62 + pad) return true;
    }
    for (const n of NPCS) {
      if (Math.hypot(x - n.x, y - n.y) < 44 + pad) return true;
    }
    return false;
  };

  // ---------- Trees: a jittered 76 px lattice, thinned by region density and noise.
  for (let gy = 0; gy < WORLD_H / 76; gy++) {
    for (let gx = 0; gx < WORLD_W / 76; gx++) {
      const x = gx * 76 + rng() * 68;
      const y = gy * 76 + rng() * 68;
      const roll = rng();
      const reg = terr.regionAt(x, y).id;
      const n = rng();
      let density = 0.1;
      if (reg === 'mosswood') density = 0.74;
      else if (reg === 'ridge') density = 0.2;
      else if (reg === 'downs') density = 0.03;
      else if (reg === 'kiln') density = 0.08;
      else if (reg === 'spire') density = 0.16;
      else if (reg === 'lake') density = 0.15;
      if (roll > density * (0.65 + n * 0.7)) continue;
      if (x < 40 || y < 40 || x > WORLD_W - 40 || y > WORLD_H - 40) continue;
      if (terr.isWater(x, y)) continue;
      if (terr.lakeVal(x, y) < 1.0 && terr.isleVal(x, y) >= 1.0) continue;
      if (terr.roadDist(x, y) < 30) continue;
      if (nearClearing(x, y)) continue;
      const lv = terr.lakeVal(x, y);
      const rd = terr.riverEdge(x, y);
      const pickRoll = rng();
      let species = 'oak';
      if (lv < 1.13 || rd < 34) species = 'willow';
      else if (reg === 'ridge' || reg === 'spire') species = pickRoll < 0.82 ? 'pine' : 'oak';
      else if (reg === 'kiln') species = pickRoll < 0.58 ? 'dead' : 'oakGold';
      else if (reg === 'downs') species = pickRoll < 0.6 ? 'oakGold' : 'oak';
      else if (reg === 'mosswood') species = pickRoll < 0.26 ? 'pine' : 'oak';
      else species = pickRoll < 0.14 ? 'pine' : 'oak';
      const s = species === 'willow' ? 0.85 + rng() * 0.3 : 0.78 + rng() * 0.56;
      const p = { kind: 'tree', species, x, y, s, v: Math.floor(rng() * 1000), sway: rng() * TAU };
      props.push(p);
      colliders.push({ x, y, r: (species === 'pine' ? 7 : 9) * s, ref: p });
    }
  }

  // Two willows and a ring of mushrooms on the Hushed Isle.
  for (const [dx, dy, s] of [[-46, -30, 1.0], [48, -22, 0.86]]) {
    const p = { kind: 'tree', species: 'willow', x: 3040 + dx, y: 2965 + dy, s, v: 33, sway: 1.2 };
    props.push(p);
    colliders.push({ x: p.x, y: p.y, r: 8 * s, ref: p });
  }

  // ---------- Rocks
  for (let gy = 0; gy < WORLD_H / 168; gy++) {
    for (let gx = 0; gx < WORLD_W / 168; gx++) {
      const x = gx * 168 + rng() * 150;
      const y = gy * 168 + rng() * 150;
      const roll = rng();
      const reg = terr.regionAt(x, y).id;
      let d = 0.08;
      if (reg === 'ridge') d = 0.52;
      else if (reg === 'spire') d = 0.46;
      else if (reg === 'kiln') d = 0.3;
      else if (reg === 'downs') d = 0.12;
      else if (reg === 'lake') d = 0.16;
      if (roll > d) continue;
      if (terr.isWater(x, y)) continue;
      if (terr.roadDist(x, y) < 36) continue;
      if (nearClearing(x, y, -8)) continue;
      const s = 0.7 + rng() * 0.95;
      const p = { kind: 'rock', x, y, s, v: Math.floor(rng() * 1000) };
      props.push(p);
      colliders.push({ x, y, r: 10 * s, ref: p });
    }
  }

  // ---------- Bushes
  for (let gy = 0; gy < WORLD_H / 136; gy++) {
    for (let gx = 0; gx < WORLD_W / 136; gx++) {
      const x = gx * 136 + rng() * 128;
      const y = gy * 136 + rng() * 128;
      const roll = rng();
      const reg = terr.regionAt(x, y).id;
      const d = reg === 'mosswood' ? 0.36 : reg === 'lake' ? 0.22 : 0.1;
      if (roll > d) continue;
      if (terr.isWater(x, y)) continue;
      if (terr.roadDist(x, y) < 26) continue;
      if (nearClearing(x, y, -16)) continue;
      props.push({ kind: 'bush', x, y, s: 0.7 + rng() * 0.7, v: Math.floor(rng() * 1000), berry: rng() < 0.3 });
    }
  }

  // ---------- Reeds along the lake shore and the river banks
  for (let gy = 0; gy < WORLD_H / 62; gy++) {
    for (let gx = 0; gx < WORLD_W / 62; gx++) {
      const x = gx * 62 + rng() * 56;
      const y = gy * 62 + rng() * 56;
      const roll = rng();
      if (roll > 0.42) continue;
      const lv = terr.lakeVal(x, y);
      const rd = terr.riverEdge(x, y);
      const onShore = (lv > 0.955 && lv < 1.045 && terr.isleVal(x, y) > 1.02) || (rd > -4 && rd < 24);
      if (!onShore) continue;
      props.push({ kind: 'reed', x, y, s: 0.8 + rng() * 0.55, v: Math.floor(rng() * 1000), ph: rng() * TAU });
    }
  }

  // ---------- Lantern posts along the Old Road and the larger paths
  const postCandidates = [];
  for (const road of [{ id: 'old-road', samples: null }]) void road;
  const walkRoad = (samples, every, offsetSide) => {
    for (let i = 8; i < samples.length; i += every) {
      const a = samples[i - 1], b = samples[Math.min(samples.length - 1, i + 1)];
      const tx = b.x - a.x, ty = b.y - a.y;
      const len = Math.hypot(tx, ty) || 1;
      const nx = -ty / len, ny = tx / len;
      const side = offsetSide * ((i / every) % 2 === 0 ? 1 : -1);
      const px = samples[i].x + nx * 30 * side;
      const py = samples[i].y + ny * 30 * side;
      if (terr.isWater(px, py)) continue;
      if (nearClearing(px, py, -22)) continue;
      postCandidates.push({ kind: 'post', x: px, y: py, s: 1, v: postCandidates.length, lit: false, flicker: (px * 0.013) % 1 });
    }
  };
  const main = terr.roadSamples;
  walkRoad(main, 24, 1);
  walkRoad(terr.trailSamples.spire, 26, 1);
  walkRoad(terr.trailSamples.ferry, 26, 1);
  walkRoad(terr.trailSamples.lake, 24, -1);
  walkRoad(terr.trailSamples.ridge, 30, 1);
  for (const p of postCandidates) {
    props.push(p);
    colliders.push({ x: p.x, y: p.y, r: 4, ref: p });
  }

  // ---------- Spatial grid (render lookup) + collider grid
  const grid = new Map();
  props.forEach((p, i) => {
    const k = cellKey(Math.floor(p.x / PROP_CELL), Math.floor(p.y / PROP_CELL));
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push(i);
  });
  const COL_CELL = 128;
  const colGrid = new Map();
  for (const c of colliders) {
    const k = cellKey(Math.floor(c.x / COL_CELL), Math.floor(c.y / COL_CELL));
    if (!colGrid.has(k)) colGrid.set(k, []);
    colGrid.get(k).push(c);
  }
  return { props, grid, colliders, colGrid, COL_CELL };
}

/** Indices of props whose base sits inside the view rect (padded), sorted back-to-front. */
export function propsInView(propSet, left, top, right, bottom) {
  const out = [];
  const pad = 90;
  const cx0 = Math.floor((left - pad) / PROP_CELL), cx1 = Math.floor((right + pad) / PROP_CELL);
  const cy0 = Math.floor((top - pad - 80) / PROP_CELL), cy1 = Math.floor((bottom + pad) / PROP_CELL);
  for (let cy = cy0; cy <= cy1; cy++) {
    for (let cx = cx0; cx <= cx1; cx++) {
      const list = propSet.grid.get(cellKey(cx, cy));
      if (!list) continue;
      for (const i of list) out.push(i);
    }
  }
  out.sort((a, b) => propSet.props[a].y - propSet.props[b].y);
  return out;
}

export function collidersNear(propSet, x, y) {
  const out = [];
  const cx = Math.floor(x / propSet.COL_CELL), cy = Math.floor(y / propSet.COL_CELL);
  for (let oy = -1; oy <= 1; oy++) {
    for (let ox = -1; ox <= 1; ox++) {
      const list = propSet.colGrid.get(cellKey(cx + ox, cy + oy));
      if (list) for (const c of list) out.push(c);
    }
  }
  return out;
}

// ------------------------------------------------------------------ drawing

function shadowEllipse(ctx, x, y, rx, ry, env, lift = 1) {
  const sh = env.shadow;
  ctx.fillStyle = `rgba(14, 16, 30, ${clamp(sh.a * 0.85, 0, 1).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(x + sh.dx * 26 * lift, y + sh.dy * 20 * lift, rx, ry, 0, 0, TAU);
  ctx.fill();
}

export function drawProp(ctx, p, env, time) {
  if (p.kind === 'tree') drawTree(ctx, p, env, time);
  else if (p.kind === 'rock') drawRock(ctx, p, env);
  else if (p.kind === 'bush') drawBush(ctx, p, env);
  else if (p.kind === 'reed') drawReed(ctx, p, time);
  else if (p.kind === 'post') drawPost(ctx, p, env, time);
}

function drawTree(ctx, p, env, time) {
  const s = p.s;
  const sway = Math.sin(time * 0.9 + p.sway) * 1.3 * s;
  const lx = -env.shadow.dx * 30, ly = -env.shadow.dy * 24;
  if (p.species === 'pine') {
    shadowEllipse(ctx, p.x, p.y, 15 * s, 6 * s, env, 1.15);
    ctx.fillStyle = '#4a3526';
    ctx.fillRect(p.x - 2.2 * s, p.y - 14 * s, 4.4 * s, 15 * s);
    const tiers = [[0, -58, 17, 22], [0, -42, 21, 20], [0, -24, 24, 18]];
    for (let i = 0; i < 3; i++) {
      const [ox, oy, tw, th] = tiers[i];
      const x = p.x + ox + sway * (1 - i * 0.25);
      const y = p.y + oy * s;
      ctx.fillStyle = i === 0 ? '#2b4639' : i === 1 ? '#33544a' : '#3c6152';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + tw * s, y + th * s);
      ctx.lineTo(x - tw * s, y + th * s);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(126, 158, 116, 0.55)';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - tw * 0.72 * s + lx * 0.25, y + th * s * 0.82);
      ctx.lineTo(x - tw * 0.3 * s + lx * 0.2, y + th * s * 0.9);
      ctx.closePath();
      ctx.fill();
    }
    return;
  }
  if (p.species === 'dead') {
    shadowEllipse(ctx, p.x, p.y, 14 * s, 5 * s, env);
    ctx.strokeStyle = '#6a5a50';
    ctx.lineCap = 'round';
    ctx.lineWidth = 4.5 * s;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.quadraticCurveTo(p.x - 2 * s, p.y - 20 * s, p.x + 2 * s + sway * 0.5, p.y - 40 * s);
    ctx.stroke();
    ctx.lineWidth = 2.6 * s;
    const rng = makeRng(p.v + 7);
    for (let i = 0; i < 4; i++) {
      const h = (20 + i * 6) * s;
      const dir = i % 2 === 0 ? -1 : 1;
      ctx.beginPath();
      ctx.moveTo(p.x + (i % 2 ? 1 : -1) * s, p.y - h);
      ctx.lineTo(p.x + dir * (11 + rng() * 8) * s + sway * 0.5, p.y - h - (9 + rng() * 7) * s);
      ctx.stroke();
    }
    return;
  }
  if (p.species === 'willow') {
    shadowEllipse(ctx, p.x, p.y, 20 * s, 7.5 * s, env, 1.1);
    ctx.fillStyle = '#56432f';
    ctx.beginPath();
    ctx.moveTo(p.x - 3 * s, p.y);
    ctx.quadraticCurveTo(p.x - 1 * s, p.y - 22 * s, p.x + 1 * s + sway * 0.4, p.y - 36 * s);
    ctx.lineTo(p.x + 5 * s + sway * 0.4, p.y - 36 * s);
    ctx.quadraticCurveTo(p.x + 4 * s, p.y - 20 * s, p.x + 3.4 * s, p.y);
    ctx.closePath();
    ctx.fill();
    // drooping canopy
    ctx.fillStyle = '#5f7b55';
    ctx.beginPath();
    ctx.ellipse(p.x + sway * 0.6, p.y - 42 * s, 25 * s, 15 * s, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(140, 164, 104, 0.75)';
    ctx.beginPath();
    ctx.ellipse(p.x + lx * 0.5 + sway * 0.6, p.y - 46 * s, 17 * s, 9 * s, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(108, 136, 86, 0.9)';
    ctx.lineWidth = 1.4 * s;
    for (let i = -3; i <= 3; i++) {
      const sx = p.x + i * 6.5 * s + sway * (0.8 + 0.12 * i);
      ctx.beginPath();
      ctx.moveTo(sx, p.y - 38 * s);
      ctx.quadraticCurveTo(sx + i * 1.2 * s + Math.sin(time * 1.3 + i + p.sway) * 2.5, p.y - 20 * s, sx + i * 0.6 * s, p.y - 10 * s);
      ctx.stroke();
    }
    return;
  }
  // Oak / golden oak
  const gold = p.species === 'oakGold';
  shadowEllipse(ctx, p.x, p.y, 17 * s, 6.2 * s, env, 1.1);
  // trunk
  ctx.fillStyle = '#54402d';
  ctx.beginPath();
  ctx.moveTo(p.x - 4 * s, p.y);
  ctx.lineTo(p.x - 2.6 * s, p.y - 24 * s);
  ctx.lineTo(p.x + 2.6 * s, p.y - 24 * s);
  ctx.lineTo(p.x + 4 * s, p.y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(120, 92, 62, 0.6)';
  ctx.fillRect(p.x - 2.8 * s, p.y - 22 * s, 1.6 * s, 20 * s);
  // canopy: three layered blobs
  const cx = p.x + sway, cy = p.y - 40 * s;
  const dark = gold ? '#7b6a35' : '#2f4a35';
  const mid = gold ? '#93803d' : '#40603f';
  const light = gold ? '#b39a50' : '#5c7c4a';
  const hi = gold ? '#d0b566' : '#8aa35f';
  ctx.fillStyle = dark;
  blob(ctx, cx - 13 * s, cy + 5 * s, 17 * s, 14 * s, p.v);
  blob(ctx, cx + 13 * s, cy + 4 * s, 17 * s, 14 * s, p.v + 1);
  blob(ctx, cx, cy - 8 * s, 19 * s, 15 * s, p.v + 2);
  ctx.fillStyle = mid;
  blob(ctx, cx + lx * 0.35 - 8 * s, cy + 1 * s + ly * 0.2, 14 * s, 11 * s, p.v + 3);
  blob(ctx, cx + lx * 0.35 + 8 * s, cy + 2 * s + ly * 0.2, 13 * s, 10 * s, p.v + 4);
  blob(ctx, cx + lx * 0.3, cy - 9 * s + ly * 0.2, 14 * s, 10 * s, p.v + 5);
  ctx.fillStyle = light;
  blob(ctx, cx + lx * 0.62 - 3 * s, cy - 6 * s + ly * 0.5, 10 * s, 8 * s, p.v + 6);
  ctx.fillStyle = hi;
  blob(ctx, cx + lx * 0.85 - 2 * s, cy - 9 * s + ly * 0.7, 6 * s, 4.6 * s, p.v + 7);
}

function blob(ctx, x, y, rx, ry, seed) {
  const rng = makeRng(seed * 31 + 5);
  ctx.beginPath();
  const n = 8;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * TAU;
    const r = 0.86 + rng() * 0.26;
    const px = x + Math.cos(a) * rx * r;
    const py = y + Math.sin(a) * ry * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.quadraticCurveTo(x + Math.cos(a - 0.4) * rx * 1.08, y + Math.sin(a - 0.4) * ry * 1.08, px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function drawRock(ctx, p, env) {
  const s = p.s;
  const rng = makeRng(p.v + 19);
  shadowEllipse(ctx, p.x, p.y, 12 * s, 4.6 * s, env, 0.85);
  const pts = [];
  const n = 7;
  for (let i = 0; i < n; i++) {
    const a = Math.PI + (i / (n - 1)) * Math.PI;
    const r = (0.72 + rng() * 0.4) * 12 * s;
    pts.push([p.x + Math.cos(a) * r, p.y - 2 + Math.sin(a) * r * 0.95]);
  }
  ctx.fillStyle = '#77736f';
  ctx.beginPath();
  ctx.moveTo(p.x - 12 * s, p.y);
  for (const q of pts) ctx.lineTo(q[0], q[1]);
  ctx.lineTo(p.x + 12 * s, p.y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(168, 164, 152, 0.75)';
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  ctx.lineTo(pts[1][0], pts[1][1]);
  ctx.lineTo(pts[2][0] - 2 * s, pts[2][1] + 3 * s);
  ctx.lineTo(pts[3][0] + 1 * s, pts[3][1] + 5 * s);
  ctx.lineTo(pts[4][0] + 3 * s, pts[4][1] + 6 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(40, 42, 48, 0.35)';
  ctx.beginPath();
  ctx.ellipse(p.x + 3 * s, p.y - 2, 10 * s, 3.4 * s, 0, 0, TAU);
  ctx.fill();
}

function drawBush(ctx, p, env) {
  const s = p.s;
  shadowEllipse(ctx, p.x, p.y, 10 * s, 3.8 * s, env, 0.8);
  ctx.fillStyle = '#33503a';
  ctx.beginPath();
  ctx.arc(p.x - 5 * s, p.y - 6 * s, 6.5 * s, 0, TAU);
  ctx.arc(p.x + 5 * s, p.y - 5 * s, 6 * s, 0, TAU);
  ctx.arc(p.x, p.y - 9 * s, 7 * s, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(104, 132, 84, 0.75)';
  ctx.beginPath();
  ctx.arc(p.x - 3 * s - env.shadow.dx * 14, p.y - 10 * s - env.shadow.dy * 10, 4.2 * s, 0, TAU);
  ctx.fill();
  if (p.berry) {
    ctx.fillStyle = '#d65f4c';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(p.x + (i - 1) * 4 * s + 1, p.y - (7 + (i % 2) * 3) * s, 1.5 * s, 0, TAU);
      ctx.fill();
    }
  }
}

function drawReed(ctx, p, time) {
  const s = p.s;
  const sway = Math.sin(time * 1.4 + p.ph) * 5;
  ctx.strokeStyle = '#6d7d4c';
  ctx.lineCap = 'round';
  ctx.lineWidth = 1.6;
  const rng = makeRng(p.v + 3);
  for (let i = 0; i < 6; i++) {
    const bx = p.x + (i - 2.5) * 2.6 * s;
    const h = (16 + rng() * 14) * s;
    ctx.beginPath();
    ctx.moveTo(bx, p.y);
    ctx.quadraticCurveTo(bx + sway * 0.3, p.y - h * 0.6, bx + sway * (0.6 + rng() * 0.5), p.y - h);
    ctx.stroke();
    if (i % 2 === 0) {
      ctx.fillStyle = '#5b4632';
      ctx.beginPath();
      ctx.ellipse(bx + sway * 0.7, p.y - h - 1, 1.7, 4.2, 0, 0, TAU);
      ctx.fill();
    }
  }
}

function drawPost(ctx, p, env, time) {
  // wooden post with an iron arm and a hanging lantern
  shadowEllipse(ctx, p.x, p.y, 5, 2.4, env, 0.9);
  ctx.fillStyle = '#4d3a29';
  ctx.fillRect(p.x - 2.2, p.y - 44, 4.4, 44);
  ctx.fillStyle = 'rgba(122, 96, 66, 0.7)';
  ctx.fillRect(p.x - 2.2, p.y - 44, 1.5, 44);
  ctx.fillStyle = '#2c2a2c';
  ctx.fillRect(p.x - 1.6, p.y - 46, 15, 2.4);
  // hook + lantern
  const lx = p.x + 11, ly = p.y - 44;
  ctx.strokeStyle = '#2c2a2c';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(lx, ly);
  ctx.lineTo(lx, ly + 5);
  ctx.stroke();
  ctx.fillStyle = '#3b3027';
  ctx.fillRect(lx - 4.5, ly + 5, 9, 2.5);
  ctx.beginPath();
  ctx.moveTo(lx - 4, ly + 7.5);
  ctx.lineTo(lx + 4, ly + 7.5);
  ctx.lineTo(lx + 3, ly + 16);
  ctx.lineTo(lx - 3, ly + 16);
  ctx.closePath();
  if (p.lit) {
    const fl = 0.85 + 0.15 * Math.sin(time * 9 + p.flicker * 20);
    ctx.fillStyle = `rgba(255, 218, 140, ${fl.toFixed(2)})`;
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 246, 214, 0.9)';
    ctx.beginPath();
    ctx.ellipse(lx, ly + 12, 1.6, 3, 0, 0, TAU);
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(86, 96, 106, 0.85)';
    ctx.fill();
  }
  ctx.fillStyle = '#3b3027';
  ctx.fillRect(lx - 3.5, ly + 16, 7, 2);
}

/** Post light spec for the lighting pass (world coords). */
export function postLight(p) {
  return { x: p.x + 11, y: p.y - 33, r: 150, a: 0.72, c: [255, 196, 112], flicker: 0.3 + p.flicker, reflect: true };
}

export { LAKE };