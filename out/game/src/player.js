// The lamplighter on foot and in the skiff: movement with weight, lantern oil and warmth,
// flare, waking waystones, boarding, pickups, breadcrumbs and the fog-of-war memory.

import { PLAYER, BOAT, STEP } from './config.js';
import { clamp, lerpAngle, TAU } from './rng.js';
import {
  walkable, boatable, nearestLand, lanternRadius, oilMax, flareRadius,
  setWaystoneLit, litCount, nearestUnlit, START, BOY,
} from './world.js';

const _x = { v: 0 };

function footstepPuff(g, x, y) {
  g.parts.push({ kind: 'puff', x, y, vx: (Math.random() - 0.5) * 16, vy: (Math.random() - 0.5) * 10 - 4, life: 0.55, max: 0.55, r: 5 + Math.random() * 3 });
}

function splash(g, x, y, n = 3, spread = 1) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU;
    g.parts.push({
      kind: 'splash', x: x + Math.cos(a) * 6, y: y + Math.sin(a) * 4,
      vx: Math.cos(a) * (20 + Math.random() * 22) * spread, vy: Math.sin(a) * (12 + Math.random() * 10) * spread - 6,
      life: 0.5 + Math.random() * 0.25, max: 0.75, r: 1.6 + Math.random() * 1.6,
    });
  }
  g.ripples.push({ x, y, r: 8, life: 0.9, max: 0.9, a: 0.5 });
}

export function boardBoat(g) {
  const p = g.player;
  p.onBoat = true;
  p.x = g.boat.x;
  p.y = g.boat.y;
  p.vx = 0; p.vy = 0;
  splash(g, g.boat.x, g.boat.y + 4, 4);
  g.toasts.push({ text: 'Skiff loosed \u2014 row with WASD, step ashore with E', life: 3.4, tone: 'calm' });
}

export function leaveBoat(g) {
  const land = nearestLand(g.world, g.boat.x, g.boat.y, 96);
  if (!land) return false;
  const p = g.player;
  p.onBoat = false;
  p.x = land.x; p.y = land.y;
  p.vx = 0; p.vy = 0;
  splash(g, g.boat.x, g.boat.y + 4, 3);
  return true;
}

export function wakeWaystone(g, idx) {
  const world = g.world;
  const w = world.waystones[idx];
  if (w.lit) return;
  setWaystoneLit(world, idx, true);
  w.pulse = 1;
  const p = g.player;
  p.oil = Math.min(oilMax(p), p.oil + 26);
  p.warmth = Math.min(PLAYER.warmthMax, p.warmth + 40);
  g.toasts.push({ text: `Waystone woken \u2014 ${w.name}`, life: 4.2, tone: 'gold', big: true });
  const n = litCount(world);
  if (n < 7) {
    const next = nextHint(g);
    if (next) g.toasts.push({ text: next, life: 4.6, tone: 'calm' });
  }
  g.parts.push({ kind: 'ring', x: w.x, y: w.y, life: 1.5, max: 1.5, r: 200 });
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * TAU;
    g.parts.push({
      kind: 'ember', x: w.x + Math.cos(a) * 8, y: w.y - 10 + Math.sin(a) * 8,
      vx: Math.cos(a) * (18 + Math.random() * 40), vy: -30 - Math.random() * 70,
      life: 1.2 + Math.random() * 1.1, max: 2.2, r: 1.6 + Math.random() * 2.2,
    });
  }
  return n;
}

export function nextHint(g) {
  const p = g.player;
  const near = nearestUnlit(g.world, p.x, p.y);
  return near ? `Nearest dark stone: ${near.w.name}` : null;
}

/** Advance the lantern and boat; `input` holds held keys, `press` holds edge-triggered ones. */
export function updatePlayer(g, dt, input, env, press) {
  const p = g.player;
  const world = g.world;
  const boat = g.boat;
  p.flareCd = Math.max(0, p.flareCd - dt);
  p.hurtCd = Math.max(0, p.hurtCd - dt);
  p.flareAnim = Math.max(0, p.flareAnim - dt * 2.2);
  g.hurtFlash = Math.max(0, g.hurtFlash - dt * 1.8);
  g.flareFlash = Math.max(0, g.flareFlash - dt * 2.4);

  let dx = input.mx, dy = input.my;
  const len = Math.hypot(dx, dy);
  if (len > 1) { dx /= len; dy /= len; }

  if (!p.onBoat) {
    // ---- on foot
    const wantHasten = input.hasten && len > 0.1;
    if (wantHasten && p.hasten !== true) g.stats.peakHasten = true;
    p.hasten = wantHasten;
    const top = wantHasten && p.oil > 0.5 ? PLAYER.hasten : PLAYER.walk;
    const tx = dx * top, ty = dy * top;
    const accel = PLAYER.accel * dt;
    const dvx = tx - p.vx, dvy = ty - p.vy;
    const dl = Math.hypot(dvx, dvy);
    if (dl > 0.001) {
      const k = Math.min(1, (len > 0.1 ? accel : PLAYER.friction * dt) / dl);
      p.vx += dvx * k;
      p.vy += dvy * k;
    }
    const nx = p.x + p.vx * dt;
    if (walkable(world, nx, p.y)) p.x = nx; else p.vx *= -0.15;
    const ny = p.y + p.vy * dt;
    if (walkable(world, p.x, ny)) p.y = ny; else p.vy *= -0.15;

    const speed = Math.hypot(p.vx, p.vy);
    p.speedNow = speed;
    p.moving = speed > 12;
    if (p.moving) {
      const ax = Math.abs(p.vx), ay = Math.abs(p.vy);
      if (ax > ay * 1.08) p.facing = p.vx > 0 ? 'right' : 'left';
      else if (ay > ax * 1.08) p.facing = p.vy > 0 ? 'down' : 'up';
      else if (len > 0.1) p.facing = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      const prev = p.walkPhase;
      p.walkPhase += speed * dt * 0.052;
      if (Math.floor(prev) !== Math.floor(p.walkPhase)) {
        g.stats.steps += 1;
        footstepPuff(g, p.x, p.y + 2);
        if (g.onStep) g.onStep();
      }
    }
    // lantern oil burns while the dark is out
    const dark = env.dark;
    if (dark > 0.2) {
      let drain = PLAYER.oilDrain * (0.35 + dark * 0.85);
      if (wantHasten) drain += PLAYER.oilHastenDrain;
      p.oil = Math.max(0, p.oil - drain * dt);
    }
    // warmth mends near woken waystones and at home; leaks in deep dark
    const nearLight = litAura(world, p.x, p.y);
    if (nearLight > 0) p.warmth = Math.min(PLAYER.warmthMax, p.warmth + PLAYER.warmthRegen * nearLight * dt);
    else if (dark > 0.62 && p.oil <= 0.5) p.warmth = Math.max(0, p.warmth - PLAYER.warmthDarkDrain * dt);
    else if (dark > 0.62) p.warmth = Math.max(0, p.warmth - 0.9 * dt);
    else p.warmth = Math.min(PLAYER.warmthMax, p.warmth + 1.2 * dt);
  } else {
    // ---- in the skiff: lighter, slower to turn, carries its own wake
    const top = BOAT.speed;
    const tx = dx * top, ty = dy * top;
    const rate = (len > 0.1 ? BOAT.accel : BOAT.drag * 60) * dt;
    const dvx = tx - boat.vx, dvy = ty - boat.vy;
    const dl = Math.hypot(dvx, dvy);
    if (dl > 0.001) {
      const k = Math.min(1, rate / dl);
      boat.vx += dvx * k;
      boat.vy += dvy * k;
    }
    const nx = boat.x + boat.vx * dt;
    if (boatable(world, nx, boat.y)) boat.x = nx; else boat.vx *= -0.1;
    const ny = boat.y + boat.vy * dt;
    if (boatable(world, boat.x, ny)) boat.y = ny; else boat.vy *= -0.1;
    const speed = Math.hypot(boat.vx, boat.vy);
    p.x = boat.x; p.y = boat.y - 4;
    p.vx = boat.vx; p.vy = boat.vy;
    p.speedNow = speed;
    p.moving = speed > 8;
    if (speed > 10) boat.angle = lerpAngle(boat.angle, Math.atan2(boat.vy, boat.vx), Math.min(1, dt * 3.4));
    if (speed > 6) {
      const prev = boat.rowPhase;
      boat.rowPhase += speed * dt * 0.05;
      if (Math.floor(prev) !== Math.floor(boat.rowPhase)) {
        g.stats.steps += 1;
        splash(g, boat.x - Math.cos(boat.angle) * 22, boat.y - Math.sin(boat.angle) * 22 + 4, 2);
        if (g.onStep) g.onStep();
      }
    }
    p.oil = Math.max(0, p.oil - BOAT.oilDrain * (0.3 + env.dark * 0.8) * dt);
    p.warmth = Math.min(PLAYER.warmthMax, p.warmth + 0.8 * dt);
  }

  // ---- flare
  if (press && press.flare && p.flareCd <= 0 && p.oil >= PLAYER.flareCost) {
    p.oil -= PLAYER.flareCost;
    p.flareCd = PLAYER.flareCooldown;
    p.flareAnim = 1;
    g.flareFlash = 1;
    g.parts.push({ kind: 'ring', x: p.x, y: p.y - 12, life: 0.75, max: 0.75, r: flareRadius(p), hot: true });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      g.parts.push({
        kind: 'ember', x: p.x + Math.cos(a) * 14, y: p.y - 12 + Math.sin(a) * 10,
        vx: Math.cos(a) * 180, vy: Math.sin(a) * 140, life: 0.6, max: 0.6, r: 2.4,
      });
    }
    if (g.onFlare) g.onFlare();
  }

  // ---- adjacent pickups and interaction prompt
  collectNearby(g);
  g.prompt = computePrompt(g);

  if (press && press.interact) {
    doInteract(g);
  }

  // ---- breadcrumbs + explored cells (every few frames worth of movement)
  const lastTrail = g.trail[g.trail.length - 1];
  if (!lastTrail || Math.hypot(p.x - lastTrail[0], p.y - lastTrail[1]) > 34) {
    g.trail.push([Math.round(p.x), Math.round(p.y)]);
    if (g.trail.length > 900) g.trail.splice(0, g.trail.length - 900);
  }
  markVisited(g, p.x, p.y);
}

function litAura(world, x, y) {
  let k = 0;
  for (const w of world.waystones) {
    if (!w.lit) continue;
    const d = Math.hypot(x - w.x, y - w.y);
    if (d < 270) k = Math.max(k, 1 - d / 270);
  }
  if (Math.hypot(x - 855, y - 3140) < 240) k = Math.max(k, 0.8);
  return k;
}

function collectNearby(g) {
  const p = g.player;
  const world = g.world;
  for (let i = 0; i < world.moths.length; i++) {
    const m = world.moths[i];
    if (m.got) continue;
    const d = Math.hypot(p.x - m.x, p.y - (m.y - 8));
    if (d < 30) {
      m.got = true;
      g.stats.moths += 1;
      const lvl = Math.min(5, 1 + Math.floor(g.stats.moths / 3));
      const gained = lvl > p.lanternLevel;
      if (gained) {
        p.lanternLevel = lvl;
        p.oil = Math.min(oilMax(p), p.oil + 20);
        g.toasts.push({ text: `Lantern deepened \u00b7 Level ${lvl}`, life: 3.6, tone: 'gold', big: true });
      } else {
        g.toasts.push({ text: `Glow-moth followed you \u00b7 ${g.stats.moths} of ${world.moths.length}`, life: 3.0, tone: 'calm' });
      }
      g.parts.push({ kind: 'ring', x: m.x, y: m.y - 8, life: 0.7, max: 0.7, r: 60, cold: true });
      for (let k = 0; k < 8; k++) {
        const a = Math.random() * TAU;
        g.parts.push({ kind: 'mote', x: m.x, y: m.y - 8, vx: Math.cos(a) * 40, vy: Math.sin(a) * 30 - 20, life: 0.8, max: 0.8, r: 1.8 });
      }
      if (g.onPickup) g.onPickup('moth');
    }
  }
  for (let i = 0; i < world.blooms.length; i++) {
    const b = world.blooms[i];
    if (b.got) continue;
    if (Math.hypot(p.x - b.x, p.y - b.y) < 26 && p.oil < oilMax(p) - 1) {
      b.got = true;
      b.regrow = 150; // seconds until the lily opens again
      const add = Math.min(PLAYER.bloomOil, oilMax(p) - p.oil);
      p.oil += add;
      g.stats.oilCollected += add;
      g.toasts.push({ text: `Lantern-lily dew \u00b7 +${Math.round(add)} oil`, life: 2.4, tone: 'calm' });
      g.parts.push({ kind: 'ring', x: b.x, y: b.y - 4, life: 0.6, max: 0.6, r: 44, hot: true });
      if (g.onPickup) g.onPickup('oil');
    }
  }
}

/** What pressing E would do right now, or null. */
export function computePrompt(g) {
  const p = g.player;
  const world = g.world;
  if (p.onBoat) {
    const near = nearestLand(world, g.boat.x, g.boat.y, 58);
    return near ? { kind: 'land', text: 'Step ashore' } : { kind: 'row', text: '' };
  }
  for (const n of world.npcs) {
    if (Math.hypot(p.x - n.x, p.y - (n.y + 8)) < 50) return { kind: 'npc', text: `Speak with ${n.name}`, npc: n };
  }
  for (let i = 0; i < world.waystones.length; i++) {
    const w = world.waystones[i];
    if (!w.lit && Math.hypot(p.x - w.x, p.y - (w.y + 6)) < 68) return { kind: 'waystone', text: `Wake the waystone \u00b7 ${w.name}`, idx: i };
  }
  if (Math.hypot(p.x - g.boat.x, p.y - (g.boat.y + 6)) < BOAT.boardR) return { kind: 'boat', text: 'Step into the skiff' };
  for (const pr of world.props.props) {
    if (pr.kind !== 'post' || pr.lit) continue;
    if (Math.hypot(p.x - pr.x, p.y - pr.y) < 42) return { kind: 'post', text: p.oil >= PLAYER.postOil ? 'Light the road lantern (-3 oil)' : 'Lantern needs oil', prop: pr };
  }
  return null;
}

export function doInteract(g) {
  const p = g.player;
  const world = g.world;
  const prompt = g.prompt;
  if (!prompt) return;
  if (prompt.kind === 'npc') {
    g.dialogue = { npc: prompt.npc, line: 0 };
    g.npcMet[prompt.npc.id] = true;
    if (g.onTalk) g.onTalk();
  } else if (prompt.kind === 'waystone') {
    wakeWaystone(g, prompt.idx);
  } else if (prompt.kind === 'boat') {
    boardBoat(g);
  } else if (prompt.kind === 'land') {
    leaveBoat(g);
  } else if (prompt.kind === 'post') {
    if (p.oil >= PLAYER.postOil) {
      p.oil -= PLAYER.postOil;
      prompt.prop.lit = true;
      g.parts.push({ kind: 'ring', x: prompt.prop.x + 11, y: prompt.prop.y - 36, life: 0.6, max: 0.6, r: 70 });
      if (g.onPickup) g.onPickup('post');
    } else {
      g.toasts.push({ text: 'Not enough oil to light that lantern', life: 2.2, tone: 'calm' });
    }
  }
}

export function markVisited(g, x, y) {
  const cols = Math.ceil(5200 / 80);
  const rows = Math.ceil(3800 / 80);
  const cx = Math.floor(x / 80), cy = Math.floor(y / 80);
  for (let oy = -2; oy <= 2; oy++) {
    for (let ox = -2; ox <= 2; ox++) {
      if (ox * ox + oy * oy > 6) continue;
      const ix = cx + ox, iy = cy + oy;
      if (ix < 0 || iy < 0 || ix >= cols || iy >= rows) continue;
      g.visited[iy * cols + ix] = 1;
    }
  }
}

/** Regrow lilies, pulse rings, and the slow collapse/respawn when warmth runs out. */
export function updatePlayerAmbient(g, dt) {
  const p = g.player;
  for (const b of g.world.blooms) {
    if (b.got) {
      b.regrow -= dt;
      if (b.regrow <= 0) b.got = false;
    }
  }
  if (p.warmth <= 0 && !p.collapsing) {
    p.collapsing = true;
    // wake at the last woken waystone (or at home if none)
    const world = g.world;
    let target = { x: START.x, y: START.y, name: 'the Marrow Lamp' };
    for (let i = world.waystones.length - 1; i >= 0; i--) {
      const w = world.waystones[i];
      if (w.lit) { target = { x: w.x + 46, y: w.y + 26, name: w.name }; break; }
    }
    p.x = target.x; p.y = target.y;
    p.vx = 0; p.vy = 0;
    p.onBoat = false;
    p.warmth = 58;
    p.oil = Math.max(0, p.oil - 18);
    p.collapsing = false;
    p.hurtCd = 2;
    g.hurtFlash = 1;
    g.toasts.push({ text: `The Gloam took your light \u2014 you wake at ${target.name}`, life: 4.2, tone: 'rose', big: true });
    if (g.onCollapse) g.onCollapse();
  }
}

export { STEP, BOY, lanternRadius, oilMax, flareRadius };