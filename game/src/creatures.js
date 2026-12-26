// The mist wolves of the moor. They come out after dark (and in fog), hunt the postie by
// scent, keep clear of camp fires, and cannot catch a sled that is running with the wind.

import { WOLF, WORLD_W, WORLD_H, DAY_LENGTH_SEC, DAY_START_HOUR } from './config.js';
import { SITES } from './worlddata.js';
import { clamp, makeRng } from './noise.js';

const rng = makeRng(99173);

export function hourOf(state) {
  return (DAY_START_HOUR + (state.time / DAY_LENGTH_SEC) * 24) % 24;
}

export function isNightHour(hour) {
  return hour >= WOLF.nightStartHour || hour < WOLF.nightEndHour;
}

function nightDepth(hour) {
  if (!isNightHour(hour)) return 0;
  const since = hour >= WOLF.nightStartHour ? hour - WOLF.nightStartHour : hour + 24 - WOLF.nightStartHour;
  return clamp(since / 4, 0, 1);
}

function nearCampFire(world, x, y) {
  for (const site of SITES) {
    if (site.kind === 'camp' && Math.hypot(site.x - x, site.y - y) < 210) return true;
  }
  return false;
}

function spawnWolf(state, world) {
  const p = state.player;
  for (let attempt = 0; attempt < 14; attempt++) {
    const a = rng() * Math.PI * 2;
    const d = 470 + rng() * 170;
    const x = p.x + Math.cos(a) * d;
    const y = p.y + Math.sin(a) * d;
    if (x < 40 || y < 40 || x > WORLD_W - 40 || y > WORLD_H - 40) continue;
    if (!world.canStand(x, y, false) || nearCampFire(world, x, y)) continue;
    state.wolves.push({ x, y, vx: 0, vy: 0, mode: 'prowl', wander: rng() * 6, howl: 0 });
    return;
  }
}

export function updateWolves(state, world, dt) {
  const p = state.player;
  const hour = hourOf(state);
  const fog = state.weather.kind === 'fog';
  const want = isNightHour(hour) ? Math.min(WOLF.packMax, 1 + Math.floor(nightDepth(hour) * 3)) : fog ? 1 : 0;

  state.wolfClock -= dt;
  if (state.wolfClock <= 0) {
    state.wolfClock = 2.5;
    if (state.wolves.length < want) spawnWolf(state, world);
  }

  const speed = Math.hypot(p.vx, p.vy);
  for (let i = state.wolves.length - 1; i >= 0; i--) {
    const w = state.wolves[i];
    const dx = p.x - w.x;
    const dy = p.y - w.y;
    const d = Math.hypot(dx, dy) || 1;
    const safe = nearCampFire(world, p.x, p.y);

    if (want === 0) w.mode = 'flee';
    else if (safe) w.mode = 'flee';
    else if (d < WOLF.senseRange) w.mode = 'hunt';
    else w.mode = 'prowl';

    let tx = 0;
    let ty = 0;
    let top = 60;
    if (w.mode === 'hunt') {
      tx = dx / d;
      ty = dy / d;
      top = WOLF.speed;
    } else if (w.mode === 'flee') {
      tx = -dx / d;
      ty = -dy / d;
      top = WOLF.speed * 1.05;
    } else {
      w.wander += dt * 0.9;
      tx = Math.cos(w.wander);
      ty = Math.sin(w.wander * 0.7);
      top = 46;
    }

    w.vx += (tx * top - w.vx) * Math.min(1, dt * 3.2);
    w.vy += (ty * top - w.vy) * Math.min(1, dt * 3.2);
    const nx = w.x + w.vx * dt;
    const ny = w.y + w.vy * dt;
    if (world.canStand(nx, ny, false)) {
      w.x = nx;
      w.y = ny;
    } else {
      w.vx = -w.vx * 0.5;
      w.vy = -w.vy * 0.5;
      w.wander += 1.3;
    }

    if (w.mode === 'hunt' && d < WOLF.catchRange && !(p.onSled && speed > 150)) {
      state.fx.caught(w.x, w.y);
      state.wolves.splice(i, 1);
      continue;
    }
    if ((w.mode === 'flee' && d > 700) || d > 1300) state.wolves.splice(i, 1);
  }
}
