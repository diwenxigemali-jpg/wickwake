// The lamplighter's interface: lamp plate, clock, waystone tally, prompts, toasts, dialogue,
// compass, the title lockup, the pause card and the dawn epilogue.

import { VIEW_W, VIEW_H, FONT, COLORS, PLAYER, GLOAM } from './config.js';
import { TAU, clamp, lerp } from './rng.js';
import { litCount, nearestUnlit, lanternRadius, oilMax } from './world.js';
import { drawGlyph } from './map.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, maxW) {
  const words = String(text).split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; }
    else cur = test;
  }
  if (cur) lines.push(cur);
  return lines;
}

function keycap(ctx, label, x, y, fs = 13) {
  ctx.font = `700 ${fs}px ${FONT.ui}`;
  const tw = ctx.measureText(label).width;
  const w = Math.max(24, tw + 14), h = fs + 12;
  rr(ctx, x, y - h / 2, w, h, 5);
  ctx.fillStyle = 'rgba(25, 24, 32, 0.82)';
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = 'rgba(242, 193, 105, 0.7)';
  ctx.stroke();
  ctx.fillStyle = COLORS.cream;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + 0.5);
  ctx.textAlign = 'left';
  return w;
}

function glassPanel(ctx, x, y, w, h, r = 14, a = 0.62) {
  rr(ctx, x, y, w, h, r);
  ctx.fillStyle = `rgba(14, 16, 27, ${a})`;
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = 'rgba(242, 193, 105, 0.34)';
  ctx.stroke();
  rr(ctx, x + 1.5, y + 1.5, w - 3, h - 3, r - 1.5);
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(255, 236, 190, 0.08)';
  ctx.stroke();
}

function label(ctx, text, x, y, color, font, align = 'left', spacing = 0) {
  ctx.save();
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  try { ctx.letterSpacing = `${spacing}px`; } catch (e) { /* ignore */ }
  ctx.fillText(text, x, y);
  ctx.restore();
}

function bar(ctx, x, y, w, h, frac, c0, c1) {
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.fill();
  const f = clamp(frac, 0, 1);
  if (f > 0.015) {
    const gr = ctx.createLinearGradient(x, y, x + w, y);
    gr.addColorStop(0, c0);
    gr.addColorStop(1, c1);
    rr(ctx, x, y, Math.max(h, w * f), h, h / 2);
    ctx.fillStyle = gr;
    ctx.fill();
  }
}

// ------------------------------------------------------------------ in-game HUD
function drawLampPlate(ctx, g, env) {
  const p = g.player;
  const x = 26, y = 22, w = 292, h = 86;
  glassPanel(ctx, x, y, w, h, 14, 0.64);
  // lantern emblem
  const cx = x + 40, cy = y + h / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = 'rgba(255, 200, 120, 0.16)';
  ctx.beginPath(); ctx.arc(0, 0, 27, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(242, 193, 105, 0.75)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(0, 0, 24, 0, TAU); ctx.stroke();
  // mini lantern
  ctx.strokeStyle = '#e3b76e'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(0, -14, 3.4, 0, TAU); ctx.stroke();
  ctx.fillStyle = '#3b2c1e';
  ctx.beginPath(); ctx.moveTo(-8, -9); ctx.lineTo(8, -9); ctx.lineTo(5, -12); ctx.lineTo(-5, -12); ctx.closePath(); ctx.fill();
  rr(ctx, -7, -9, 14, 20, 3);
  ctx.fillStyle = p.oil > 0.5 ? 'rgba(255, 206, 120, 0.92)' : 'rgba(96, 96, 104, 0.9)';
  ctx.fill();
  if (p.oil > 0.5) {
    ctx.fillStyle = '#fff3cf';
    ctx.beginPath();
    ctx.ellipse(0, 1 + Math.sin(env.clock * 140) * 0.9, 3, 5.6, 0, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = '#3b2c1e';
  rr(ctx, -8.5, 11, 17, 4, 2); ctx.fill();
  ctx.restore();

  // labels + bars
  const lx = x + 78;
  label(ctx, 'LAMP OIL', lx, y + 20, 'rgba(234, 217, 182, 0.72)', `700 10.5px ${FONT.ui}`, 'left', 1.8);
  const oil = oilMax(p);
  label(ctx, `${Math.round(p.oil)} / ${Math.round(oil)}`, x + w - 16, y + 21, p.oil < 18 ? COLORS.rose : COLORS.cream, `600 16px ${FONT.serif}`, 'right');
  const oilFrac = p.oil / oil;
  bar(ctx, lx, y + 31, w - 78 - 18, 8, oilFrac, p.oil < 18 ? '#e2775e' : '#ffd27a', p.oil < 18 ? '#b34a3a' : '#e08a30');
  label(ctx, 'WARMTH', lx, y + 53, 'rgba(234, 217, 182, 0.62)', `700 10px ${FONT.ui}`, 'left', 1.6);
  bar(ctx, lx + 62, y + 53 - 3, w - 78 - 18 - 62 - 46, 6, p.warmth / PLAYER.warmthMax, '#f0a48a', '#d85c48');
  // lantern level badge
  label(ctx, `LV ${p.lanternLevel}`, x + w - 16, y + 53, COLORS.gold, `700 12px ${FONT.ui}`, 'right', 0.8);
  // flare cooldown pip
  const fl = p.flareCd > 0 ? 1 - p.flareCd / PLAYER.flareCooldown : 1;
  label(ctx, 'FLARE', lx, y + 72, 'rgba(234, 217, 182, 0.55)', `700 9.5px ${FONT.ui}`, 'left', 1.6);
  bar(ctx, lx + 46, y + 72 - 2.5, w - 78 - 18 - 46, 5, p.oil >= PLAYER.flareCost ? fl : 0.0, '#ffe2a6', '#ff9c4a');
}

function drawClock(ctx, g, env) {
  const cx = VIEW_W / 2, w = 236, h = 46, x = cx - w / 2, y = 20;
  glassPanel(ctx, x, y, w, h, 23, 0.64);
  // 24h dial
  const dx = x + 32, dy = y + h / 2, r = 15;
  ctx.save();
  ctx.strokeStyle = 'rgba(242, 193, 105, 0.7)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(dx, dy, r, 0, TAU); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    ctx.beginPath();
    ctx.moveTo(dx + Math.cos(a) * (r - 3), dy + Math.sin(a) * (r - 3));
    ctx.lineTo(dx + Math.cos(a) * (r - 0.6), dy + Math.sin(a) * (r - 0.6));
    ctx.stroke();
  }
  const ha = (env.clock / 24) * TAU - Math.PI / 2;
  ctx.strokeStyle = env.dark > 0.5 ? COLORS.moth : COLORS.gold;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(dx, dy);
  ctx.lineTo(dx + Math.cos(ha) * (r - 5), dy + Math.sin(ha) * (r - 5));
  ctx.stroke();
  ctx.fillStyle = COLORS.cream;
  ctx.beginPath(); ctx.arc(dx, dy, 1.8, 0, TAU); ctx.fill();
  ctx.restore();

  label(ctx, env.timeText, x + 58, y + h / 2 + 1, COLORS.cream, `700 20px ${FONT.serif}`, 'left', 1.5);
  const labCol = env.label === 'Dusk' ? COLORS.ember : env.label === 'Dawn' ? COLORS.gold : env.label === 'Night' ? COLORS.moth : COLORS.cream;
  label(ctx, env.label.toUpperCase(), x + w - 18, y + h / 2 - 6, labCol, `700 11px ${FONT.ui}`, 'right', 2);
  label(ctx, `Day ${g.day}`, x + w - 18, y + h / 2 + 10, 'rgba(234, 217, 182, 0.62)', `600 10.5px ${FONT.ui}`, 'right', 1);
}

function drawQuestTally(ctx, g, env) {
  const world = g.world;
  const w = 252, h = 66, x = VIEW_W - 26 - w, y = 22;
  glassPanel(ctx, x, y, w, h, 14, 0.64);
  const lit = litCount(world);
  label(ctx, 'WAYSTONES', x + 16, y + 19, 'rgba(234, 217, 182, 0.7)', `700 10px ${FONT.ui}`, 'left', 1.8);
  label(ctx, `${lit} / 7`, x + w - 16, y + 20, COLORS.gold, `700 15px ${FONT.serif}`, 'right');
  for (let i = 0; i < 7; i++) {
    const px = x + 25 + i * 24, py = y + 40;
    if (i < lit) drawGlyph(ctx, 'waystoneLit', px, py, g.time);
    else drawGlyph(ctx, 'waystoneDark', px, py, g.time);
  }
  // moths + steps in one small line
  const m = g.stats.moths;
  label(ctx, `Glow-moths ${m} / ${world.moths.length}`, x + w - 16, y + 53, 'rgba(190, 232, 250, 0.9)', `600 11px ${FONT.ui}`, 'right');
}

function drawCompass(ctx, g, env) {
  const p = g.player;
  const near = nearestUnlit(g.world, p.x, p.y);
  const cx = VIEW_W - 62, cy = VIEW_H - 62, r = 32;
  ctx.save();
  ctx.fillStyle = 'rgba(14, 16, 27, 0.68)';
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fill();
  ctx.strokeStyle = env.dark > 0.5 ? 'rgba(190, 232, 250, 0.6)' : 'rgba(242, 193, 105, 0.4)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke();
  // tick marks
  ctx.strokeStyle = 'rgba(234, 217, 182, 0.4)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - 5), cy + Math.sin(a) * (r - 5));
    ctx.lineTo(cx + Math.cos(a) * (r - 1.5), cy + Math.sin(a) * (r - 1.5));
    ctx.stroke();
  }
  label(ctx, 'N', cx, cy - r + 9, COLORS.gold, `700 10px ${FONT.serif}`, 'center');
  if (near) {
    const a = Math.atan2(near.w.y - p.y, near.w.x - p.x) + Math.PI / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);
    ctx.fillStyle = COLORS.gold;
    ctx.beginPath();
    ctx.moveTo(0, -15); ctx.lineTo(5, 6); ctx.lineTo(0, 2.4); ctx.lineTo(-5, 6); ctx.closePath();
    ctx.fill();
    ctx.restore();
    const paces = Math.round(near.d / 5.2);
    label(ctx, near.w.name, cx - r - 12, cy - 8, COLORS.cream, `600 13.5px ${FONT.serif}`, 'right');
    label(ctx, `nearest dark stone \u00b7 ${paces} paces`, cx - r - 12, cy + 10, 'rgba(234, 217, 182, 0.66)', `600 11px ${FONT.ui}`, 'right');
  } else {
    label(ctx, 'All stones burning', cx - r - 12, cy, COLORS.gold, `600 13px ${FONT.serif}`, 'right');
  }
  ctx.restore();
}

function drawControlsHint(ctx) {
  const y = VIEW_H - 20;
  let x = 28;
  ctx.save();
  ctx.textBaseline = 'middle';
  const pairs = [['WASD', 'walk'], ['Shift', 'hasten'], ['E', 'interact'], ['Space', 'flare'], ['M', 'map'], ['Esc', 'pause']];
  ctx.font = `600 12px ${FONT.ui}`;
  for (const [k, d] of pairs) {
    ctx.fillStyle = 'rgba(20, 22, 32, 0.72)';
    const kw = ctx.measureText(k).width + 10;
    rr(ctx, x, y - 9, kw, 18, 4);
    ctx.fill();
    ctx.strokeStyle = 'rgba(242, 193, 105, 0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = 'rgba(247, 236, 210, 0.92)';
    ctx.textAlign = 'center';
    ctx.fillText(k, x + kw / 2, y + 0.5);
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(234, 217, 182, 0.62)';
    ctx.fillText(d, x + kw + 6, y + 0.5);
    x += kw + 6 + ctx.measureText(d).width + 16;
  }
  ctx.restore();
}

function drawToasts(ctx, g) {
  const list = g.toasts;
  if (!list.length) return;
  let y = VIEW_H - 118;
  ctx.save();
  ctx.textBaseline = 'middle';
  for (let i = list.length - 1; i >= 0 && i >= list.length - 4; i--) {
    const t = list[i];
    const a = clamp(t.life / 0.5, 0, 1);
    if (a <= 0.01) continue;
    ctx.globalAlpha = a;
    const fs = t.big ? 18 : 14.5;
    ctx.font = t.big ? `700 ${fs}px ${FONT.serif}` : `600 ${fs}px ${FONT.serif}`;
    const tw = ctx.measureText(t.text).width;
    const w = tw + 44, h = t.big ? 38 : 30;
    const x = VIEW_W / 2 - w / 2;
    rr(ctx, x, y - h / 2, w, h, h / 2);
    ctx.fillStyle = 'rgba(14, 16, 27, 0.78)';
    ctx.fill();
    ctx.lineWidth = 1.2;
    const accent = t.tone === 'gold' ? 'rgba(242, 193, 105, 0.85)' : t.tone === 'rose' ? 'rgba(226, 119, 94, 0.85)' : 'rgba(234, 217, 182, 0.45)';
    ctx.strokeStyle = accent;
    ctx.stroke();
    ctx.fillStyle = t.tone === 'gold' ? COLORS.gold : t.tone === 'rose' ? COLORS.rose : COLORS.cream;
    ctx.textAlign = 'center';
    ctx.fillText(t.text, VIEW_W / 2, y + 0.5);
    y -= h + 8;
  }
  ctx.restore();
}

function drawAreaBanner(ctx, g) {
  if (!g.areaName || g.areaT <= 0) return;
  const total = 3.4;
  const t = total - g.areaT;
  const a = clamp(t / 0.5, 0, 1) * clamp(g.areaT / 0.7, 0, 1);
  if (a <= 0.01) return;
  const y = 128;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 30px ${FONT.serif}`;
  try { ctx.letterSpacing = '8px'; } catch (e) { /* ignore */ }
  ctx.lineJoin = 'round';
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(10, 12, 22, 0.55)';
  ctx.strokeText(g.areaName, VIEW_W / 2, y);
  ctx.fillStyle = COLORS.cream;
  ctx.fillText(g.areaName, VIEW_W / 2, y);
  const tw = ctx.measureText(g.areaName).width;
  try { ctx.letterSpacing = '0px'; } catch (e) { /* ignore */ }
  ctx.strokeStyle = 'rgba(242, 193, 105, 0.65)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(VIEW_W / 2 - tw / 2 - 110, y); ctx.lineTo(VIEW_W / 2 - tw / 2 - 26, y);
  ctx.moveTo(VIEW_W / 2 + tw / 2 + 26, y); ctx.lineTo(VIEW_W / 2 + tw / 2 + 110, y);
  ctx.stroke();
  // diamond ornaments
  ctx.fillStyle = COLORS.gold;
  for (const sx of [VIEW_W / 2 - tw / 2 - 122, VIEW_W / 2 + tw / 2 + 122]) {
    ctx.save(); ctx.translate(sx, y); ctx.rotate(Math.PI / 4); ctx.fillRect(-3.2, -3.2, 6.4, 6.4); ctx.restore();
  }
  ctx.restore();
}

function drawPrompt(ctx, g) {
  const pr = g.prompt;
  if (!pr || !pr.text || g.dialogue) return;
  ctx.save();
  ctx.font = `600 17px ${FONT.serif}`;
  const tw = ctx.measureText(pr.text).width;
  const w = tw + 74, h = 42;
  const x = VIEW_W / 2 - w / 2, y = VIEW_H - 84;
  glassPanel(ctx, x, y, w, h, 21, 0.8);
  keycap(ctx, 'E', x + 12, y + h / 2, 14);
  ctx.fillStyle = COLORS.cream;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(pr.text, x + 52, y + h / 2 + 1);
  ctx.restore();
}

function drawDialogue(ctx, g) {
  const d = g.dialogue;
  if (!d) return;
  const npc = d.npc;
  const line = npc.lines[Math.min(d.line, npc.lines.length - 1)];
  const w = 800, h = 124, x = VIEW_W / 2 - w / 2, y = VIEW_H - 156;
  ctx.save();
  // card
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 8;
  rr(ctx, x, y, w, h, 12);
  const gr = ctx.createLinearGradient(x, y, x + w, y + h);
  gr.addColorStop(0, '#f2e5c6');
  gr.addColorStop(1, '#e0cda2');
  ctx.fillStyle = gr;
  ctx.fill();
  ctx.restore();
  rr(ctx, x, y, w, h, 12);
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = '#3b2c1e';
  ctx.stroke();
  rr(ctx, x + 6, y + 6, w - 12, h - 12, 8);
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(59, 44, 30, 0.4)';
  ctx.stroke();
  // name ribbon
  ctx.font = `700 13px ${FONT.ui}`;
  try { ctx.letterSpacing = '1.6px'; } catch (e) { /* ignore */ }
  const nw = ctx.measureText(npc.name.toUpperCase()).width + 36;
  rr(ctx, x + 26, y - 14, nw, 28, 14);
  ctx.fillStyle = '#2a2018';
  ctx.fill();
  ctx.strokeStyle = 'rgba(242, 193, 105, 0.8)';
  ctx.lineWidth = 1.3;
  ctx.stroke();
  ctx.fillStyle = COLORS.gold;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(npc.name.toUpperCase(), x + 44, y + 0.5);
  try { ctx.letterSpacing = '0px'; } catch (e) { /* ignore */ }
  // text with a soft typewriter reveal
  const shown = Math.floor((d.t || 0) * 58);
  const full = line.slice(0, Math.max(1, shown));
  ctx.fillStyle = '#2a2018';
  ctx.font = `500 19px ${FONT.serif}`;
  const lines = wrapText(ctx, line, w - 72);
  // recompute reveal per wrapped rendering by drawing full text char-measured: simple approach — wrap the revealed string
  const revLines = wrapText(ctx, full, w - 72).slice(0, 3);
  let ly = y + 44;
  for (const ln of revLines) { ctx.fillText(ln, x + 36, ly); ly += 27; }
  void lines;
  // footer
  ctx.font = `italic 12.5px ${FONT.serif}`;
  ctx.fillStyle = 'rgba(59, 44, 30, 0.72)';
  ctx.textAlign = 'right';
  const last = d.line >= npc.lines.length - 1;
  ctx.fillText(last ? 'E \u2014 farewell' : 'E \u2014 continue', x + w - 28, y + h - 16);
  ctx.restore();
  void GLOAM;
}

export function drawHud(ctx, g, env) {
  if (g.screen !== 'play') return;
  drawLampPlate(ctx, g, env);
  drawClock(ctx, g, env);
  drawQuestTally(ctx, g, env);
  drawCompass(ctx, g, env);
  drawControlsHint(ctx);
  drawAreaBanner(ctx, g);
  drawToasts(ctx, g);
  drawPrompt(ctx, g);
  drawDialogue(ctx, g);
  // saved flash
  if (g.saveFlash > 0.01) {
    ctx.save();
    ctx.globalAlpha = clamp(g.saveFlash, 0, 1);
    label(ctx, '\u2726 journey saved', VIEW_W / 2, 88, COLORS.gold, `italic 600 13px ${FONT.serif}`, 'center', 1);
    ctx.restore();
  }
  if (g.hintT > 0) {
    // gentle first-seconds coaching when no prompt is showing
    if (!g.prompt || !g.prompt.text) {
      ctx.save();
      ctx.globalAlpha = clamp(g.hintT, 0, 1) * 0.9;
      label(ctx, 'Follow the old road north \u2014 or open the map with M', VIEW_W / 2, 96, 'rgba(247, 236, 210, 0.9)', `italic 600 14px ${FONT.serif}`, 'center', 0.4);
      ctx.restore();
    }
  }
}

// ------------------------------------------------------------------ menus
export function menuLayout(g) {
  if (g.screen === 'title') {
    const hasSave = !!g.hasSave;
    const items = [];
    if (hasSave) items.push({ id: 'continue', label: 'Continue the journey' });
    items.push({ id: 'begin', label: hasSave ? 'Begin anew' : 'Begin the walk' });
    items.push({ id: 'sound', label: `Sound: ${g.muted ? 'Off' : 'On'}` });
    const x = 92, w = 430, h = 50, gap = 8;
    const y0 = 468;
    return { id: g.screen, items: items.map((it, i) => ({ ...it, x, y: y0 + i * (h + gap), w, h })) };
  }
  if (g.screen === 'pause') {
    const items = [
      { id: 'resume', label: 'Resume the walk' },
      { id: 'sound', label: `Sound: ${g.muted ? 'Off' : 'On'}` },
      { id: 'map', label: 'Open the map' },
      { id: 'restart', label: 'Restart tonight' },
    ];
    const w = 360, h = 46, gap = 8, x = VIEW_W / 2 - w / 2, y0 = 300;
    return { id: 'pause', items: items.map((it, i) => ({ ...it, x, y: y0 + i * (h + gap), w, h })) };
  }
  if (g.screen === 'victory') {
    const items = [
      { id: 'wander', label: 'Keep wandering in the dawn' },
      { id: 'again', label: 'Walk the road again' },
    ];
    const w = 400, h = 48, gap = 8, x = VIEW_W / 2 - w / 2, y0 = 588;
    return { id: 'victory', items: items.map((it, i) => ({ ...it, x, y: y0 + i * (h + gap), w, h })) };
  }
  return { id: g.screen, items: [] };
}

function drawMenuButton(ctx, it, selected, time, center = false) {
  const { x, y, w, h } = it;
  ctx.save();
  if (selected) {
    rr(ctx, x, y, w, h, h / 2);
    const gr = ctx.createLinearGradient(x, y, x + w, y);
    gr.addColorStop(0, 'rgba(242, 193, 105, 0.26)');
    gr.addColorStop(0.7, 'rgba(242, 193, 105, 0.08)');
    gr.addColorStop(1, 'rgba(242, 193, 105, 0)');
    ctx.fillStyle = gr;
    ctx.fill();
    ctx.strokeStyle = 'rgba(242, 193, 105, 0.72)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    // flame bullet
    const bx = x + 26 + Math.sin(time * 4) * 1.4;
    drawGlyph(ctx, 'waystoneLit', bx, y + h / 2, time);
  } else {
    ctx.strokeStyle = 'rgba(234, 217, 182, 0.18)';
    ctx.lineWidth = 1;
    rr(ctx, x, y, w, h, h / 2);
    ctx.stroke();
  }
  ctx.font = `${selected ? '700' : '600'} ${selected ? 22 : 20}px ${FONT.serif}`;
  ctx.fillStyle = selected ? COLORS.cream : 'rgba(234, 217, 182, 0.72)';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(it.label, x + 48, y + h / 2 + 1);
  ctx.restore();
  void center;
  void lerp;
}

// ------------------------------------------------------------------ title screen
export function drawTitle(ctx, g, env) {
  const time = g.time;
  // left-hand shade so the lockup sits on calm darkness
  const gr = ctx.createLinearGradient(0, 0, VIEW_W * 0.72, 0);
  gr.addColorStop(0, 'rgba(8, 10, 20, 0.86)');
  gr.addColorStop(0.55, 'rgba(8, 10, 20, 0.52)');
  gr.addColorStop(1, 'rgba(8, 10, 20, 0)');
  ctx.fillStyle = gr;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const gb = ctx.createLinearGradient(0, VIEW_H * 0.62, 0, VIEW_H);
  gb.addColorStop(0, 'rgba(8, 10, 20, 0)');
  gb.addColorStop(1, 'rgba(8, 10, 20, 0.78)');
  ctx.fillStyle = gb;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // drifting embers
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 26; i++) {
    const bx = 140 + ((i * 197.3) % 1000) + Math.sin(time * 0.5 + i) * 30;
    const by = VIEW_H - (((time * (14 + (i % 5) * 5) + i * 173.1) % (VIEW_H + 60)) - 30);
    const al = 0.25 + 0.25 * Math.sin(time * 2 + i * 1.7);
    ctx.fillStyle = `rgba(255, 190, 110, ${Math.max(0, al).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(bx, by, 1.2 + (i % 3) * 0.6, 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  const X = 96;
  label(ctx, 'A LAMPLIGHTER\u2019S TALE', X + 4, 126, COLORS.gold, `700 13px ${FONT.ui}`, 'left', 4.4);
  // warm glow behind the title
  const tg = ctx.createRadialGradient(X + 250, 200, 20, X + 250, 200, 380);
  tg.addColorStop(0, 'rgba(255, 180, 96, 0.22)');
  tg.addColorStop(1, 'rgba(255, 180, 96, 0)');
  ctx.fillStyle = tg;
  ctx.fillRect(0, 0, 820, 420);
  ctx.save();
  ctx.font = `700 104px ${FONT.serif}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  try { ctx.letterSpacing = '3px'; } catch (e) { /* ignore */ }
  ctx.lineJoin = 'round';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(10, 10, 20, 0.55)';
  ctx.strokeText('WICKWAKE', X, 250);
  const wg = ctx.createLinearGradient(X, 160, X, 250);
  wg.addColorStop(0, '#fff2d4');
  wg.addColorStop(0.55, '#f6d89c');
  wg.addColorStop(1, '#e0a85c');
  ctx.fillStyle = wg;
  ctx.fillText('WICKWAKE', X, 250);
  try { ctx.letterSpacing = '0px'; } catch (e) { /* ignore */ }
  ctx.restore();
  // rule ornament
  ctx.strokeStyle = 'rgba(242, 193, 105, 0.75)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(X + 4, 278); ctx.lineTo(X + 430, 278); ctx.stroke();
  ctx.save(); ctx.translate(X + 446, 278); ctx.rotate(Math.PI / 4); ctx.fillStyle = COLORS.gold; ctx.fillRect(-4.4, -4.4, 8.8, 8.8); ctx.restore();
  label(ctx, 'The Lamplighter\u2019s Road', X + 4, 312, COLORS.gold, `italic 600 32px ${FONT.serif}`, 'left', 0.6);

  const para = [
    'One small lantern. Seven sleeping waystones. A valley sinking into the Gloam',
    'before morning. Walk the old road, row the Slowwake, gather glow-moths and',
    'wake every stone before the dark takes the last light of Hollowmere.',
  ];
  ctx.font = `500 16.5px ${FONT.serif}`;
  ctx.fillStyle = 'rgba(240, 229, 206, 0.88)';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < para.length; i++) ctx.fillText(para[i], X + 4, 360 + i * 26);

  // menu
  const menu = menuLayout(g);
  for (let i = 0; i < menu.items.length; i++) drawMenuButton(ctx, menu.items[i], i === g.menuIndex, time);

  // controls strip
  ctx.save();
  ctx.textBaseline = 'middle';
  let x = X + 4;
  const y = VIEW_H - 64;
  label(ctx, 'HOW TO WALK', X + 4, y - 26, 'rgba(242, 193, 105, 0.8)', `700 10.5px ${FONT.ui}`, 'left', 2.2);
  for (const [k, d] of [['WASD', 'move'], ['Shift', 'hasten'], ['E', 'interact / talk'], ['Space', 'flare'], ['M', 'map'], ['Esc', 'pause']]) {
    x += keycap(ctx, k, x, y, 12) + 6;
    ctx.font = `600 12.5px ${FONT.ui}`;
    ctx.fillStyle = 'rgba(234, 217, 182, 0.78)';
    ctx.textAlign = 'left';
    ctx.fillText(d, x, y + 0.5);
    x += ctx.measureText(d).width + 18;
  }
  ctx.restore();

  label(ctx, 'Wickwake \u00b7 v1.0 \u00b7 an original open-world tale for make.fun', X + 4, VIEW_H - 26, 'rgba(234, 217, 182, 0.5)', `500 12px ${FONT.ui}`, 'left', 0.4);
  // "press enter" breathing hint on the right
  const breathe = 0.55 + 0.45 * Math.sin(time * 2.2);
  label(ctx, 'Enter \u2014 confirm', VIEW_W - 44, VIEW_H - 30, `rgba(247, 236, 210, ${(0.45 + 0.35 * breathe).toFixed(3)})`, `600 13px ${FONT.ui}`, 'right', 1.2);
}

// ------------------------------------------------------------------ pause
export function drawPause(ctx, g, env) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 10, 20, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 460, h = 470, x = VIEW_W / 2 - w / 2, y = 140;
  glassPanel(ctx, x, y, w, h, 18, 0.86);
  label(ctx, 'A BREATH BY THE LANTERN', VIEW_W / 2, y + 42, COLORS.gold, `700 11.5px ${FONT.ui}`, 'center', 3);
  label(ctx, 'Paused', VIEW_W / 2, y + 82, COLORS.cream, `700 40px ${FONT.serif}`, 'center', 1);
  ctx.strokeStyle = 'rgba(242, 193, 105, 0.45)';
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(x + 70, y + 118); ctx.lineTo(x + w - 70, y + 118); ctx.stroke();
  label(ctx, `${env.timeText} \u00b7 ${env.label} \u00b7 Day ${g.day}`, VIEW_W / 2, y + 140, 'rgba(234, 217, 182, 0.78)', `600 13.5px ${FONT.ui}`, 'center', 0.6);
  const menu = menuLayout(g);
  for (let i = 0; i < menu.items.length; i++) drawMenuButton(ctx, menu.items[i], i === g.menuIndex, g.time);
  label(ctx, 'Wake the waystones before dawn. Your journey saves itself.', VIEW_W / 2, y + h - 34, 'rgba(234, 217, 182, 0.55)', `italic 13px ${FONT.serif}`, 'center');
  ctx.restore();
}

// ------------------------------------------------------------------ dawn epilogue (victory)
export function drawVictory(ctx, g, env, t) {
  const e = clamp(t / 1.4, 0, 1);
  ctx.save();
  // warm wash
  ctx.fillStyle = `rgba(12, 12, 24, ${(0.55 * (1 - e * 0.55)).toFixed(3)})`;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const gr = ctx.createRadialGradient(VIEW_W / 2, 40, 40, VIEW_W / 2, 40, 900);
  gr.addColorStop(0, `rgba(255, 214, 150, ${(0.34 * e).toFixed(3)})`);
  gr.addColorStop(0.5, `rgba(255, 170, 110, ${(0.12 * e).toFixed(3)})`);
  gr.addColorStop(1, 'rgba(255, 150, 90, 0)');
  ctx.fillStyle = gr;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  ctx.globalAlpha = e;
  label(ctx, 'DAWN OVER HOLLOWMERE', VIEW_W / 2, 92, COLORS.gold, `700 14px ${FONT.ui}`, 'center', 5);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 52px ${FONT.serif}`;
  try { ctx.letterSpacing = '1.5px'; } catch (e2) { /* ignore */ }
  ctx.lineJoin = 'round';
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(16, 12, 20, 0.55)';
  ctx.strokeText('Morning breaks over the valley', VIEW_W / 2, 152);
  ctx.fillStyle = '#fff1cf';
  ctx.fillText('Morning breaks over the valley', VIEW_W / 2, 152);
  try { ctx.letterSpacing = '0px'; } catch (e2) { /* ignore */ }
  ctx.restore();
  label(ctx, 'Seven waystones burn, the Gloam thins to mist, and the road remembers its lamplighter.', VIEW_W / 2, 200, 'rgba(247, 236, 210, 0.9)', `italic 500 17.5px ${FONT.serif}`, 'center');

  // stats card
  const cw = 840, ch = 142, cx = VIEW_W / 2 - cw / 2, cy = 240;
  glassPanel(ctx, cx, cy, cw, ch, 16, 0.72);
  const mins = Math.floor(g.stats.playTime / 60), secs = Math.floor(g.stats.playTime % 60);
  const stats = [
    ['TIME ABLAZE', `${mins}:${String(secs).padStart(2, '0')}`],
    ['GLOW-MOTHS', `${g.stats.moths} / ${g.world.moths.length}`],
    ['LANTERN', `Level ${g.player.lanternLevel}`],
    ['WISPS SCATTERED', `${g.stats.wisps}`],
    ['STEPS', `${g.stats.steps}`],
  ];
  for (let i = 0; i < stats.length; i++) {
    const sx = cx + (cw / stats.length) * (i + 0.5);
    label(ctx, stats[i][0], sx, cy + 44, 'rgba(234, 217, 182, 0.62)', `700 10.5px ${FONT.ui}`, 'center', 1.8);
    label(ctx, stats[i][1], sx, cy + 86, COLORS.gold, `700 31px ${FONT.serif}`, 'center', 0.5);
    if (i > 0) {
      ctx.strokeStyle = 'rgba(242, 193, 105, 0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(cx + (cw / stats.length) * i, cy + 30); ctx.lineTo(cx + (cw / stats.length) * i, cy + ch - 30); ctx.stroke();
    }
  }
  label(ctx, 'Hollowmere will keep its lamps lit for the next traveller who wanders in at dusk.', VIEW_W / 2, 424, 'rgba(247, 236, 210, 0.8)', `500 15.5px ${FONT.serif}`, 'center');
  const menu = menuLayout(g);
  for (let i = 0; i < menu.items.length; i++) drawMenuButton(ctx, menu.items[i], i === g.menuIndex, g.time, true);
  label(ctx, 'Thank you for keeping the light.', VIEW_W / 2, VIEW_H - 34, 'rgba(242, 193, 105, 0.72)', `italic 600 14px ${FONT.serif}`, 'center', 0.6);
  ctx.restore();
  void lanternRadius;
}

/** Advance an open dialogue; closes it after the last line. */
export function advanceDialogue(g) {
  if (!g.dialogue) return;
  const d = g.dialogue;
  const line = d.npc.lines[d.line];
  const shown = Math.floor((d.t || 0) * 58);
  if (shown < line.length) { d.t = 99; return; }
  d.line += 1;
  d.t = 0;
  if (d.line >= d.npc.lines.length) g.dialogue = null;
}