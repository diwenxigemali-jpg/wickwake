// Ambient life and transient effects: night fireflies, drifting leaves, lamp dust, footstep
// puffs, splash droplets, flare rings and embers rising from woken waystones.

import { TAU, clamp } from './rng.js';

export function updateParticles(g, dt, env) {
  for (let i = g.parts.length - 1; i >= 0; i--) {
    const p = g.parts[i];
    p.life -= dt;
    if (p.life <= 0) { g.parts.splice(i, 1); continue; }
    if (p.kind === 'ring') continue;
    p.x += (p.vx || 0) * dt;
    p.y += (p.vy || 0) * dt;
    if (p.kind === 'ember') { p.vy -= 26 * dt; p.vx *= Math.pow(0.4, dt); }
    else if (p.kind === 'splash') { p.vy += 140 * dt; }
    else if (p.kind === 'puff') { p.vx *= Math.pow(0.1, dt); p.vy *= Math.pow(0.1, dt); }
    else if (p.kind === 'mote') { p.vx *= Math.pow(0.3, dt); p.vy *= Math.pow(0.3, dt); }
  }
  for (let i = g.ripples.length - 1; i >= 0; i--) {
    const r = g.ripples[i];
    r.life -= dt;
    r.r += 26 * dt;
    if (r.life <= 0) g.ripples.splice(i, 1);
  }

  // fireflies drift around the walker after dark
  if (!g.fireflies) g.fireflies = [];
  const p = g.player;
  const target = Math.round(clamp(env.dark, 0, 1) * 24);
  if (g.fireflies.length < target && Math.random() < dt * 8) {
    const a = Math.random() * TAU, d = 120 + Math.random() * 520;
    g.fireflies.push({ x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d, ph: Math.random() * TAU, vx: 0, vy: 0, life: 6 + Math.random() * 8 });
  }
  for (let i = g.fireflies.length - 1; i >= 0; i--) {
    const f = g.fireflies[i];
    f.life -= dt;
    f.x += Math.cos(g.time * 0.7 + f.ph) * 14 * dt + f.vx * dt;
    f.y += Math.sin(g.time * 0.9 + f.ph * 1.3) * 11 * dt + f.vy * dt;
    if (f.life <= 0 || Math.hypot(f.x - p.x, f.y - p.y) > 760) g.fireflies.splice(i, 1);
  }

  // leaves on the dusk wind
  if (!g.leaves) g.leaves = [];
  const leafTarget = env.dark > 0.55 ? 0 : 12;
  if (g.leaves.length < leafTarget && Math.random() < dt * 4) {
    g.leaves.push({
      x: p.x + (Math.random() - 0.5) * 1200 - 90, y: p.y + (Math.random() - 0.5) * 640 - 40,
      vx: 46 + Math.random() * 30, vy: 16 + Math.random() * 14, ph: Math.random() * TAU, spin: 1 + Math.random() * 2, life: 7 + Math.random() * 5, s: 2.4 + Math.random() * 1.8,
    });
  }
  for (let i = g.leaves.length - 1; i >= 0; i--) {
    const l = g.leaves[i];
    l.life -= dt;
    l.x += (l.vx + Math.sin(g.time * 1.3 + l.ph) * 20) * dt;
    l.y += (l.vy + Math.cos(g.time * 1.1 + l.ph) * 12) * dt;
    if (l.life <= 0) g.leaves.splice(i, 1);
  }
}

/** World-space particles drawn after the light pass so glows stay bright. */
export function drawParticlesWorld(ctx, g, env, time) {
  // ripples on water
  for (const r of g.ripples) {
    const t = 1 - r.life / r.max;
    ctx.strokeStyle = `rgba(214, 238, 236, ${(r.a * (1 - t)).toFixed(3)})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.42, 0, 0, TAU);
    ctx.stroke();
  }
  for (const p of g.parts) {
    const t = 1 - p.life / p.max;
    if (p.kind === 'puff') {
      ctx.fillStyle = `rgba(212, 194, 156, ${(0.3 * (1 - t)).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (0.6 + t * 1.3), 0, TAU);
      ctx.fill();
    } else if (p.kind === 'splash') {
      ctx.fillStyle = `rgba(204, 234, 236, ${(0.75 * (1 - t)).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, TAU);
      ctx.fill();
    } else if (p.kind === 'ember') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(255, 190, 96, ${(0.9 * (1 - t)).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (1 - t * 0.5), 0, TAU);
      ctx.fill();
      ctx.restore();
    } else if (p.kind === 'mote') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(190, 232, 255, ${(0.9 * (1 - t)).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, TAU);
      ctx.fill();
      ctx.restore();
    } else if (p.kind === 'ring') {
      const rr = 26 + p.r * (1 - Math.pow(1 - t, 2));
      let col = '255, 208, 120';
      if (p.hot) col = '255, 160, 80';
      if (p.cold) col = '178, 228, 255';
      if (p.rose) col = '232, 120, 100';
      ctx.strokeStyle = `rgba(${col}, ${(0.85 * (1 - t)).toFixed(3)})`;
      ctx.lineWidth = 3.2 * (1 - t) + 0.8;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, rr, rr * 0.72, 0, 0, TAU);
      ctx.stroke();
    }
  }
  // fireflies
  if (g.fireflies && g.fireflies.length) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const f of g.fireflies) {
      const fl = 0.45 + 0.55 * Math.sin(time * 2.6 + f.ph);
      const al = clamp(fl, 0, 1) * clamp(env.dark * 1.4, 0, 1) * clamp(f.life, 0, 1);
      if (al <= 0.02) continue;
      const gr = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, 12);
      gr.addColorStop(0, `rgba(232, 244, 150, ${(0.75 * al).toFixed(3)})`);
      gr.addColorStop(0.4, `rgba(200, 230, 120, ${(0.28 * al).toFixed(3)})`);
      gr.addColorStop(1, 'rgba(180, 220, 120, 0)');
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.arc(f.x, f.y, 12, 0, TAU);
      ctx.fill();
      ctx.fillStyle = `rgba(250, 255, 210, ${(0.9 * al).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, 1.4, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }
  // leaves
  if (g.leaves && g.leaves.length) {
    for (const l of g.leaves) {
      const al = clamp(l.life, 0, 1) * 0.85;
      ctx.save();
      ctx.translate(l.x, l.y);
      ctx.rotate(time * l.spin + l.ph);
      ctx.fillStyle = `rgba(214, 158, 82, ${al.toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, l.s * 1.5, l.s * 0.7, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }
}