// The Gloam: shadow-wisps that gather in the dark, drift toward a lamplighter's warmth,
// and scatter from a flare, a woken waystone or the Marrow Lamp's yard.

import { GLOAM, PLAYER, VIEW_W, VIEW_H, WORLD_W, WORLD_H } from './config.js';
import { TAU, clamp } from './rng.js';
import { flareRadius, lanternRadius, oilMax } from './world.js';

function safeSpot(g, x, y) {
  const world = g.world;
  if (x < 60 || y < 60 || x > WORLD_W - 60 || y > WORLD_H - 60) return false;
  if (world.terr.isWater(x, y)) return false;
  if (Math.hypot(x - 855, y - 3140) < 360) return false;
  for (const w of world.waystones) {
    if (w.lit && Math.hypot(x - w.x, y - w.y) < 300) return false;
  }
  return true;
}

export function spawnGloam(g, env, forceAt) {
  if (!forceAt && (env.dark < 0.45 || g.gloam.length >= GLOAM.maxActive)) return null;
  const p = g.player;
  let x = 0, y = 0, ok = false;
  if (forceAt) { x = forceAt.x; y = forceAt.y; ok = true; }
  else {
    for (let tries = 0; tries < 14; tries++) {
      const a = Math.random() * TAU;
      const d = 560 + Math.random() * 520;
      x = p.x + Math.cos(a) * d;
      y = p.y + Math.sin(a) * d;
      if (safeSpot(g, x, y)) { ok = true; break; }
    }
  }
  if (!ok) return null;
  const w = { x, y, vx: 0, vy: 0, ph: Math.random() * TAU, stun: 0, alpha: 0, fading: false, seed: Math.random() * 100, born: g.time };
  g.gloam.push(w);
  return w;
}

export function updateGloam(g, dt, env) {
  const p = g.player;
  g.gloamTimer = (g.gloamTimer ?? 5) - dt;
  if (g.gloamTimer <= 0) {
    g.gloamTimer = GLOAM.spawnEvery * (0.8 + Math.random() * 0.6);
    if (env.dark > 0.45 && !g.victory) {
      const n = env.dark > 0.8 ? 1 + (Math.random() < 0.45 ? 1 : 0) : 1;
      for (let i = 0; i < n; i++) spawnGloam(g, env);
    }
  }
  const lr = lanternRadius(p);
  const litAura = [];
  for (const w of g.world.waystones) if (w.lit) litAura.push(w);
  for (let i = g.gloam.length - 1; i >= 0; i--) {
    const w = g.gloam[i];
    const dPlayer = Math.hypot(p.x - w.x, p.y - w.y);
    if (w.stun > 0) {
      w.stun -= dt;
      w.vx *= Math.pow(0.02, dt);
      w.vy *= Math.pow(0.02, dt);
      w.x += w.vx * dt;
      w.y += w.vy * dt;
      w.alpha = Math.min(1, w.alpha + dt * 2);
      if (w.stun <= 0) w.fading = true;
    } else if (w.fading) {
      w.alpha -= dt * 1.5;
      w.y -= dt * 8;
    } else {
      w.alpha = Math.min(1, w.alpha + dt * 1.2);
      // repelled by woken waystones and the Marrow Lamp
      let repelX = 0, repelY = 0, repelled = false;
      for (const s of litAura) {
        const d = Math.hypot(w.x - s.x, w.y - s.y);
        if (d < 250) { repelX += (w.x - s.x) / (d + 1); repelY += (w.y - s.y) / (d + 1); repelled = true; }
      }
      const dHome = Math.hypot(w.x - 855, w.y - 3140);
      if (dHome < 330) { repelX += (w.x - 855) / (dHome + 1); repelY += (w.y - 3140) / (dHome + 1); repelled = true; }
      if (repelled) {
        const sp = 96;
        w.vx += (repelX * sp - w.vx) * Math.min(1, dt * 2.4);
        w.vy += (repelY * sp - w.vy) * Math.min(1, dt * 2.4);
        w.x += w.vx * dt; w.y += w.vy * dt;
        if (dPlayer > 520 && !repelled) w.fading = true;
        if (dPlayer > 760) w.fading = true;
        continue;
      }
      const speed = GLOAM.speed + env.dark * 34;
      if (dPlayer < GLOAM.chaseR) {
        // kite toward the lamp, with a little weaving
        const wob = Math.sin(g.time * 2.2 + w.ph) * 0.5;
        const ang = Math.atan2(p.y - w.y, p.x - w.x) + wob * 0.4;
        w.vx += (Math.cos(ang) * speed - w.vx) * Math.min(1, dt * 2.0);
        w.vy += (Math.sin(ang) * speed - w.vy) * Math.min(1, dt * 2.0);
      } else {
        w.vx += (Math.cos(w.ph + g.time * 0.3) * 28 - w.vx) * Math.min(1, dt * 1.2);
        w.vy += (Math.sin(w.ph * 1.7 + g.time * 0.26) * 22 - w.vy) * Math.min(1, dt * 1.2);
        if (dPlayer > GLOAM.loseR) w.fading = true;
      }
      // keep a little distance from each other
      for (let j = 0; j < g.gloam.length; j++) {
        if (j === i) continue;
        const o = g.gloam[j];
        const dd = Math.hypot(w.x - o.x, w.y - o.y);
        if (dd < 34 && dd > 0.01) { w.vx += (w.x - o.x) / dd * 40 * dt * 4; w.vy += (w.y - o.y) / dd * 40 * dt * 4; }
      }
      w.x += w.vx * dt;
      w.y += w.vy * dt;
      // contact: the light is bitten
      if (dPlayer < GLOAM.contactR + 6 && p.hurtCd <= 0 && !g.victory) {
        p.warmth = Math.max(0, p.warmth - GLOAM.warmthHit);
        p.oil = Math.max(0, p.oil - GLOAM.oilHit);
        p.hurtCd = PLAYER.hurtCooldown;
        g.hurtFlash = 1;
        const push = 210;
        const a = Math.atan2(p.y - w.y, p.x - w.x);
        if (!p.onBoat) { p.vx += Math.cos(a) * push; p.vy += Math.sin(a) * push; }
        w.vx = -Math.cos(a) * 150; w.vy = -Math.sin(a) * 150;
        w.alpha = 0.6;
        g.parts.push({ kind: 'ring', x: p.x, y: p.y - 10, life: 0.4, max: 0.4, r: 46, rose: true });
        if (g.onHurt) g.onHurt();
        void lr;
      }
    }
    if (w.alpha <= 0.02 && w.fading) g.gloam.splice(i, 1);
  }
}

/** Scatter every wisp within the flare: stun them, push them outward, count them. */
export function flareGloam(g) {
  const p = g.player;
  const r = flareRadius(p);
  const w0 = g.player.x, y0 = g.player.y - 12;
  let hit = 0;
  for (const w of g.gloam) {
    const d = Math.hypot(w.x - w0, w.y - y0);
    if (d < r + 30 && w.stun <= 0) {
      w.stun = GLOAM.stunTime;
      w.fading = false;
      const a = Math.atan2(w.y - y0, w.x - w0);
      w.vx = Math.cos(a) * 620;
      w.vy = Math.sin(a) * 520;
      w.x += Math.cos(a) * 26;
      w.y += Math.sin(a) * 26;
      hit += 1;
      g.stats.wisps += 1;
    }
  }
  if (hit > 0) {
    g.toasts.push({ text: `Flare scatters ${hit} wisp${hit === 1 ? '' : 's'}`, life: 2.2, tone: 'calm' });
  }
  return hit;
}

/** Drawn inside the world transform (before the light pass). */
export function drawGloam(ctx, g, time) {
  for (const w of g.gloam) {
    const a = clamp(w.alpha, 0, 1);
    if (a <= 0.01) continue;
    const bob = Math.sin(time * 2.4 + w.ph) * 3;
    const y = w.y - 22 + bob;
    ctx.save();
    ctx.globalAlpha = a;
    // trailing tail
    const sp = Math.hypot(w.vx, w.vy) || 1;
    const tx = -w.vx / sp, ty = -w.vy / sp;
    ctx.fillStyle = 'rgba(22, 16, 48, 0.55)';
    for (let k = 1; k <= 3; k++) {
      ctx.beginPath();
      ctx.ellipse(w.x + tx * k * 11, y + 4 + ty * k * 7 + Math.sin(time * 3 + w.ph + k) * 2, 12 - k * 2.6, 9 - k * 2, 0, 0, TAU);
      ctx.fill();
    }
    // body
    const g1 = ctx.createRadialGradient(w.x - 4, y - 5, 2, w.x, y, 18);
    g1.addColorStop(0, w.stun > 0 ? 'rgba(96, 92, 140, 0.95)' : 'rgba(52, 40, 96, 0.98)');
    g1.addColorStop(0.7, w.stun > 0 ? 'rgba(52, 46, 90, 0.85)' : 'rgba(26, 18, 56, 0.96)');
    g1.addColorStop(1, 'rgba(14, 10, 34, 0)');
    ctx.fillStyle = g1;
    ctx.beginPath();
    ctx.ellipse(w.x, y, 17, 15.5, 0, 0, TAU);
    ctx.fill();
    // ragged wisps off the top
    ctx.strokeStyle = 'rgba(30, 22, 64, 0.85)';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath();
      ctx.moveTo(w.x + k * 8, y - 11);
      ctx.quadraticCurveTo(w.x + k * 10 + Math.sin(time * 3 + k + w.ph) * 4, y - 21, w.x + k * 7 + Math.sin(time * 2 + w.ph) * 3, y - 29);
      ctx.stroke();
    }
    // eyes
    if (w.stun > 0) {
      ctx.strokeStyle = 'rgba(190, 210, 255, 0.6)';
      ctx.lineWidth = 1.6;
      for (const ex of [-5, 5]) {
        ctx.beginPath();
        ctx.moveTo(w.x + ex - 2.4, y - 4); ctx.lineTo(w.x + ex + 2.4, y + 1);
        ctx.moveTo(w.x + ex + 2.4, y - 4); ctx.lineTo(w.x + ex - 2.4, y + 1);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = 'rgba(206, 224, 255, 0.95)';
      for (const ex of [-5.5, 5.5]) {
        ctx.beginPath();
        ctx.ellipse(w.x + ex, y - 2, 2.6, 3.4, 0, 0, TAU);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(40, 40, 90, 0.9)';
      for (const ex of [-5.5, 5.5]) {
        ctx.beginPath();
        ctx.arc(w.x + ex + (pdir(w, g) * 0.8), y - 1.4, 1.2, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

function pdir(w, g) {
  const dx = g.player.x - w.x;
  return clamp(dx / 80, -1, 1);
}

/** Cold light specs for the lighting pass (world coords converted by render). */
export function gloamLights(g, out) {
  for (const w of g.gloam) {
    if (w.alpha < 0.2) continue;
    out.push({ x: w.x, y: w.y - 22, r: 70, a: w.stun > 0 ? 0.2 : 0.5, c: [120, 110, 220], flicker: 0.4 + w.ph * 0.1, reflect: false });
  }
}

void VIEW_W; void VIEW_H; void oilMax;