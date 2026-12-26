// Sky, weather and light: the day's colour ramp, the wind that fills the sail, rain and fog,
// and the darkness pass that every fire and lantern pushes back.

import { VIEW_W, VIEW_H, PALETTE, STORM } from './config.js';
import { clamp, lerp, makeRng } from './noise.js';
import { dayFraction } from './quests.js';

const KEYS = [
  { h: 0, tint: [44, 56, 92], dark: 0.6 },
  { h: 4.5, tint: [56, 66, 102], dark: 0.56 },
  { h: 6, tint: [222, 158, 128], dark: 0.26 },
  { h: 8, tint: [255, 247, 232], dark: 0 },
  { h: 16, tint: [255, 244, 222], dark: 0 },
  { h: 18.5, tint: [244, 176, 116], dark: 0.16 },
  { h: 20.5, tint: [92, 88, 134], dark: 0.48 },
  { h: 24, tint: [44, 56, 92], dark: 0.6 },
];

const rng = makeRng(5150);

export function createWeather() {
  return {
    kind: 'clear',
    clock: 0,
    next: 55,
    wind: { angle: -0.6, strength: 0.35 },
  };
}

export function updateWeather(state, dt) {
  const w = state.weather;
  const storm = dayFraction(state) >= STORM.warningAt;
  w.clock += dt;
  w.wind.angle += Math.sin(state.time * 0.05) * 0.12 * dt;
  const target = storm ? 1 : w.kind === 'wind' ? 0.9 : w.kind === 'rain' ? 0.6 : w.kind === 'fog' ? 0.2 : 0.35;
  w.wind.strength = lerp(w.wind.strength, target, Math.min(1, dt * 0.6));
  if (storm) {
    w.kind = 'rain';
    return;
  }
  if (w.clock >= w.next) {
    w.clock = 0;
    w.next = 60 + rng() * 50;
    const roll = rng();
    w.kind = roll < 0.42 ? 'clear' : roll < 0.68 ? 'wind' : roll < 0.86 ? 'rain' : 'fog';
  }
}

export function ambientAt(hour, storm = 0) {
  let a = KEYS[0];
  let b = KEYS[KEYS.length - 1];
  for (let i = 0; i < KEYS.length - 1; i++) {
    if (hour >= KEYS[i].h && hour <= KEYS[i + 1].h) {
      a = KEYS[i];
      b = KEYS[i + 1];
      break;
    }
  }
  const t = b.h === a.h ? 0 : (hour - a.h) / (b.h - a.h);
  const tint = [lerp(a.tint[0], b.tint[0], t), lerp(a.tint[1], b.tint[1], t), lerp(a.tint[2], b.tint[2], t)];
  const grey = (tint[0] + tint[1] + tint[2]) / 3;
  for (let i = 0; i < 3; i++) tint[i] = lerp(tint[i], grey * 0.82, storm * 0.7);
  const dark = clamp(lerp(a.dark, b.dark, t) + storm * 0.22, 0, 0.72);
  return { tint, dark };
}

let lightLayer = null;

function ensureLayer() {
  if (!lightLayer) {
    lightLayer = document.createElement('canvas');
    lightLayer.width = VIEW_W;
    lightLayer.height = VIEW_H;
  }
  return lightLayer;
}

// lights: [{x, y, r, warm}] in world coordinates. Returns nothing; draws over ctx.
export function drawLightPass(ctx, state, camera, lights, time) {
  const hour = state.hour;
  const storm = clamp((dayFraction(state) - STORM.warningAt) / (1 - STORM.warningAt), 0, 1);
  const amb = ambientAt(hour, storm);

  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = `rgb(${amb.tint[0] | 0},${amb.tint[1] | 0},${amb.tint[2] | 0})`;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.restore();

  const fog = state.weather.kind === 'fog';
  const darkness = clamp(amb.dark + (fog ? 0.16 : 0), 0, 0.8);
  if (darkness <= 0.01 && !fog) return;

  const layer = ensureLayer();
  const lctx = layer.getContext('2d');
  lctx.clearRect(0, 0, VIEW_W, VIEW_H);
  lctx.globalCompositeOperation = 'source-over';
  lctx.fillStyle = fog ? `rgba(176,186,196,${0.34 + darkness * 0.4})` : `rgba(10,14,26,${darkness})`;
  lctx.fillRect(0, 0, VIEW_W, VIEW_H);
  lctx.globalCompositeOperation = 'destination-out';
  for (const light of lights) {
    const sx = light.x - camera.x;
    const sy = light.y - camera.y;
    if (sx < -light.r || sy < -light.r || sx > VIEW_W + light.r || sy > VIEW_H + light.r) continue;
    const flick = 1 + Math.sin(time * 7 + light.x) * 0.04;
    const grad = lctx.createRadialGradient(sx, sy, light.r * 0.12, sx, sy, light.r * flick);
    grad.addColorStop(0, 'rgba(0,0,0,0.95)');
    grad.addColorStop(0.6, 'rgba(0,0,0,0.45)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = grad;
    lctx.beginPath();
    lctx.arc(sx, sy, light.r * flick, 0, Math.PI * 2);
    lctx.fill();
  }
  lctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(layer, 0, 0);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const light of lights) {
    if (!light.warm) continue;
    const sx = light.x - camera.x;
    const sy = light.y - camera.y;
    if (sx < -light.r || sy < -light.r || sx > VIEW_W + light.r || sy > VIEW_H + light.r) continue;
    const grad = ctx.createRadialGradient(sx, sy, 2, sx, sy, light.r * 0.55);
    grad.addColorStop(0, 'rgba(240,150,70,0.22)');
    grad.addColorStop(1, 'rgba(240,150,70,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(sx, sy, light.r * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawWeather(ctx, state, camera, time) {
  const kind = state.weather.kind;
  if (kind === 'rain') {
    ctx.save();
    ctx.strokeStyle = 'rgba(210,226,236,0.42)';
    ctx.lineWidth = 1.3;
    const slant = Math.cos(state.weather.wind.angle) * 10;
    ctx.beginPath();
    for (let i = 0; i < 150; i++) {
      const sx = ((i * 197 + time * 420) % (VIEW_W + 200)) - 100;
      const sy = ((i * 131 + time * 900) % (VIEW_H + 60)) - 30;
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + slant, sy + 22);
    }
    ctx.stroke();
    ctx.restore();
  }
  if (kind === 'fog') {
    ctx.save();
    for (let i = 0; i < 7; i++) {
      const sx = ((i * 331 + time * 22) % (VIEW_W + 700)) - 350;
      const sy = (i * 173) % VIEW_H;
      const grad = ctx.createRadialGradient(sx, sy, 20, sx, sy, 320);
      grad.addColorStop(0, 'rgba(226,234,238,0.16)');
      grad.addColorStop(1, 'rgba(226,234,238,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(sx - 320, sy - 320, 640, 640);
    }
    ctx.restore();
  }
}

let finishCache = null;

function ensureFinish(ctx) {
  if (finishCache) return finishCache;
  const g = document.createElement('canvas'); g.width = g.height = 128;
  const gx = g.getContext('2d');
  for (let i = 0; i < 620; i++) {
    gx.fillStyle = i % 2 ? 'rgba(243,237,224,0.045)' : 'rgba(12,16,22,0.05)';
    gx.fillRect((i * 53) % 128, (i * 97 + (i >> 3) * 13) % 128, 1.5, 1.5);
  }
  const v = document.createElement('canvas'); v.width = VIEW_W; v.height = VIEW_H;
  const vx = v.getContext('2d');
  const vg = vx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.42, VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.72);
  vg.addColorStop(0, 'rgba(10,14,22,0)'); vg.addColorStop(1, 'rgba(10,14,22,0.42)');
  vx.fillStyle = vg; vx.fillRect(0, 0, VIEW_W, VIEW_H);
  finishCache = { pat: ctx.createPattern(g, 'repeat'), vig: v };
  return finishCache;
}

export function drawFinish(ctx, time) {
  const { pat, vig } = ensureFinish(ctx);
  ctx.drawImage(vig, 0, 0);
  if (!pat) return;
  const f = Math.floor(time * 10);
  ctx.save();
  ctx.translate((f * 37) % 128 - 128, (f * 61) % 128 - 128);
  ctx.fillStyle = pat;
  ctx.fillRect(0, 0, VIEW_W + 128, VIEW_H + 128);
  ctx.restore();
}
