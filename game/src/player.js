// The postie on foot and on the wind-sled: acceleration that has weight, stamina, the rules
// of where a sled may go, and the small events (footsteps, dust, bumps) the rest of the game
// listens to through state.fx.

import { PLAYER, SLED } from './config.js';
import { clamp } from './noise.js';
import { sledBlockedReason } from './world.js';

export function createPlayer(x, y) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    facing: 0,
    stamina: PLAYER.staminaMax,
    staminaMax: PLAYER.staminaMax,
    onSled: false,
    exhausted: false,
    sprinting: false,
    moving: false,
    stepClock: 0,
    anim: 0,
    bumpClock: 0,
    blockToastClock: 0,
  };
}

export function sledLevel(state) {
  return clamp(1 + Math.floor(state.feathersTaken / PLAYER.featherStep), 1, PLAYER.sledLevelMax);
}

export function sledSpeedBonus(state) {
  return 1 + (sledLevel(state) - 1) * 0.07;
}

function approachVec(vx, vy, tx, ty, maxDelta) {
  const dx = tx - vx;
  const dy = ty - vy;
  const d = Math.hypot(dx, dy);
  if (d <= maxDelta || d === 0) return [tx, ty];
  const s = maxDelta / d;
  return [vx + dx * s, vy + dy * s];
}

export function updatePlayer(state, world, input, dt) {
  const p = state.player;
  let mx = input.moveX;
  let my = input.moveY;
  const len = Math.hypot(mx, my);
  if (len > 1) {
    mx /= len;
    my /= len;
  }
  const moving = len > 0.05;
  p.moving = moving;
  if (moving) p.facing = Math.atan2(my, mx);

  const surface = world.speedFactor(p.x, p.y, p.onSled);
  let target = 0;
  p.sprinting = false;

  if (p.onSled) {
    const wind = state.weather.wind;
    const align = Math.cos(p.facing - wind.angle);
    const windFactor = 1 + 0.32 * align * wind.strength;
    const g = world.terrain.gradientAt(p.x, p.y);
    const climb = (g.gx * Math.cos(p.facing) + g.gy * Math.sin(p.facing)) * 100;
    const slopeFactor = climb > 0 ? 1 - clamp(climb * PLAYER.sledUphillPenalty, 0, 0.6) : 1 + clamp(-climb * 0.5, 0, 0.22);
    target = PLAYER.sledSpeed * sledSpeedBonus(state) * surface * windFactor * slopeFactor;
  } else {
    p.sprinting = moving && input.sprint && !p.exhausted && p.stamina > 0;
    target = (p.sprinting ? PLAYER.sprintSpeed : PLAYER.walkSpeed) * surface;
  }

  const accelRate = p.onSled ? (moving ? PLAYER.sledAccel : PLAYER.sledAccel * 0.45) : PLAYER.accel;
  const accel = accelRate * dt;
  [p.vx, p.vy] = approachVec(p.vx, p.vy, mx * target, my * target, accel);

  const radius = p.onSled ? SLED.radius : PLAYER.radius;
  const fromX = p.x;
  const fromY = p.y;
  const nx = p.x + p.vx * dt;
  const ny = p.y + p.vy * dt;
  let bumped = false;
  let blockedAt = null;
  if (world.canStand(nx, p.y, p.onSled)) p.x = nx;
  else {
    p.vx = 0;
    bumped = moving;
    if (p.onSled && moving) blockedAt = { x: nx, y: p.y };
  }
  if (world.canStand(p.x, ny, p.onSled)) p.y = ny;
  else {
    p.vy = 0;
    bumped = bumped || moving;
    if (p.onSled && moving && !blockedAt) blockedAt = { x: p.x, y: ny };
  }
  const probe = { x: p.x, y: p.y };
  if (world.resolveSolid(probe, radius)) {
    const pushX = probe.x - p.x;
    const pushY = probe.y - p.y;
    const pushLen = Math.hypot(pushX, pushY);
    if (pushLen > 0.001) {
      const nxPush = pushX / pushLen;
      const nyPush = pushY / pushLen;
      const into = p.vx * nxPush + p.vy * nyPush;
      if (into < 0) {
        if (-into > 75) bumped = true;
        p.vx -= into * nxPush;
        p.vy -= into * nyPush;
      }
    }
    if (world.canStand(probe.x, probe.y, p.onSled)) {
      p.x = probe.x;
      p.y = probe.y;
    } else {
      p.x = fromX;
      p.y = fromY;
      p.vx = 0;
      p.vy = 0;
      if (moving) bumped = true;
    }
  }

  const moved = Math.hypot(p.x - fromX, p.y - fromY);
  state.stats.distance += moved;
  p.anim += moved * (p.onSled ? 0.02 : 0.11);
  p.stepClock += moved;
  if (p.stepClock > (p.onSled ? 46 : 30)) {
    p.stepClock = 0;
    state.fx.step(p.x, p.y, world.surfaceAt(p.x, p.y), p.onSled);
  }
  p.bumpClock = Math.max(0, p.bumpClock - dt);
  if (bumped && p.bumpClock === 0) {
    p.bumpClock = 0.5;
    state.fx.bump(p.x, p.y, p.onSled);
  }
  p.blockToastClock = Math.max(0, (p.blockToastClock || 0) - dt);
  if (blockedAt && p.blockToastClock === 0) {
    const reason = sledBlockedReason(world, blockedAt.x, blockedAt.y);
    if (reason && reason !== 'Water') {
      p.blockToastClock = 2.6;
      state.fx.toast(`${reason} — press E to step off`);
    }
  }

  if (p.sprinting) {
    p.stamina -= PLAYER.sprintDrain * dt;
    if (p.stamina <= 0) {
      p.stamina = 0;
      p.exhausted = true;
      state.fx.toast('Out of breath');
    }
  } else {
    p.stamina = Math.min(p.staminaMax, p.stamina + PLAYER.staminaRegen * (p.onSled ? 1.6 : 1) * dt);
    if (p.exhausted && p.stamina > 30) p.exhausted = false;
  }

  if (p.onSled) {
    state.sled.x = p.x;
    state.sled.y = p.y;
    state.sled.heading = p.facing;
  }
  world.reveal(p.x, p.y, p.onSled ? 300 : 230);
  world.markTrail(p.x, p.y);
}

export function mountSled(state) {
  const p = state.player;
  if (p.onSled) return false;
  p.onSled = true;
  p.x = state.sled.x;
  p.y = state.sled.y;
  p.facing = state.sled.heading;
  p.vx *= 0.4;
  p.vy *= 0.4;
  state.sled.parked = false;
  state.fx.toast('On the sled — the wind is with you when it blows your way');
  return true;
}

function isClearSpot(world, x, y, onSled, radius) {
  if (!world.canStand(x, y, onSled)) return false;
  const probe = { x, y };
  return !world.resolveSolid(probe, radius);
}

export function dismountSled(state, world) {
  const p = state.player;
  if (!p.onSled) return false;
  const spots = [
    [0, 1],
    [1, 0],
    [-1, 0],
    [0, -1],
    [0.7, 0.7],
    [-0.7, 0.7],
    [0.7, -0.7],
    [-0.7, -0.7],
  ];
  for (const [sx, sy] of spots) {
    const x = p.x + sx * 30;
    const y = p.y + sy * 30;
    if (isClearSpot(world, x, y, false, PLAYER.radius)) {
      p.x = x;
      p.y = y;
      p.onSled = false;
      p.vx = 0;
      p.vy = 0;
      state.sled.parked = true;
      state.fx.toast('Sled parked — press Q to call it back');
      return true;
    }
  }
  if (world.canStand(p.x, p.y, false)) {
    p.onSled = false;
    p.vx = 0;
    p.vy = 0;
    state.sled.parked = true;
    state.fx.toast('Sled parked — press Q to call it back');
    return true;
  }
  state.fx.toast('No room to step off here');
  return false;
}

export function recallSled(state, world) {
  const p = state.player;
  if (p.onSled || state.sledCooldown > 0) return false;
  for (let i = 0; i < 16; i++) {
    const a = p.facing + Math.PI + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.4;
    const x = p.x + Math.cos(a) * 44;
    const y = p.y + Math.sin(a) * 44;
    if (isClearSpot(world, x, y, true, SLED.radius)) {
      state.sled.x = x;
      state.sled.y = y;
      state.sled.heading = a;
      state.sledCooldown = 2.5;
      state.fx.toast('The sled glides to your side');
      return true;
    }
  }
  state.fx.toast('The sled cannot reach you here');
  return false;
}
