// The frame pipeline: cached ground chunks, water shimmer, then everything that stands on the
// ground sorted back to front, then motes, the light pass, the weather and the film finish.

import { VIEW_W, VIEW_H, CHUNK, WORLD_W, WORLD_H, PALETTE, FONT } from './config.js';
import { renderChunk, chunkCount } from './terrain.js';
import { drawProp } from './props.js';
import { drawLandmark, drawBridge, drawFord, drawSignpost, landmarkSortY } from './landmarks.js';
import { SITES, BRIDGES, FORDS, SIGNPOSTS } from './worlddata.js';
import { drawPostie, drawSled, drawIslander, drawWolf, drawFeather } from './actors.js';
import { drawParticles, drawGulls, drawMotes } from './particles.js';
import { drawLightPass, drawWeather, drawFinish } from './lighting.js';
import { hash2 } from './noise.js';

const CACHE_MAX = 56;

export function createRenderer(world) {
  const counts = chunkCount();
  const cache = new Map();
  const renderer = {
    counts,
    chunk(cx, cy) {
      if (cx < 0 || cy < 0 || cx >= counts.cx || cy >= counts.cy) return null;
      const key = cy * 100 + cx;
      const hit = cache.get(key);
      if (hit) {
        cache.delete(key);
        cache.set(key, hit);
        return hit;
      }
      const made = renderChunk(world.terrain, cx, cy);
      cache.set(key, made);
      if (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value);
      return made;
    },
    warm(camera) {
      const c0 = Math.floor(camera.x / CHUNK) - 1;
      const c1 = Math.floor((camera.x + VIEW_W) / CHUNK) + 1;
      const r0 = Math.floor(camera.y / CHUNK) - 1;
      const r1 = Math.floor((camera.y + VIEW_H) / CHUNK) + 1;
      for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) renderer.chunk(cx, cy);
    },
  };
  return renderer;
}

function drawGround(ctx, world, renderer, camera) {
  const c0 = Math.floor(camera.x / CHUNK);
  const c1 = Math.floor((camera.x + VIEW_W) / CHUNK);
  const r0 = Math.floor(camera.y / CHUNK);
  const r1 = Math.floor((camera.y + VIEW_H) / CHUNK);
  for (let cy = r0; cy <= r1; cy++) {
    for (let cx = c0; cx <= c1; cx++) {
      const img = renderer.chunk(cx, cy);
      if (!img) continue;
      ctx.drawImage(img, Math.round(cx * CHUNK - camera.x), Math.round(cy * CHUNK - camera.y));
    }
  }
}

function drawWaterShimmer(ctx, world, camera, time) {
  const step = 64;
  ctx.strokeStyle = PALETTE.foam;
  ctx.lineWidth = 1.2;
  for (let gy = Math.floor(camera.y / step) * step; gy < camera.y + VIEW_H + step; gy += step) {
    for (let gx = Math.floor(camera.x / step) * step; gx < camera.x + VIEW_W + step; gx += step) {
      const wx = gx + hash2(gx, gy, 5) * step;
      const wy = gy + hash2(gx, gy, 9) * step;
      if (!world.terrain.isWater(wx, wy)) continue;
      const a = Math.sin(time * 1.6 + hash2(gx, gy, 13) * 6.28);
      if (a < 0.25) continue;
      ctx.globalAlpha = (a - 0.25) * 0.5;
      ctx.beginPath();
      ctx.moveTo(wx - camera.x - 7, wy - camera.y);
      ctx.quadraticCurveTo(wx - camera.x, wy - camera.y - 3, wx - camera.x + 7, wy - camera.y);
      ctx.stroke();
      if (a > 0.78) {
        const sx = wx - camera.x, sy = wy - camera.y - 1;
        ctx.fillStyle = '#fff6dc';
        ctx.globalAlpha = (a - 0.78) * 3.2;
        ctx.fillRect(sx - 2.5, sy - 0.6, 5, 1.2);
        ctx.fillRect(sx - 0.6, sy - 2.5, 1.2, 5);
      }
    }
  }
  ctx.globalAlpha = 1;
}

function collectLights(state) {
  const f = state.flare;
  const fBoost = f ? (1 - f.t / f.dur) * 190 : 0;
  const lights = [{ x: state.player.x, y: state.player.y - 12, r: 200 + fBoost, warm: true }];
  for (const site of SITES) {
    if (site.kind === 'camp') lights.push({ x: site.x, y: site.y, r: 240, warm: true });
    else lights.push({ x: site.x, y: site.y - 20, r: 170, warm: true });
  }
  for (const b of BRIDGES) lights.push({ x: b.x, y: b.y, r: 120, warm: false });
  return lights;
}

function drawFlare(ctx, f, cam) {
  if (!f) return;
  const k = Math.min(1, f.t / f.dur), fade = 1 - k, sx = f.x - cam.x, sy = f.y - cam.y, r = 18 + k * (f.r - 18);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(sx, sy, 4, sx, sy, r * 0.95);
  g.addColorStop(0, `rgba(255,224,148,${fade * (f.hit ? 0.52 : 0.36)})`);
  g.addColorStop(0.55, `rgba(240,145,62,${fade * 0.2})`);
  g.addColorStop(1, 'rgba(240,145,62,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(sx, sy, r * 0.95, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = `rgba(255,238,186,${fade * fade * 0.95})`;
  ctx.lineWidth = 2 + fade * 4;
  ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

function drawSiteLabel(ctx, site, camera, delivered) {
  const sx = site.x - camera.x;
  const sy = site.y - camera.y - 92;
  if (sx < -120 || sy < -40 || sx > VIEW_W + 120 || sy > VIEW_H + 40) return;
  ctx.font = FONT.label;
  ctx.textAlign = 'center';
  const text = site.name.toUpperCase();
  const w = ctx.measureText(text).width + 18;
  ctx.fillStyle = 'rgba(20,26,34,0.62)';
  ctx.fillRect(sx - w / 2, sy - 13, w, 19);
  ctx.fillStyle = delivered ? PALETTE.gold : PALETTE.bone;
  ctx.fillText(text, sx, sy + 1);
}

function drawTracks(ctx, tracks, cam) {
  if (!tracks || !tracks.length) return;
  for (const t of tracks) {
    const sx = t.x - cam.x, sy = t.y - cam.y;
    if (sx < -24 || sy < -24 || sx > VIEW_W + 24 || sy > VIEW_H + 24) continue;
    const al = (1 - t.life / 14) * 0.34;
    ctx.save();
    ctx.translate(sx, sy + 5); ctx.rotate(t.a);
    ctx.fillStyle = t.sand ? `rgba(118,92,62,${al})` : `rgba(104,132,160,${al})`;
    if (t.sled) { ctx.fillRect(-10, -5, 20, 1.8); ctx.fillRect(-10, 3.2, 20, 1.8); }
    else { ctx.beginPath(); ctx.ellipse(0, 0, 3.6, 2, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
}

function drawWolfEyes(ctx, state, cam) {
  if (!(state.hour >= 20 || state.hour < 5.5 || state.weather.kind === 'fog')) return;
  for (const w of state.wolves) {
    const dir = w.vx >= 0 ? 1 : -1, sx = w.x - cam.x + dir * 18, sy = w.y - cam.y - 10;
    if (sx < -20 || sy < -20 || sx > VIEW_W + 20 || sy > VIEW_H + 20) continue;
    ctx.fillStyle = 'rgba(255,204,76,0.28)';
    ctx.beginPath(); ctx.arc(sx, sy, 7.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffe580';
    ctx.beginPath(); ctx.arc(sx - 1.8, sy, 1.6, 0, Math.PI * 2); ctx.arc(sx + 2, sy + 0.5, 1.4, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawFrame(ctx, state, world, renderer, time) {
  const camera = state.camera;
  ctx.fillStyle = PALETTE.seaDeep;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawGround(ctx, world, renderer, camera);
  drawWaterShimmer(ctx, world, camera, time);
  drawTracks(ctx, state.tracks, camera);

  for (const ford of FORDS) drawFord(ctx, { ...ford, x: ford.x - camera.x, y: ford.y - camera.y }, time);
  for (const bridge of BRIDGES) {
    drawBridge(ctx, { ...bridge, x: bridge.x - camera.x, y: bridge.y - camera.y });
  }

  const centreX = camera.x + VIEW_W / 2;
  const centreY = camera.y + VIEW_H / 2;
  const items = [];
  for (const p of world.props.near(centreX, centreY, 780)) {
    if (p.x < camera.x - 60 || p.x > camera.x + VIEW_W + 60 || p.y < camera.y - 40 || p.y > camera.y + VIEW_H + 90) continue;
    items.push({ y: p.y, draw: () => drawProp(ctx, { ...p, x: p.x - camera.x, y: p.y - camera.y }, state.weather.wind.strength * Math.sin(time * 1.7 + p.x * 0.01)) });
  }
  for (const site of SITES) {
    if (Math.abs(site.x - centreX) > VIEW_W || Math.abs(site.y - centreY) > VIEW_H) continue;
    const letter = state.letters.find((l) => l.site === site.id);
    const delivered = letter ? letter.delivered : false;
    items.push({
      y: landmarkSortY(site),
      draw: () => drawLandmark(ctx, { ...site, x: site.x - camera.x, y: site.y - camera.y }, time, delivered),
    });
  }
  for (const sign of SIGNPOSTS) {
    items.push({ y: sign.y, draw: () => drawSignpost(ctx, { ...sign, x: sign.x - camera.x, y: sign.y - camera.y }) });
  }
  for (const npc of state.npcs) {
    const letter = state.letters.find((l) => l.site === npc.site);
    const waiting = Boolean(letter && !letter.delivered);
    items.push({ y: npc.y, draw: () => drawIslander(ctx, { ...npc, x: npc.x - camera.x, y: npc.y - camera.y }, time, waiting) });
  }
  for (const f of world.feathers) {
    if (f.taken) continue;
    if (Math.abs(f.x - centreX) > VIEW_W / 2 + 40 || Math.abs(f.y - centreY) > VIEW_H / 2 + 40) continue;
    items.push({ y: f.y, draw: () => drawFeather(ctx, { ...f, x: f.x - camera.x, y: f.y - camera.y }, time) });
  }
  for (const w of state.wolves) {
    items.push({ y: w.y, draw: () => drawWolf(ctx, { ...w, x: w.x - camera.x, y: w.y - camera.y }, time) });
  }
  const p = state.player;
  if (p.onSled) {
    items.push({
      y: p.y,
      draw: () => drawSled(ctx, { x: p.x - camera.x, y: p.y - camera.y, heading: state.sled.heading }, time, state.weather.wind, true),
    });
  } else {
    items.push({
      y: state.sled.y,
      draw: () => drawSled(ctx, { x: state.sled.x - camera.x, y: state.sled.y - camera.y, heading: state.sled.heading }, time, state.weather.wind, false),
    });
    items.push({ y: p.y, draw: () => drawPostie(ctx, { ...p, x: p.x - camera.x, y: p.y - camera.y }, time) });
  }

  items.sort((a, b) => a.y - b.y);
  for (const item of items) item.draw();

  drawParticles(ctx, state.particles, camera);
  drawFlare(ctx, state.flare, camera);
  drawGulls(ctx, state, camera, time);

  const lights = collectLights(state).map((l) => ({ ...l, x: l.x - camera.x, y: l.y - camera.y }));
  drawLightPass(ctx, state, { x: 0, y: 0 }, lights, time);
  drawWeather(ctx, state, camera, time);
  drawMotes(ctx, state, camera, time);
  drawWolfEyes(ctx, state, camera);
  drawFinish(ctx, time);

  for (const site of SITES) {
    if (Math.hypot(site.x - p.x, site.y - p.y) < 460) {
      const letter = state.letters.find((l) => l.site === site.id);
      drawSiteLabel(ctx, site, camera, letter ? letter.delivered : false);
    }
  }
}

export function clampCamera(camera) {
  camera.x = Math.max(0, Math.min(WORLD_W - VIEW_W, camera.x));
  camera.y = Math.max(0, Math.min(WORLD_H - VIEW_H, camera.y));
  return camera;
}
