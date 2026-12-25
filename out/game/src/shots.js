// Deterministic scene setups for the four showcase screenshots (URL: ?shot=cover|row|night|map).
// Every scene is built from the real world state — real waystones, trails, visited cells, gloam —
// and then rendered by the ordinary game loop, so the captures show exactly what a player sees.

import { envAt } from './lighting.js';
import { setWaystoneLit, nearestLand, walkable, lanternRadius, oilMax } from './world.js';
import { markVisited, computePrompt } from './player.js';
import { spawnGloam } from './gloam.js';
import { makeRng, TAU, clamp } from './rng.js';

export function shotNameFromUrl() {
  try {
    const q = new URLSearchParams(window.location.search);
    const s = q.get('shot');
    return s && ['cover', 'row', 'night', 'map'].includes(s) ? s : null;
  } catch (e) { return null; }
}

function visit(g, samples, every = 1) {
  for (let i = 0; i < samples.length; i += every) markVisited(g, samples[i].x, samples[i].y);
}

function trail(g, samples, every = 1) {
  for (let i = 0; i < samples.length; i += every) g.trail.push([Math.round(samples[i].x), Math.round(samples[i].y)]);
}

function litPostsAlong(g, samples, radius = 34) {
  const posts = g.world.props.props.filter((p) => p.kind === 'post');
  for (const pr of posts) {
    for (let i = 0; i < samples.length; i += 2) {
      if (Math.hypot(pr.x - samples[i].x, pr.y - samples[i].y) < radius) { pr.lit = true; break; }
    }
  }
}

function indexNear(samples, x, y) {
  let bi = 0, bd = 1e9;
  for (let i = 0; i < samples.length; i++) {
    const d = Math.hypot(samples[i].x - x, samples[i].y - y);
    if (d < bd) { bd = d; bi = i; }
  }
  return bi;
}

function placeOnFoot(g, x, y, facing = 'up') {
  const w = g.world;
  let px = x, py = y;
  if (!walkable(w, px, py)) {
    const land = nearestLand(w, x, y, 70);
    if (land) { px = land.x; py = land.y; }
  }
  const p = g.player;
  p.onBoat = false;
  p.x = px; p.y = py; p.vx = 0; p.vy = 0; p.facing = facing; p.moving = false; p.hasten = false; p.speedNow = 0;
  g.cam.x = px; g.cam.y = py - 26;
  g.shotCam = { x: px, y: py - 26 };
}

function syncLantern(p) {
  p.oil = Math.min(oilMax(p), p.oil);
}

function lightWaystones(g, ids) {
  const world = g.world;
  for (const id of ids) {
    const i = world.waystones.findIndex((w) => w.id === id);
    if (i >= 0) { setWaystoneLit(world, i, true); world.waystones[i].pulse = 0; }
  }
}

function collectMoths(g, idxs) {
  let n = 0;
  for (const i of idxs) { if (g.world.moths[i]) { g.world.moths[i].got = true; n++; } }
  g.stats.moths = n;
  g.player.lanternLevel = Math.min(5, 1 + Math.floor(n / 3));
}

function collectBlooms(g, idxs) {
  for (const i of idxs) {
    const b = g.world.blooms[i];
    if (b) { b.got = true; b.regrow = 200; }
  }
}

/** Apply one of the four showcase scenes to a freshly created game. */
export function applyShot(g, name) {
  const w = g.world;
  const terr = w.terr;
  const ts = terr.trailSamples;
  const old = ts.oldRoad;
  g.screen = 'play';
  g.introT = 1;
  g.hintT = 0;
  g.dialogue = null;
  g.toasts = [];
  g.parts = [];
  g.ripples = [];
  g.gloam = [];
  g.trail = [];
  g.autoSaveT = 0;
  g.shotMode = name;

  if (name === 'cover') {
    // ---- Dusk on the Old Road: the opening minutes of a fresh journey
    g.clock = 17.48;
    lightWaystones(g, []);
    g.stats = { steps: 0, wisps: 0, playTime: 0, moths: 0, oilCollected: 0 };
    collectMoths(g, [0]);
    const upto = Math.round(old.length * 0.17);
    const front = old.slice(0, upto);
    visit(g, front, 2);
    trail(g, front, 2);
    // the first dark road lantern just past the Lamplighter's Yard
    const target = front[front.length - 1];
    let best = null, bd = 1e9;
    for (const pr of w.props.props) {
      if (pr.kind !== 'post' || pr.lit) continue;
      const d = Math.hypot(pr.x - target.x, pr.y - target.y);
      if (d < bd) { bd = d; best = pr; }
    }
    let px = target.x, py = target.y;
    if (best) {
      px = best.x - 10; py = best.y + 27;
      // prefer facing up toward the post
      const cands = [[best.x - 10, best.y + 27], [best.x + 8, best.y + 29], [best.x - 18, best.y + 22], [best.x, best.y + 30]];
      for (const [cx, cy] of cands) { if (walkable(w, cx, cy)) { px = cx; py = cy; break; } }
    }
    placeOnFoot(g, px, py, 'up');
    const p = g.player;
    p.oil = 82; p.warmth = 94; p.lanternLevel = 1;
    p.walkPhase = 0.22;
    g.stats.steps = 46;
    g.stats.playTime = 31;
    g.prompt = computePrompt(g);
    // a couple of fireflies already out at the edge of dusk
    g.fireflies = [{ x: p.x + 90, y: p.y - 60, ph: 0.3, vx: 0, vy: 0, life: 12 }, { x: p.x - 120, y: p.y - 90, ph: 2.1, vx: 0, vy: 0, life: 12 }];
    g.areaName = ''; g.areaT = 0;
    return;
  }

  if (name === 'row') {
    // ---- Rowing Hollowmere: sunset crossing toward the Hushed Isle
    g.clock = 18.08;
    lightWaystones(g, ['ford', 'windmill', 'bell']);
    collectMoths(g, [0, 1, 10]);
    collectBlooms(g, [0, 1, 20, 22]);
    const iFord = indexNear(old, 1288, 2440);
    const segOld = old.slice(0, iFord + 1);
    const ferry = ts.ferryRoad;
    visit(g, segOld, 2); visit(g, ferry, 2);
    trail(g, segOld, 2); trail(g, ferry, 1);
    litPostsAlong(g, segOld, 36); litPostsAlong(g, ferry, 36);
    // skiff out on the water, west of the isle, gliding east
    const boat = g.boat;
    boat.x = 2718; boat.y = 2912; boat.angle = 0.17; boat.rowPhase = 0.26;
    boat.vx = Math.cos(boat.angle) * 190; boat.vy = Math.sin(boat.angle) * 190;
    const p = g.player;
    p.onBoat = true; p.x = boat.x; p.y = boat.y - 4; p.facing = 'right';
    p.lanternLevel = 2; syncLantern(p); p.oil = 68; p.warmth = 88;
    p.flareCd = 0;
    // wake: the lamplighter rowed across from the ferry landing
    const bx = 2400, by = 2945;
    for (let k = 1; k <= 9; k++) {
      const tt = k / 10;
      const x = bx + (boat.x - bx) * tt, y = by + (boat.y - by) * tt;
      visit(g, [{ x, y }], 1);
      g.trail.push([Math.round(x), Math.round(y)]);
      g.ripples.push({ x: x + Math.sin(k * 2.1) * 16, y: y + 6 + Math.cos(k * 1.7) * 9, r: 12 + (9 - k) * 4.2, life: 0.5 + (k % 3) * 0.14, max: 1, a: 0.34 });
    }
    // splashes at the oars
    for (let i = 0; i < 8; i++) {
      const a = Math.random() * TAU;
      g.parts.push({ kind: 'splash', x: boat.x - Math.cos(boat.angle) * 12 + Math.sin(boat.angle) * (i % 2 ? 12 : -12), y: boat.y - Math.sin(boat.angle) * 12 - Math.cos(boat.angle) * (i % 2 ? 12 : -12) + 2, vx: Math.cos(a) * 16, vy: Math.sin(a) * 10 - 6, life: 0.45, max: 0.45, r: 1.4 + (i % 3) * 0.5 });
    }
    g.stats.steps = 1240; g.stats.playTime = 146;
    g.cam.x = boat.x + Math.cos(boat.angle) * 150; g.cam.y = boat.y + Math.sin(boat.angle) * 150 - 14;
    g.shotCam = { x: g.cam.x, y: g.cam.y };
    g.prompt = null; g.areaName = ''; g.areaT = 0;
    return;
  }

  if (name === 'night') {
    // ---- Night watch below Crow's Perch: the Gloam gathers around the woken stone
    g.clock = 21.65;
    lightWaystones(g, ['ford', 'windmill', 'abbey', 'perch']);
    collectMoths(g, [0, 1, 4, 5, 7, 11]);
    collectBlooms(g, [2, 3, 5, 11, 12, 13]);
    const iSpire = Math.max(2, indexNear(old, 2560, 1000));
    const segOld = old.slice(0, iSpire);
    const ridge = ts.ridgeSouth;
    const segRidge = ridge.slice(0, Math.round(ridge.length * 0.16));
    visit(g, segOld, 2); visit(g, segRidge, 1);
    trail(g, segOld, 2); trail(g, segRidge, 1);
    litPostsAlong(g, segOld, 36); litPostsAlong(g, segRidge, 36);
    const perch = w.waystones.find((x) => x.id === 'perch');
    perch.pulse = 0.32;
    // stand on the path southwest of the stone, lantern raised toward it
    let sx = 3646, sy = 862;
    if (!walkable(w, sx, sy)) { const l = nearestLand(w, 3646, 862, 90); if (l) { sx = l.x; sy = l.y; } }
    placeOnFoot(g, sx, sy, 'right');
    g.shotCam = { x: sx + 92, y: sy - 74 };
    g.cam.x = g.shotCam.x; g.cam.y = g.shotCam.y;
    const p = g.player;
    p.lanternLevel = 3; syncLantern(p); p.oil = 71; p.warmth = 76;
    p.walkPhase = 0.34;
    // gloam wisps creeping up the ridge road
    const env = envAt(g.clock);
    for (const [gx, gy] of [[3486, 780], [3544, 928], [3432, 866]]) {
      const wisp = spawnGloam(g, env, { x: gx, y: gy });
      if (wisp) {
        wisp.alpha = 0.96;
        const a = Math.atan2(p.y - gy, p.x - gx);
        wisp.vx = Math.cos(a) * 92; wisp.vy = Math.sin(a) * 92;
      }
    }
    // fireflies drifting around the lamplight
    const rng = makeRng(4242);
    g.fireflies = [];
    for (let i = 0; i < 16; i++) {
      const a = rng() * TAU, d = 90 + rng() * 300;
      g.fireflies.push({ x: sx + Math.cos(a) * d, y: sy + Math.sin(a) * d * 0.7, ph: rng() * TAU, vx: 0, vy: 0, life: 10 + rng() * 8 });
    }
    g.stats = { steps: 3860, wisps: 4, playTime: 372, moths: 6, oilCollected: 168 };
    g.toasts = [{ text: 'Waystone woken \u2014 Crow\u2019s Perch', life: 3.6, tone: 'gold', big: true }];
    g.prompt = null; g.areaName = ''; g.areaT = 0;
    return;
  }

  if (name === 'map') {
    // ---- The chart at 21:40: five of seven waystones burning, the road so far inked in
    g.clock = 21.7;
    lightWaystones(g, ['ford', 'windmill', 'abbey', 'perch', 'bell']);
    collectMoths(g, [0, 1, 4, 5, 7, 11]);
    collectBlooms(g, [0, 1, 2, 3, 4, 9, 11, 22]);
    const iFord = indexNear(old, 1288, 2440);
    const iWind = indexNear(old, 1362, 1650);
    const iAbbey = indexNear(old, 2250, 1140);
    const elder = ts.elderTrail;
    const ridge = ts.ridgeSouth;
    const walk = []
      .concat(old.slice(0, iWind + 1))
      .concat(elder)
      .concat(old.slice(iWind + 1, old.length))
      .concat(ridge);
    visit(g, walk, 1);
    trail(g, walk, 1);
    litPostsAlong(g, walk, 36);
    // the ground around the Drowned Bell & the lake's north shore was scouted while passing
    for (const [vx, vy] of [[3235, 2290], [3120, 2470], [3020, 2530], [3330, 2380], [3350, 2520], [3300, 2640], [3235, 2410]]) {
      visit(g, [{ x: vx, y: vy }], 1);
    }
    const bell = w.waystones.find((x) => x.id === 'bell');
    bell.pulse = 0.3;
    let bx = bell.x + 46, by = bell.y + 30;
    const l = nearestLand(w, bx, by, 60);
    if (l) { bx = l.x; by = l.y; }
    placeOnFoot(g, bx, by, 'down');
    const p = g.player;
    p.lanternLevel = 3; syncLantern(p); p.oil = 74; p.warmth = 84;
    g.stats = { steps: 3240, wisps: 3, playTime: 407, moths: 6, oilCollected: 176 };
    g.mapOpen = true; g.mapT = 1;
    g.prompt = null; g.areaName = ''; g.areaT = 0;
    g.shotCam = { x: bx, y: by };
    void iFord; void iAbbey; void clamp; void lanternRadius;
    return;
  }
}