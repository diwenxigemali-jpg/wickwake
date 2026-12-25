// Time of day, ambient washes, the darkness light-pass and the film finish (grain, vignette).
// The world is painted in daylight colours; this module decides how dusk, night and dawn sit on top.

import { ENV_KEYS, VIEW_W, VIEW_H } from './config.js';
import { clamp, lerp, makeRng } from './rng.js';

export function envAt(clock) {
  let h = ((clock % 24) + 24) % 24;
  let a = ENV_KEYS[0], b = ENV_KEYS[ENV_KEYS.length - 1];
  for (let i = 0; i < ENV_KEYS.length - 1; i++) {
    if (h >= ENV_KEYS[i].h && h <= ENV_KEYS[i + 1].h) { a = ENV_KEYS[i]; b = ENV_KEYS[i + 1]; break; }
  }
  const span = b.h - a.h || 1;
  const t = clamp((h - a.h) / span, 0, 1);
  const dark = lerp(a.dark, b.dark, t);
  const tint = [0, 1, 2, 3].map((i) => lerp(a.tint[i], b.tint[i], t));
  const glow = [0, 1, 2].map((i) => lerp(a.glow[i], b.glow[i], t));
  const shadow = [0, 1, 2].map((i) => lerp(a.shadow[i], b.shadow[i], t));
  const hours = Math.floor(h);
  const minutes = Math.floor((h - hours) * 60);
  let label = 'Night';
  if (h >= 5.2 && h < 7.0) label = 'Dawn';
  else if (h >= 7.0 && h < 16.5) label = 'Day';
  else if (h >= 16.5 && h < 19.6) label = 'Dusk';
  return {
    clock: h, hour: hours, minute: minutes, dark, tint, glow,
    shadow: { dx: shadow[0], dy: shadow[1], a: shadow[2] },
    isNight: dark > 0.5, label,
    timeText: `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`,
  };
}

/** Smooth blend used for the victory dawn sweep. */
export function blendEnv(a, b, t) {
  const e = t * t * (3 - 2 * t);
  return {
    hour: Math.floor(lerp(a.hour, b.hour, e)),
    minute: Math.floor(lerp(a.minute, b.minute, e)),
    dark: lerp(a.dark, b.dark, e),
    tint: a.tint.map((v, i) => lerp(v, b.tint[i], e)),
    glow: a.glow.map((v, i) => lerp(v, b.glow[i], e)),
    shadow: { dx: lerp(a.shadow.dx, b.shadow.dx, e), dy: lerp(a.shadow.dy, b.shadow.dy, e), a: lerp(a.shadow.a, b.shadow.a, e) },
    isNight: e < 0.5 ? a.isNight : b.isNight,
    label: t < 0.5 ? a.label : b.label,
    timeText: t < 0.5 ? a.timeText : b.timeText,
  };
}

let darkCanvas = null;
let darkCtx = null;
let grainTile = null;

function ensureBuffers() {
  if (!darkCanvas) {
    darkCanvas = document.createElement('canvas');
    darkCanvas.width = VIEW_W;
    darkCanvas.height = VIEW_H;
    darkCtx = darkCanvas.getContext('2d');
  }
  if (!grainTile) {
    grainTile = document.createElement('canvas');
    grainTile.width = 220;
    grainTile.height = 220;
    const g = grainTile.getContext('2d');
    const img = g.createImageData(220, 220);
    const rng = makeRng(20261225);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = rng();
      const light = v > 0.5;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = light ? 255 : 0;
      img.data[i + 3] = Math.floor(Math.abs(v - 0.5) * 2 * 64);
    }
    g.putImageData(img, 0, 0);
  }
}

/**
 * Lights are in screen space: {x, y, r, a, c:[r,g,b], flicker}.
 * Draws the ambient wash, the darkness that the lights carve out of, then warm additive halos.
 */
export function drawLightPass(ctx, env, lights, time) {
  ensureBuffers();
  const [tr, tg, tb, ta] = env.tint;
  if (ta > 0.001) {
    ctx.fillStyle = `rgba(${tr | 0}, ${tg | 0}, ${tb | 0}, ${ta.toFixed(3)})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  if (env.dark > 0.01) {
    darkCtx.setTransform(1, 0, 0, 1, 0, 0);
    darkCtx.clearRect(0, 0, VIEW_W, VIEW_H);
    darkCtx.globalCompositeOperation = 'source-over';
    darkCtx.fillStyle = `rgba(7, 10, 32, ${(env.dark * 0.95).toFixed(3)})`;
    darkCtx.fillRect(0, 0, VIEW_W, VIEW_H);
    darkCtx.globalCompositeOperation = 'destination-out';
    for (const L of lights) {
      const f = L.flicker ? 1 + 0.06 * Math.sin(time * 7.3 + L.flicker * 13.1) + 0.03 * Math.sin(time * 17.7 + L.flicker * 5.3) : 1;
      const r = L.r * f;
      if (L.x + r < 0 || L.x - r > VIEW_W || L.y + r < 0 || L.y - r > VIEW_H) continue;
      const g = darkCtx.createRadialGradient(L.x, L.y, r * 0.08, L.x, L.y, r);
      const a = clamp(L.a, 0, 1);
      g.addColorStop(0, `rgba(0,0,0,${a})`);
      g.addColorStop(0.45, `rgba(0,0,0,${(a * 0.82).toFixed(3)})`);
      g.addColorStop(0.78, `rgba(0,0,0,${(a * 0.32).toFixed(3)})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      darkCtx.fillStyle = g;
      darkCtx.beginPath();
      darkCtx.arc(L.x, L.y, r, 0, Math.PI * 2);
      darkCtx.fill();
    }
    ctx.drawImage(darkCanvas, 0, 0);
  }
  // Warm additive halos
  if (lights.length) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const L of lights) {
      const f = L.flicker ? 1 + 0.05 * Math.sin(time * 6.1 + L.flicker * 9.7) : 1;
      const r = L.r * 0.86 * f;
      if (L.x + r < 0 || L.x - r > VIEW_W || L.y + r < 0 || L.y - r > VIEW_H) continue;
      const g = ctx.createRadialGradient(L.x, L.y, 0, L.x, L.y, r);
      const peak = (0.1 + 0.24 * env.dark) * L.a;
      g.addColorStop(0, `rgba(${L.c[0]}, ${L.c[1]}, ${L.c[2]}, ${peak.toFixed(3)})`);
      g.addColorStop(0.5, `rgba(${L.c[0]}, ${L.c[1]}, ${L.c[2]}, ${(peak * 0.35).toFixed(3)})`);
      g.addColorStop(1, `rgba(${L.c[0]}, ${L.c[1]}, ${L.c[2]}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(L.x, L.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

/** Film finish: floating dust in the lamp light, soft vignette, and a whisper of grain. */
export function drawFinish(ctx, env, time, dust) {
  ensureBuffers();
  if (dust && dust.length) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const m of dust) {
      const tw = 0.5 + 0.5 * Math.sin(time * m.tw + m.ph);
      ctx.fillStyle = `rgba(255, 226, 170, ${(0.05 + 0.12 * tw * m.a).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  const vg = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.36, VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.68);
  vg.addColorStop(0, 'rgba(6, 8, 18, 0)');
  vg.addColorStop(0.72, 'rgba(6, 8, 18, 0.16)');
  vg.addColorStop(1, 'rgba(5, 6, 14, 0.5)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.globalCompositeOperation = 'overlay';
  const pat = ctx.createPattern(grainTile, 'repeat');
  ctx.fillStyle = pat;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.restore();
}