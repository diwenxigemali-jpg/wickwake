// Frame orchestration: terrain, water, y-sorted actors, the gloam, the light pass,
// glow pass (beams, flame cores), particles, dawn mist, dust and film finish.

import { VIEW_W, VIEW_H, FONT, COLORS } from './config.js';
import { clamp, TAU } from './rng.js';
import { drawTerrain, drawWater } from './terrain.js';
import { drawLightPass, drawFinish } from './lighting.js';
import { propsInView, drawProp, postLight } from './props.js';
import { drawLandmark, landmarkLights } from './landmarks.js';
import { drawPlayer, drawBoat, drawWaystone, drawMoth, drawBloom, drawNpc, lanternAnchor } from './actors.js';
import { drawGloam, gloamLights } from './gloam.js';
import { drawParticlesWorld } from './particles.js';
import { lanternRadius } from './world.js';

// ------------------------------------------------------------------ lights
/** Collect every light in world coordinates (also used by the water reflections). */
export function collectWorldLights(g, env, out, view) {
  const p = g.player, world = g.world;
  const oilOk = p.oil > 0.5;
  const la = lanternAnchor(p);
  const lr = lanternRadius(p);
  const lantern = {
    x: la.x, y: la.y, r: oilOk ? lr : lr * 0.4, a: oilOk ? 0.97 : 0.5,
    c: oilOk ? [255, 198, 118] : [255, 160, 100], flicker: 0.6, reflect: true,
    reflectForce: p.onBoat,
  };
  if (p.onBoat) { lantern.x = g.boat.x + Math.cos(g.boat.angle) * 38; lantern.y = g.boat.y + Math.sin(g.boat.angle) * 38 - 6; lantern.r = lr * 1.06; lantern.reflectForce = true; }
  out.push(lantern);
  for (const w of world.waystones) {
    if (w.lit) out.push({ x: w.x, y: w.y - 34, r: 310 + (w.pulse || 0) * 120, a: 0.95, c: [255, 216, 140], flicker: 0.15 + w.x * 0.001, reflect: true, reflectForce: false });
    else if (env.dark > 0.2) out.push({ x: w.x, y: w.y - 36, r: 66, a: 0.3, c: [150, 192, 224], flicker: 0.7 + w.y * 0.001, reflect: false });
  }
  for (const lm of world.landmarks) landmarkLights(lm, env, world, out);
  for (const pr of world.props.props) {
    if (pr.kind === 'post' && pr.lit) out.push(postLight(pr));
  }
  for (const n of world.npcs) {
    if (n.id === 'brann') out.push({ x: n.x + 12, y: n.y - 22, r: 130, a: 0.6, c: [255, 198, 122], flicker: 0.4, reflect: false });
    else if (n.id === 'tilda') out.push({ x: n.x + 12, y: n.y - 20, r: 140, a: 0.65, c: [255, 198, 122], flicker: 0.6, reflect: false });
  }
  const inView = (x, y, pad = 120) => !view || (x > view.left - pad && x < view.right + pad && y > view.top - pad && y < view.bottom + pad);
  for (const m of world.moths) {
    if (!m.got && inView(m.x, m.y, 60)) out.push({ x: m.x, y: m.y - 4, r: 46, a: 0.55, c: [168, 226, 255], flicker: 0.3 + m.ph, reflect: false });
  }
  for (const b of world.blooms) {
    if (!b.got && inView(b.x, b.y, 60)) out.push({ x: b.x, y: b.y - 14, r: 40, a: 0.42, c: [255, 196, 110], flicker: 0.5 + b.ph, reflect: false });
  }
  gloamLights(g, out);
  return out;
}

// ------------------------------------------------------------------ dust motes in the lamp light (world-space simulation)
export function updateDust(g, dt, env) {
  const p = g.player;
  const oilOk = p.oil > 0.5;
  const target = oilOk ? 26 : 0;
  const dust = g.dust;
  if (dust.length < target && Math.random() < dt * 22) {
    const a = Math.random() * TAU, d = 30 + Math.random() * 170;
    dust.push({
      x: p.x + Math.cos(a) * d, y: p.y - 24 + Math.sin(a) * d * 0.62,
      vx: (Math.random() - 0.5) * 8, vy: -3 - Math.random() * 5,
      ph: Math.random() * TAU, tw: 1.4 + Math.random() * 2.6, s: 0.9 + Math.random() * 1.5,
      a: 0.35 + Math.random() * 0.5 * clamp(env.dark + 0.3, 0, 1), life: 4 + Math.random() * 5, max: 9,
    });
  }
  for (let i = dust.length - 1; i >= 0; i--) {
    const m = dust[i];
    m.life -= dt;
    m.x += (m.vx + Math.sin(g.time * 0.6 + m.ph) * 6) * dt;
    m.y += (m.vy + Math.cos(g.time * 0.5 + m.ph) * 4) * dt;
    if (m.life <= 0 || dust.length > target + 6) dust.splice(i, 1);
  }
}

// ------------------------------------------------------------------ beams & cores (additive, after the light pass)
function drawBeam(ctx, w, env, time) {
  const breathe = 0.82 + 0.18 * Math.sin(time * 1.5 + w.x * 0.013);
  const H = 340;
  const dark = env.dark;
  const a = (0.1 + dark * 0.32) * breathe;
  const sway = Math.sin(time * 0.55 + w.x * 0.021) * 8;
  const baseY = w.y - 66;
  const g1 = ctx.createLinearGradient(w.x, baseY, w.x, baseY - H);
  g1.addColorStop(0, `rgba(255, 224, 158, ${a.toFixed(3)})`);
  g1.addColorStop(0.3, `rgba(255, 212, 138, ${(a * 0.4).toFixed(3)})`);
  g1.addColorStop(1, 'rgba(255, 200, 120, 0)');
  ctx.fillStyle = g1;
  ctx.beginPath();
  ctx.moveTo(w.x - 8, baseY);
  ctx.lineTo(w.x - 38 + sway, baseY - H);
  ctx.lineTo(w.x + 38 + sway, baseY - H);
  ctx.lineTo(w.x + 8, baseY);
  ctx.closePath();
  ctx.fill();
  // bright core
  const g2 = ctx.createLinearGradient(w.x, baseY, w.x, baseY - H * 0.82);
  g2.addColorStop(0, `rgba(255, 246, 216, ${(a * 0.9).toFixed(3)})`);
  g2.addColorStop(1, 'rgba(255, 230, 170, 0)');
  ctx.fillStyle = g2;
  ctx.beginPath();
  ctx.moveTo(w.x - 3, baseY + 2);
  ctx.lineTo(w.x - 6 + sway * 0.6, baseY - H * 0.82);
  ctx.lineTo(w.x + 6 + sway * 0.6, baseY - H * 0.82);
  ctx.lineTo(w.x + 3, baseY + 2);
  ctx.closePath();
  ctx.fill();
  // halo around the stone
  const g3 = ctx.createRadialGradient(w.x, w.y - 36, 4, w.x, w.y - 36, 112);
  g3.addColorStop(0, `rgba(255, 222, 156, ${(0.2 + dark * 0.2).toFixed(3)})`);
  g3.addColorStop(0.45, `rgba(255, 200, 120, ${(0.07 + dark * 0.08).toFixed(3)})`);
  g3.addColorStop(1, 'rgba(255, 190, 110, 0)');
  ctx.fillStyle = g3;
  ctx.beginPath();
  ctx.arc(w.x, w.y - 36, 112, 0, TAU);
  ctx.fill();
  // ground pool
  const g4 = ctx.createRadialGradient(w.x, w.y + 2, 2, w.x, w.y + 2, 96);
  g4.addColorStop(0, `rgba(255, 214, 140, ${(0.22 + dark * 0.12).toFixed(3)})`);
  g4.addColorStop(1, 'rgba(255, 200, 120, 0)');
  ctx.save();
  ctx.translate(w.x, w.y + 2);
  ctx.scale(1, 0.42);
  ctx.translate(-w.x, -(w.y + 2));
  ctx.fillStyle = g4;
  ctx.beginPath();
  ctx.arc(w.x, w.y + 2, 96, 0, TAU);
  ctx.fill();
  ctx.restore();
  // flame in the bowl
  const fy = w.y - 74;
  const fl = 0.88 + 0.12 * Math.sin(time * 9 + w.x);
  const g5 = ctx.createRadialGradient(w.x, fy, 0, w.x, fy, 26 * fl);
  g5.addColorStop(0, 'rgba(255, 250, 226, 0.95)');
  g5.addColorStop(0.35, 'rgba(255, 214, 132, 0.62)');
  g5.addColorStop(1, 'rgba(255, 180, 90, 0)');
  ctx.fillStyle = g5;
  ctx.beginPath();
  ctx.arc(w.x, fy, 26 * fl, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath();
  ctx.ellipse(w.x, fy - 1, 2.4, 4.6 * fl, 0, 0, TAU);
  ctx.fill();
}

function drawGlowPass(ctx, g, env, view, time) {
  const world = g.world;
  const dark = env.dark;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const w of world.waystones) {
    if (w.lit) drawBeam(ctx, w, env, time);
    else if (dark > 0.2) {
      // cold rune shimmer on a sleeping stone
      const a = (0.08 + 0.06 * Math.sin(time * 1.8 + w.x * 0.01)) * dark;
      const gr = ctx.createRadialGradient(w.x, w.y - 36, 0, w.x, w.y - 36, 34);
      gr.addColorStop(0, `rgba(160, 204, 236, ${a.toFixed(3)})`);
      gr.addColorStop(1, 'rgba(140, 180, 220, 0)');
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.arc(w.x, w.y - 36, 34, 0, TAU);
      ctx.fill();
    }
  }
  // lit road posts
  for (const pr of world.props.props) {
    if (pr.kind !== 'post' || !pr.lit) continue;
    if (pr.x < view.left - 40 || pr.x > view.right + 40 || pr.y < view.top - 40 || pr.y > view.bottom + 60) continue;
    const f = 0.86 + 0.14 * Math.sin(time * 8 + pr.flicker * 20);
    const gr = ctx.createRadialGradient(pr.x + 11, pr.y - 33, 0, pr.x + 11, pr.y - 33, 26 * f);
    gr.addColorStop(0, 'rgba(255, 240, 196, 0.85)');
    gr.addColorStop(0.4, 'rgba(255, 200, 116, 0.45)');
    gr.addColorStop(1, 'rgba(255, 170, 80, 0)');
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.arc(pr.x + 11, pr.y - 33, 26 * f, 0, TAU);
    ctx.fill();
  }
  // glow-moths
  for (const m of world.moths) {
    if (m.got) continue;
    if (m.x < view.left - 40 || m.x > view.right + 40 || m.y < view.top - 40 || m.y > view.bottom + 40) continue;
    const my = m.y + Math.sin(time * 2.1 + m.ph) * 4 - 1;
    const a = 0.32 + dark * 0.32 + 0.1 * Math.sin(time * 3 + m.ph);
    const gr = ctx.createRadialGradient(m.x, my, 0, m.x, my, 24);
    gr.addColorStop(0, `rgba(214, 242, 255, ${a.toFixed(3)})`);
    gr.addColorStop(0.4, `rgba(160, 220, 255, ${(a * 0.42).toFixed(3)})`);
    gr.addColorStop(1, 'rgba(140, 200, 255, 0)');
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.arc(m.x, my, 24, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(250, 254, 255, 0.95)';
    ctx.beginPath();
    ctx.arc(m.x, my, 1.6, 0, TAU);
    ctx.fill();
  }
  // lantern-lilies
  for (const b of world.blooms) {
    if (b.got) continue;
    if (b.x < view.left - 40 || b.x > view.right + 40 || b.y < view.top - 40 || b.y > view.bottom + 40) continue;
    const by = b.y - 15 + Math.sin(time * 1.3 + b.ph) * 0.8;
    const gr = ctx.createRadialGradient(b.x, by, 0, b.x, by, 20);
    gr.addColorStop(0, `rgba(255, 226, 164, ${(0.34 + dark * 0.3).toFixed(3)})`);
    gr.addColorStop(1, 'rgba(255, 190, 110, 0)');
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.arc(b.x, by, 20, 0, TAU);
    ctx.fill();
  }
  // the lamplighter's own flame
  const p = g.player;
  if (p.oil > 0.5) {
    const la = lanternAnchor(p);
    if (p.onBoat) {
      la.x = g.boat.x + Math.cos(g.boat.angle) * 38;
      la.y = g.boat.y + Math.sin(g.boat.angle) * 38 - 6;
    }
    const r = 42 + p.flareAnim * 46;
    const gr = ctx.createRadialGradient(la.x, la.y, 0, la.x, la.y, r);
    gr.addColorStop(0, `rgba(255, 236, 190, ${(0.5 + dark * 0.28 + p.flareAnim * 0.3).toFixed(3)})`);
    gr.addColorStop(0.4, `rgba(255, 196, 116, ${(0.2 + dark * 0.12).toFixed(3)})`);
    gr.addColorStop(1, 'rgba(255, 170, 90, 0)');
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.arc(la.x, la.y, r, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

// ------------------------------------------------------------------ labels
function drawLabels(ctx, g, env, view) {
  const p = g.player;
  const put = (text, x, y, alpha, color, size = 13) => {
    if (alpha <= 0.02) return;
    ctx.save();
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.font = `600 ${size}px ${FONT.serif}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(14, 12, 22, 0.72)';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
    ctx.restore();
  };
  for (const w of g.world.waystones) {
    const d = Math.hypot(p.x - w.x, p.y - w.y);
    if (d > 560) continue;
    const a = clamp(1 - (d - 260) / 300, 0, 1) * (w.lit ? 1 : 0.78);
    put(w.name, w.x, w.y - 96, a, w.lit ? COLORS.cream : 'rgba(200, 220, 236, 0.92)', 14);
    if (!w.lit) put('unlit', w.x, w.y - 80, a * 0.7, 'rgba(176, 200, 222, 0.85)', 10);
  }
  for (const n of g.world.npcs) {
    const d = Math.hypot(p.x - n.x, p.y - n.y);
    if (d > 300) continue;
    const a = clamp(1 - (d - 130) / 170, 0, 1);
    put(n.name, n.x, n.y - 66, a, COLORS.cream, 13);
  }
  void view;
}

// ------------------------------------------------------------------ mist
function drawMist(ctx, g, env, time) {
  const clock = env.clock !== undefined ? env.clock : g.clock;
  const dawn = Math.max(0, 1 - Math.abs(clock - 6.1) / 1.8);
  const mist = clamp(dawn * 0.85 + env.dark * 0.22, 0, 1);
  if (mist < 0.06) return;
  const cam = g.cam;
  ctx.save();
  for (let i = 0; i < 7; i++) {
    const wx = cam.x + ((((i * 431.7 + time * 13) % 1760) + 1760) % 1760) - 880;
    const wy = cam.y - 90 + ((i * 197.3) % 420) - 150 + Math.sin(time * 0.23 + i * 1.9) * 22;
    const sx = wx - cam.x + VIEW_W / 2, sy = wy - cam.y + VIEW_H / 2;
    const r = 190 + (i % 3) * 70;
    const a = mist * (0.065 + (i % 2) * 0.03);
    const gr = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
    gr.addColorStop(0, `rgba(240, 234, 222, ${a.toFixed(3)})`);
    gr.addColorStop(1, 'rgba(240, 234, 222, 0)');
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.ellipse(sx, sy, r, r * 0.46, 0, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

// ------------------------------------------------------------------ main render
export function renderWorld(ctx, g, env) {
  const cam = g.cam, world = g.world, terr = world.terr, time = g.time;
  const camX = Math.round(cam.x), camY = Math.round(cam.y);
  const left = camX - VIEW_W / 2, top = camY - VIEW_H / 2;
  const right = left + VIEW_W, bottom = top + VIEW_H;
  const view = { left, top, right, bottom };
  const tx = VIEW_W / 2 - camX, ty = VIEW_H / 2 - camY;

  // world-space lights (also feed the water reflections)
  const wl = collectWorldLights(g, env, [], view);
  // screen-space copy for the light pass
  const sl = [];
  for (const L of wl) {
    const sx = L.x + tx, sy = L.y + ty;
    if (sx + L.r < 0 || sx - L.r > VIEW_W || sy + L.r < 0 || sy - L.r > VIEW_H) continue;
    sl.push({ x: sx, y: sy, r: L.r, a: L.a, c: L.c, flicker: L.flicker });
  }

  ctx.save();
  ctx.fillStyle = '#182330';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.translate(tx, ty);

  // ---- ground & water
  drawTerrain(ctx, terr, left - 12, top - 12, right + 12, bottom + 12);
  drawWater(ctx, terr, time, wl, env, view);

  // ---- y-sorted layer
  const list = [];
  const propSet = world.props;
  for (const i of propsInView(propSet, left, top, right, bottom)) {
    const pr = propSet.props[i];
    list.push({ y: pr.kind === 'reed' ? pr.y + 6 : pr.y, kind: 'prop', ref: pr });
  }
  for (const lm of world.landmarks) {
    if (lm.x > left - 260 && lm.x < right + 260 && lm.y > top - 60 && lm.y < bottom + 320) {
      list.push({ y: lm.sortY !== undefined ? lm.sortY : lm.y, kind: 'lm', ref: lm });
    }
  }
  for (const w of world.waystones) {
    if (w.x > left - 90 && w.x < right + 90 && w.y > top - 100 && w.y < bottom + 120) list.push({ y: w.y, kind: 'ws', ref: w });
  }
  for (const n of world.npcs) {
    if (n.x > left - 80 && n.x < right + 80 && n.y > top - 100 && n.y < bottom + 100) list.push({ y: n.y, kind: 'npc', ref: n });
  }
  for (const m of world.moths) {
    if (!m.got && m.x > left - 40 && m.x < right + 40 && m.y > top - 40 && m.y < bottom + 60) list.push({ y: m.y, kind: 'moth', ref: m });
  }
  for (const b of world.blooms) {
    if (b.x > left - 40 && b.x < right + 40 && b.y > top - 40 && b.y < bottom + 60) list.push({ y: b.y, kind: 'bloom', ref: b });
  }
  const p = g.player;
  if (!p.onBoat) list.push({ y: p.y, kind: 'player', ref: p });
  list.push({ y: g.boat.y + (p.onBoat ? 4 : 0), kind: 'boat', ref: g.boat });
  list.sort((a, b) => a.y - b.y);

  for (const it of list) {
    switch (it.kind) {
      case 'prop': drawProp(ctx, it.ref, env, time); break;
      case 'lm': drawLandmark(ctx, it.ref, env, time, world); break;
      case 'ws': drawWaystone(ctx, it.ref, env, time); break;
      case 'npc': drawNpc(ctx, it.ref, env, time); break;
      case 'moth': drawMoth(ctx, it.ref, time); break;
      case 'bloom': drawBloom(ctx, it.ref, time); break;
      case 'boat': drawBoat(ctx, g, env, time); break;
      case 'player': drawPlayer(ctx, g, env, time); break;
      default: break;
    }
  }

  // ---- the Gloam (drawn above the sorted sprites; they float)
  drawGloam(ctx, g, time);

  ctx.restore();

  // ---- ambient wash, darkness carved by lights, additive halos
  drawLightPass(ctx, env, sl, time);

  // ---- additive glow pass in world space: beams, flames, cores
  ctx.save();
  ctx.translate(tx, ty);
  drawGlowPass(ctx, g, env, view, time);
  ctx.restore();

  // ---- particles & fireflies, labels (world space, on top of darkness)
  ctx.save();
  ctx.translate(tx, ty);
  drawParticlesWorld(ctx, g, env, time);
  drawLabels(ctx, g, env, view);
  ctx.restore();

  // ---- dawn mist (screen space)
  drawMist(ctx, g, env, time);

  // ---- dust in the lantern beam
  let dustScr = null;
  if (g.dust && g.dust.length) {
    dustScr = [];
    for (const m of g.dust) {
      const sx = m.x + tx, sy = m.y + ty;
      if (sx < -10 || sx > VIEW_W + 10 || sy < -10 || sy > VIEW_H + 10) continue;
      dustScr.push({ x: sx, y: sy, s: m.s, ph: m.ph, tw: m.tw, a: m.a * clamp(m.life, 0, 1) });
    }
  }

  // ---- film finish
  drawFinish(ctx, env, time, dustScr);

  // ---- hurt / flare feedback washes
  if (g.flareFlash > 0.01) {
    const gr = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, 40, VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.62);
    gr.addColorStop(0, `rgba(255, 228, 170, ${(0.3 * g.flareFlash).toFixed(3)})`);
    gr.addColorStop(0.5, `rgba(255, 170, 96, ${(0.12 * g.flareFlash).toFixed(3)})`);
    gr.addColorStop(1, 'rgba(255, 140, 60, 0)');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  if (g.hurtFlash > 0.01) {
    const gr = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.3, VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.62);
    gr.addColorStop(0, 'rgba(120, 30, 70, 0)');
    gr.addColorStop(0.7, `rgba(140, 34, 80, ${(0.22 * g.hurtFlash).toFixed(3)})`);
    gr.addColorStop(1, `rgba(120, 20, 60, ${(0.5 * g.hurtFlash).toFixed(3)})`);
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}