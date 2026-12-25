// The hand-drawn map of Hollowmere: parchment chart, fog-of-war for ground never walked,
// roads, water, landmark glyphs, waystone pips, glow-moths, the lamplighter's trail and the quest ledger.

import { VIEW_W, VIEW_H, FONT, COLORS } from './config.js';
import { TAU, clamp, makeRng, easeOutCubic } from './rng.js';
import { WORLD_W, WORLD_H, REGIONS, LAKE, RIVER } from './worlddata.js';
import { litCount, nearestUnlit } from './world.js';

const PAPER = { x: 42, y: 34, w: 924, h: 652 };
const MAP = { x: 118, y: 102, w: 772, h: 564 };
const PANEL = { x: 982, y: 34, w: 258, h: 652 };
const S = MAP.w / WORLD_W; // uniform scale (564/3800 ≈ 0.1484)
const CELL = 80;

// deterministic speckles and hatch direction
const speckRng = makeRng(771);
const SPECKS = Array.from({ length: 300 }, () => ({ x: speckRng(), y: speckRng(), r: 0.4 + speckRng() * 1.1, a: 0.04 + speckRng() * 0.09 }));

const mx = (wx) => MAP.x + wx * S;
const my = (wy) => MAP.y + wy * S;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function strokeSamples(ctx, samples, width, style, dash) {
  if (!samples || samples.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(samples[0].x, samples[0].y);
  for (let i = 1; i < samples.length; i++) ctx.lineTo(samples[i].x, samples[i].y);
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = style;
  if (dash) ctx.setLineDash(dash);
  ctx.stroke();
  ctx.setLineDash([]);
}

// ------------------------------------------------------------------ small glyphs (shared with the legend)
export function drawGlyph(ctx, kind, x, y, t = 0, lit = true) {
  ctx.save();
  ctx.translate(x, y);
  switch (kind) {
    case 'waystoneLit': {
      // flame
      ctx.fillStyle = 'rgba(255, 206, 120, 0.35)';
      ctx.beginPath(); ctx.arc(0, 0, 9, 0, TAU); ctx.fill();
      ctx.fillStyle = '#e0912f';
      ctx.beginPath();
      ctx.moveTo(0, -7); ctx.quadraticCurveTo(5.4, -1, 4, 3.4); ctx.quadraticCurveTo(2.4, 6.4, 0, 6.4);
      ctx.quadraticCurveTo(-2.4, 6.4, -4, 3.4); ctx.quadraticCurveTo(-5.4, -1, 0, -7);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff0c2';
      ctx.beginPath(); ctx.ellipse(0, 2.4, 2, 3.2, 0, 0, TAU); ctx.fill();
      break;
    }
    case 'waystoneDark': {
      ctx.fillStyle = '#eadcb9';
      ctx.strokeStyle = '#4d3c2a';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(0, 0, 6, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#4d3c2a';
      ctx.beginPath(); ctx.arc(0, 0, 2, 0, TAU); ctx.fill();
      break;
    }
    case 'next': {
      const p = 0.5 + 0.5 * Math.sin(t * 4);
      ctx.strokeStyle = `rgba(200, 138, 52, ${(0.5 + 0.4 * p).toFixed(3)})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(0, 0, 8 + p * 3.2, 0, TAU); ctx.stroke();
      ctx.fillStyle = '#f2c169';
      ctx.beginPath(); ctx.arc(0, 0, 3.4, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#4d3c2a'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(0, 0, 3.4, 0, TAU); ctx.stroke();
      break;
    }
    case 'player': {
      const p = 0.5 + 0.5 * Math.sin(t * 3.4);
      ctx.strokeStyle = `rgba(242, 193, 105, ${(0.55 + 0.35 * p).toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 8 + p * 3, 0, TAU); ctx.stroke();
      ctx.fillStyle = '#c0432c';
      ctx.beginPath(); ctx.arc(0, 0, 4.6, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(0, 0, 4.6, 0, TAU); ctx.stroke();
      break;
    }
    case 'moth': {
      ctx.fillStyle = '#58b6d6';
      ctx.beginPath(); ctx.ellipse(-2.8, -0.6, 3.2, 1.8, -0.5, 0, TAU); ctx.ellipse(2.8, -0.6, 3.2, 1.8, 0.5, 0, TAU); ctx.fill();
      ctx.fillStyle = '#1e5a70';
      ctx.beginPath(); ctx.ellipse(0, 0, 1.2, 2.2, 0, 0, TAU); ctx.fill();
      break;
    }
    case 'bloom': {
      ctx.fillStyle = '#d98a2e';
      ctx.beginPath(); ctx.moveTo(0, -6); ctx.quadraticCurveTo(4.4, -1, 2.4, 3); ctx.quadraticCurveTo(0, 5, -2.4, 3); ctx.quadraticCurveTo(-4.4, -1, 0, -6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffe6a8';
      ctx.beginPath(); ctx.arc(0, 0.6, 1.5, 0, TAU); ctx.fill();
      break;
    }
    case 'npc': {
      ctx.fillStyle = '#6a4526';
      ctx.beginPath(); ctx.arc(0, -1, 3.4, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-5, 4.4); ctx.quadraticCurveTo(0, -1.4, 5, 4.4); ctx.closePath(); ctx.fill();
      break;
    }
    case 'road': {
      ctx.strokeStyle = '#5e4127'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(11, 0); ctx.stroke();
      ctx.setLineDash([]);
      break;
    }
    case 'trail': {
      ctx.strokeStyle = '#b5482f'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-11, 2); ctx.quadraticCurveTo(-3, -4, 4, 1); ctx.quadraticCurveTo(8, 3, 11, -1); ctx.stroke();
      break;
    }
    case 'water': {
      ctx.fillStyle = '#3f8189';
      rr(ctx, -10, -6, 20, 12, 3); ctx.fill();
      ctx.strokeStyle = 'rgba(235, 244, 240, 0.65)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(-6, -1); ctx.quadraticCurveTo(-2, -3.4, 2, -1); ctx.quadraticCurveTo(5, 0.8, 7, -0.6); ctx.stroke();
      break;
    }
    case 'home': {
      ctx.fillStyle = '#4d3c2a';
      ctx.fillRect(-1.2, -2, 2.4, 8);
      ctx.fillStyle = '#f2c169';
      ctx.beginPath(); ctx.arc(0, -4.4, 3.6, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ff9c4a';
      ctx.beginPath(); ctx.arc(0, -4.4, 1.8, 0, TAU); ctx.fill();
      break;
    }
    default: break;
  }
  ctx.restore();
}

// ------------------------------------------------------------------ landmark icons on the chart
function drawLandmarkGlyph(ctx, lm, t) {
  const x = mx(lm.x), y = my(lm.y);
  ctx.save();
  ctx.translate(x, y);
  const ink = '#3a2b1d';
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = ink;
  ctx.lineCap = 'round';
  switch (lm.kind) {
    case 'marrow':
      drawGlyph(ctx, 'home', 0, -2, t);
      break;
    case 'windmill':
      ctx.fillStyle = '#4a3826';
      ctx.beginPath(); ctx.moveTo(-3.6, 7); ctx.lineTo(-2.2, -4); ctx.lineTo(2.2, -4); ctx.lineTo(3.6, 7); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#3a2b1d';
      for (let i = 0; i < 4; i++) {
        ctx.save(); ctx.translate(0, -4); ctx.rotate(i * Math.PI / 2 + 0.5 + Math.sin(t * 0.6) * 0.15);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -9); ctx.stroke();
        ctx.fillStyle = 'rgba(247, 236, 210, 0.85)';
        ctx.beginPath(); ctx.moveTo(0.6, -4); ctx.lineTo(0.6, -9); ctx.lineTo(3.6, -7.4); ctx.lineTo(3.4, -3.4); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
      break;
    case 'abbey':
      ctx.fillStyle = '#4a3826';
      ctx.fillRect(-6, -2, 12, 9);
      ctx.beginPath(); ctx.moveTo(-6, -2); ctx.lineTo(0, -8); ctx.lineTo(6, -2); ctx.closePath(); ctx.fill();
      ctx.fillRect(-1.2, -12, 2.4, 7);
      ctx.fillStyle = '#e9d7b2';
      ctx.beginPath(); ctx.moveTo(-2.4, 7); ctx.lineTo(-2.4, 2.6); ctx.quadraticCurveTo(0, 0, 2.4, 2.6); ctx.lineTo(2.4, 7); ctx.closePath(); ctx.fill();
      break;
    case 'spire':
      ctx.fillStyle = '#4a3826';
      ctx.beginPath(); ctx.moveTo(-4.6, 8); ctx.lineTo(-2.4, -8); ctx.lineTo(0, -13); ctx.lineTo(2.4, -8); ctx.lineTo(4.6, 8); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(247, 236, 210, 0.8)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(-2.2, -1); ctx.lineTo(2.2, -1); ctx.moveTo(-2.8, 3.4); ctx.lineTo(2.8, 3.4); ctx.stroke();
      break;
    case 'stones': {
      ctx.fillStyle = '#4a3826';
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU + 0.28;
        ctx.beginPath(); ctx.ellipse(Math.cos(a) * 7, Math.sin(a) * 4.2, 1.9, 2.6, 0, 0, TAU); ctx.fill();
      }
      break;
    }
    case 'bell':
      ctx.fillStyle = '#4a3826';
      ctx.beginPath(); ctx.moveTo(-4.6, 3); ctx.quadraticCurveTo(-4.6, -6, 0, -6.4); ctx.quadraticCurveTo(4.6, -6, 4.6, 3); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(0, 4.6, 1.6, 0, TAU); ctx.fill();
      ctx.fillStyle = '#e9d7b2'; ctx.beginPath(); ctx.arc(0, 5, 0.7, 0, TAU); ctx.fill();
      break;
    case 'kiln':
      ctx.fillStyle = '#5a3a26';
      ctx.beginPath(); ctx.moveTo(-4.6, 8); ctx.quadraticCurveTo(-6.6, 0, -1.6, -7); ctx.lineTo(1.6, -7); ctx.quadraticCurveTo(6.6, 0, 4.6, 8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ff9c4a';
      ctx.beginPath(); ctx.moveTo(-2.4, 8); ctx.quadraticCurveTo(-2.8, 3.4, 0, 1); ctx.quadraticCurveTo(2.8, 3.4, 2.4, 8); ctx.closePath(); ctx.fill();
      break;
    case 'elder':
      ctx.fillStyle = '#4d3c2a'; ctx.fillRect(-1.8, 1, 3.6, 7);
      ctx.fillStyle = '#41573c';
      ctx.beginPath(); ctx.arc(0, -3.4, 7.6, 0, TAU); ctx.arc(-5, -0.4, 4.4, 0, TAU); ctx.arc(5, -0.4, 4.4, 0, TAU); ctx.fill();
      break;
    case 'ferry':
      ctx.fillStyle = '#4a3826';
      ctx.beginPath(); ctx.moveTo(-7, 0); ctx.quadraticCurveTo(0, 6, 8, 0); ctx.quadraticCurveTo(0, 3.4, -7, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#4a3826'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -8); ctx.lineTo(4, -5); ctx.stroke();
      ctx.strokeStyle = 'rgba(58, 43, 29, 0.6)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(-8, 4.4); ctx.quadraticCurveTo(-5, 2.8, -2, 4.4); ctx.moveTo(2, 5); ctx.quadraticCurveTo(5, 3.4, 8, 5); ctx.stroke();
      break;
    case 'isle':
      ctx.fillStyle = '#41573c';
      ctx.beginPath(); ctx.ellipse(0, 1, 8.4, 5, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#4a3826';
      ctx.beginPath(); ctx.moveTo(-2, -2); ctx.lineTo(0, -8); ctx.lineTo(2, -2); ctx.closePath(); ctx.fill();
      break;
    case 'cairn':
      ctx.fillStyle = '#4a3826';
      ctx.beginPath(); ctx.ellipse(0, 4, 5.2, 2.2, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(0.4, 1, 3.8, 1.9, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(-0.2, -1.8, 2.6, 1.7, 0, 0, TAU); ctx.fill();
      break;
    default: break;
  }
  ctx.restore();
}

const LM_LABEL = {
  marrow: ['Marrow Lamp', 0, 19, 'center'],
  windmill: ['The Wake-Sails', 0, -16, 'center'],
  abbey: ['Mossgate Abbey', 0, -21, 'center'],
  spire: ['The Spire', 12, -8, 'left'],
  stones: ['Nine Stones', 0, 15, 'center'],
  bell: ['Drowned Bell', 0, 18, 'center'],
  kiln: ['Emberkiln', 0, 20, 'center'],
  elder: ['Elder Bough', 0, 17, 'center'],
  ferry: ['Brann\u2019s Rest', 0, 18, 'center'],
  isle: ['Hushed Isle', 0, 18, 'center'],
  cairn: ['Wayfarer\u2019s Cairn', 0, -9, 'center'],
};

// ------------------------------------------------------------------ the map proper
function drawChart(ctx, g, env, t) {
  const world = g.world, terr = world.terr, p = g.player;

  // paper
  rr(ctx, PAPER.x, PAPER.y, PAPER.w, PAPER.h, 10);
  const pg = ctx.createLinearGradient(PAPER.x, PAPER.y, PAPER.x + PAPER.w, PAPER.y + PAPER.h);
  pg.addColorStop(0, '#efdfbd');
  pg.addColorStop(0.5, '#e6d3aa');
  pg.addColorStop(1, '#d8c294');
  ctx.fillStyle = pg;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#3b2c1e';
  ctx.stroke();
  rr(ctx, PAPER.x + 7, PAPER.y + 7, PAPER.w - 14, PAPER.h - 14, 6);
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(59, 44, 30, 0.55)';
  ctx.stroke();

  // title cartouche
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#33261a';
  ctx.font = `700 25px ${FONT.serif}`;
  try { ctx.letterSpacing = '7px'; } catch (e) { /* older canvas */ }
  ctx.fillText('HOLLOWMERE', PAPER.x + PAPER.w / 2, PAPER.y + 33);
  try { ctx.letterSpacing = '1px'; } catch (e) { /* ignore */ }
  ctx.font = `italic 12.5px ${FONT.serif}`;
  ctx.fillStyle = 'rgba(74, 56, 38, 0.85)';
  ctx.fillText('~ the valley of the Lamplighter\u2019s Road ~', PAPER.x + PAPER.w / 2, PAPER.y + 54);
  try { ctx.letterSpacing = '0px'; } catch (e) { /* ignore */ }
  // little flame ornaments beside the cartouche
  drawGlyph(ctx, 'waystoneLit', PAPER.x + 196, PAPER.y + 35);
  drawGlyph(ctx, 'waystoneLit', PAPER.x + PAPER.w - 196, PAPER.y + 35);
  ctx.restore();

  // ---- map content clipped to the chart frame
  ctx.save();
  rr(ctx, MAP.x, MAP.y, MAP.w, MAP.h, 4);
  ctx.clip();
  ctx.fillStyle = '#d3bd8d';
  ctx.fillRect(MAP.x, MAP.y, MAP.w, MAP.h);

  // region washes (world-space transform)
  ctx.save();
  ctx.translate(MAP.x, MAP.y);
  ctx.scale(S, S);
  for (const r of REGIONS) {
    const gr = ctx.createRadialGradient(r.x, r.y, r.r * 0.1, r.x, r.y, r.r * 1.08);
    const [cr, cg, cb] = r.color;
    gr.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, 0.42)`);
    gr.addColorStop(0.72, `rgba(${cr}, ${cg}, ${cb}, 0.26)`);
    gr.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);
    ctx.fillStyle = gr;
    ctx.fillRect(r.x - r.r * 1.1, r.y - r.r * 1.1, r.r * 2.2, r.r * 2.2);
  }
  // faint contour hatching around the ridge and the spire
  ctx.strokeStyle = 'rgba(70, 54, 38, 0.2)';
  ctx.lineWidth = 5;
  for (const [cx, cy, rw, rh] of [[3650, 760, 520, 300], [3650, 760, 360, 200], [2560, 420, 330, 200], [2560, 420, 220, 130]]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rw, rh, -0.08, 0, TAU);
    ctx.stroke();
  }

  // water
  ctx.save();
  ctx.fillStyle = 'rgba(88, 144, 150, 0.92)';
  ctx.fill(terr.path2d.lake);
  ctx.lineWidth = 16;
  ctx.strokeStyle = 'rgba(62, 104, 112, 0.85)';
  ctx.stroke(terr.path2d.lake);
  // lake ripple lines
  ctx.strokeStyle = 'rgba(240, 248, 244, 0.35)';
  ctx.lineWidth = 4;
  for (let k = 0; k < 5; k++) {
    ctx.beginPath();
    ctx.ellipse(LAKE.x - 60 + k * 30, LAKE.y - 40 + k * 34, 300 - k * 40, 90 - k * 12, -0.05, 0.3, 2.4);
    ctx.stroke();
  }
  // isle
  ctx.fillStyle = 'rgba(126, 150, 94, 0.95)';
  ctx.fill(terr.path2d.isle);
  ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(84, 104, 64, 0.9)'; ctx.stroke(terr.path2d.isle);
  // river Slowwake: ribbon following its true control points
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let i = 1; i < RIVER.length; i += 2) {
    const a = RIVER[i - 1], b = RIVER[i];
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = 'rgba(62, 104, 112, 0.85)';
    ctx.lineWidth = (a.w + b.w) * 1.5;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(88, 144, 150, 0.95)';
    ctx.lineWidth = (a.w + b.w) * 1.02;
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();

  // roads & trails
  const ROAD_PATHS = terr.trailSamples;
  strokeSamples(ctx, ROAD_PATHS.oldRoad, 22, 'rgba(92, 64, 38, 0.85)', [34, 26]);
  for (const key of ['spirePath', 'ridgeSouth', 'bellKiln', 'ferryRoad', 'elderTrail', 'lakeTrail']) {
    strokeSamples(ctx, ROAD_PATHS[key], 13, 'rgba(92, 64, 38, 0.72)', [24, 30]);
  }

  // trees: a deterministic thinning of the real forest props
  ctx.fillStyle = 'rgba(52, 74, 50, 0.62)';
  const props = world.props.props;
  for (let i = 0; i < props.length; i += 3) {
    const pr = props[i];
    if (pr.kind !== 'tree' || pr.type === 'dead') continue;
    ctx.beginPath();
    ctx.arc(pr.x, pr.y - 26, pr.type === 'pine' ? 24 : 30, 0, TAU);
    ctx.fill();
  }

  // breadcrumbs already travelled this run
  if (g.trail.length > 1) {
    ctx.beginPath();
    ctx.moveTo(g.trail[0][0], g.trail[0][1]);
    for (let i = 1; i < g.trail.length; i++) ctx.lineTo(g.trail[i][0], g.trail[i][1]);
    ctx.lineWidth = 24;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(181, 72, 47, 0.78)';
    ctx.stroke();
  }
  ctx.restore(); // world-space transform

  // ---- region names (laid out directly in chart coordinates)
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `italic 600 13px ${FONT.serif}`;
  ctx.fillStyle = 'rgba(74, 56, 38, 0.6)';
  try { ctx.letterSpacing = '1.8px'; } catch (e) { /* ignore */ }
  const regionLabels = [
    ['Hearthfield', 218, 600], ['Windmill Downs', 256, 398], ['Mosswood', 512, 342],
    ['Crowsback Ridge', 622, 124], ['Emberkilns', 792, 608],
  ];
  for (const [name, lx, ly] of regionLabels) ctx.fillText(name, lx, ly);
  ctx.font = `italic 600 14px ${FONT.serif}`;
  ctx.fillStyle = 'rgba(24, 62, 70, 0.78)';
  ctx.fillText('Hollowmere', 556, 556);
  try { ctx.letterSpacing = '0px'; } catch (e) { /* ignore */ }
  ctx.restore();

  // ---- landmark glyphs (skipped where a waystone pip already marks the spot) + labels
  const nearWaystone = (lm) => world.waystones.some((w) => {
    const d = Math.hypot(w.x - lm.x, w.y - lm.y);
    if (d < 125) return true;
    return d < 190 && ['windmill', 'abbey', 'spire', 'stones', 'bell', 'kiln'].includes(lm.kind);
  });
  for (const lm of world.landmarks) {
    if (lm.kind === 'fordbridge' || lm.kind === 'plankbridge') {
      ctx.save();
      ctx.translate(mx(lm.x), my(lm.y));
      ctx.rotate(lm.rot);
      ctx.strokeStyle = '#3a2b1d'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-7, -3.2); ctx.lineTo(7, -3.2); ctx.moveTo(-7, 3.2); ctx.lineTo(7, 3.2); ctx.stroke();
      ctx.restore();
      continue;
    }
    if (nearWaystone(lm)) continue;
    drawLandmarkGlyph(ctx, lm, t);
  }
  ctx.save();
  ctx.font = `600 11.5px ${FONT.serif}`;
  ctx.textBaseline = 'middle';
  for (const lm of world.landmarks) {
    const lab = LM_LABEL[lm.kind];
    if (!lab || nearWaystone(lm)) continue;
    ctx.textAlign = lab[3];
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(238, 226, 200, 0.88)';
    ctx.strokeText(lab[0], mx(lm.x) + lab[1], my(lm.y) + lab[2]);
    ctx.fillStyle = '#33261a';
    ctx.fillText(lab[0], mx(lm.x) + lab[1], my(lm.y) + lab[2]);
  }
  ctx.restore();

  // ---- glow-moths & lantern-lilies
  for (const m of world.moths) {
    const x = mx(m.x), y = my(m.y);
    if (m.got) {
      ctx.strokeStyle = 'rgba(36, 92, 112, 0.55)'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.arc(x, y, 3, 0, TAU); ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(88, 182, 214, 0.95)';
      ctx.beginPath(); ctx.arc(x, y, 3.2, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#1e5a70'; ctx.lineWidth = 1; ctx.stroke();
    }
  }
  for (const b of world.blooms) {
    if (b.got) continue;
    ctx.fillStyle = 'rgba(200, 128, 44, 0.95)';
    ctx.beginPath(); ctx.arc(mx(b.x), my(b.y), 2.4, 0, TAU); ctx.fill();
  }

  // ---- npcs
  for (const n of world.npcs) drawGlyph(ctx, 'npc', mx(n.x), my(n.y) - 1, t);

  // ---- fog of war over ground never walked: soft cloud edge, hatch inside
  const cols = Math.ceil(WORLD_W / CELL), rows = Math.ceil(WORLD_H / CELL);
  const fog = new Path2D();
  const cw = CELL * S;
  let fogCount = 0;
  for (let cy = 0; cy < rows; cy++) {
    for (let cx = 0; cx < cols; cx++) {
      if (g.visited[cy * cols + cx]) continue;
      fog.rect(MAP.x + cx * cw - 0.6, MAP.y + cy * cw - 0.6, cw + 1.2, cw + 1.2);
      fogCount++;
    }
  }
  if (fogCount > 0) {
    // blurred cloud edge, then a second pass so the interior stays opaque
    ctx.save();
    ctx.filter = 'blur(4px)';
    ctx.fillStyle = 'rgba(241, 229, 202, 0.98)';
    ctx.fill(fog);
    ctx.restore();
    ctx.save();
    ctx.fillStyle = 'rgba(241, 229, 202, 0.7)';
    ctx.fill(fog);
    ctx.restore();
    ctx.save();
    ctx.clip(fog);
    ctx.strokeStyle = 'rgba(128, 102, 66, 0.2)';
    ctx.lineWidth = 1;
    for (let k = -MAP.h; k < MAP.w + MAP.h; k += 9) {
      ctx.beginPath();
      ctx.moveTo(MAP.x + k, MAP.y);
      ctx.lineTo(MAP.x + k - MAP.h, MAP.y + MAP.h);
      ctx.stroke();
    }
    // soft blotches so the fog reads as clouded parchment rather than tiles
    for (let i = 0; i < 18; i++) {
      const bx = MAP.x + ((i * 157.3) % MAP.w);
      const by = MAP.y + ((i * 89.7) % MAP.h);
      const gr = ctx.createRadialGradient(bx, by, 0, bx, by, 70);
      gr.addColorStop(0, 'rgba(220, 201, 164, 0.4)');
      gr.addColorStop(1, 'rgba(220, 201, 164, 0)');
      ctx.fillStyle = gr;
      ctx.fillRect(bx - 70, by - 70, 140, 140);
    }
    ctx.restore();
    // 'uncharted' notes
    ctx.save();
    ctx.font = `italic 13px ${FONT.serif}`;
    ctx.fillStyle = 'rgba(110, 86, 54, 0.62)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const notes = [[4520, 900], [4300, 1900], [1500, 650], [3300, 3560], [300, 1950], [4820, 3150]];
    for (const [wx, wy] of notes) {
      const cxi = Math.floor(wx / CELL), cyi = Math.floor(wy / CELL);
      if (cxi < cols && cyi < rows && !g.visited[cyi * cols + cxi]) ctx.fillText('uncharted', mx(wx), my(wy));
    }
    ctx.restore();
  }

  // ---- waystones on top of the fog (the names sit on small parchment plaques)
  const next = nearestUnlit(world, p.x, p.y);
  for (let i = 0; i < world.waystones.length; i++) {
    const w = world.waystones[i];
    const x = mx(w.x), y = my(w.y);
    // soft drop shadow so the pip lifts off the fog
    ctx.fillStyle = 'rgba(20, 16, 10, 0.18)';
    ctx.beginPath(); ctx.arc(x + 1, y + 2, 9, 0, TAU); ctx.fill();
    if (w.lit) {
      ctx.fillStyle = 'rgba(255, 190, 100, 0.32)';
      ctx.beginPath(); ctx.arc(x, y, 12, 0, TAU); ctx.fill();
      drawGlyph(ctx, 'waystoneLit', x, y, t);
    } else {
      drawGlyph(ctx, 'waystoneDark', x, y, t);
    }
    if (next && next.w === w) drawGlyph(ctx, 'next', x, y, t);
    ctx.save();
    ctx.font = `${w.lit ? '700' : '600'} 11.5px ${FONT.serif}`;
    const name = `${i + 1}. ${w.name}`;
    const tw = ctx.measureText(name).width;
    const pw = tw + 16, ph = 18;
    const lx = clamp(x - pw / 2, MAP.x + 5, MAP.x + MAP.w - pw - 5);
    let ly = y - 16 - ph / 2;
    if (ly < MAP.y + 5) ly = y + 15;
    ctx.save();
    ctx.shadowColor = 'rgba(20, 14, 6, 0.3)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 1.5;
    rr(ctx, lx, ly, pw, ph, 4);
    ctx.fillStyle = w.lit ? 'rgba(253, 243, 219, 0.97)' : 'rgba(243, 233, 209, 0.96)';
    ctx.fill();
    ctx.restore();
    rr(ctx, lx, ly, pw, ph, 4);
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = w.lit ? 'rgba(186, 116, 36, 0.9)' : 'rgba(74, 56, 38, 0.6)';
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = w.lit ? '#8a4c12' : '#3f3022';
    ctx.fillText(name, lx + pw / 2, ly + ph / 2 + 0.6);
    if (next && next.w === w) {
      ctx.font = `italic 600 10.5px ${FONT.serif}`;
      const tag = 'nearest dark stone';
      const gw = ctx.measureText(tag).width + 14;
      const gx2 = clamp(x - gw / 2, MAP.x + 5, MAP.x + MAP.w - gw - 5);
      rr(ctx, gx2, y + 14, gw, 16, 4);
      ctx.fillStyle = 'rgba(252, 232, 206, 0.96)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(164, 66, 28, 0.75)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#a4421c';
      ctx.fillText(tag, gx2 + gw / 2, y + 22.6);
    }
    ctx.restore();
  }

  // ---- player marker + view ring on top of fog
  const px = mx(p.x), py = my(p.y);
  ctx.save();
  const pv = 0.5 + 0.5 * Math.sin(t * 3.4);
  ctx.strokeStyle = `rgba(242, 193, 105, ${(0.5 + 0.3 * pv).toFixed(3)})`;
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(px, py, 24, 0, TAU); ctx.stroke();
  drawGlyph(ctx, 'player', px, py, t);
  ctx.font = `700 12.5px ${FONT.serif}`;
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round'; ctx.lineWidth = 3.5;
  ctx.strokeStyle = 'rgba(242, 231, 206, 0.9)';
  ctx.strokeText('You', px, py + 22);
  ctx.fillStyle = '#8f2f1c';
  ctx.fillText('You', px, py + 22);
  ctx.restore();

  // paper grain + folds, on top of everything in the chart
  for (const sp of SPECKS) {
    ctx.fillStyle = `rgba(84, 62, 38, ${sp.a.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(PAPER.x + 10 + sp.x * (PAPER.w - 20), PAPER.y + 10 + sp.y * (PAPER.h - 20), sp.r, 0, TAU);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(84, 62, 38, 0.12)';
  ctx.lineWidth = 1.5;
  for (const fx of [PAPER.x + PAPER.w / 3, PAPER.x + PAPER.w * 2 / 3]) {
    ctx.beginPath(); ctx.moveTo(fx, PAPER.y + 8); ctx.lineTo(fx, PAPER.y + PAPER.h - 8); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(PAPER.x + 8, PAPER.y + PAPER.h / 2); ctx.lineTo(PAPER.x + PAPER.w - 8, PAPER.y + PAPER.h / 2); ctx.stroke();
  ctx.restore();

  // frame around the chart window
  rr(ctx, MAP.x, MAP.y, MAP.w, MAP.h, 4);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#3b2c1e';
  ctx.stroke();

  // compass rose
  const cx = MAP.x + MAP.w - 46, cy = MAP.y + 46;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = 'rgba(235, 221, 190, 0.82)';
  ctx.beginPath(); ctx.arc(0, 0, 26, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(59, 44, 30, 0.7)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(0, 0, 26, 0, TAU); ctx.stroke();
  ctx.fillStyle = '#3b2c1e';
  ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(5, 0); ctx.lineTo(0, 4); ctx.lineTo(-5, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(59, 44, 30, 0.42)';
  ctx.beginPath(); ctx.moveTo(0, 22); ctx.lineTo(-5, 0); ctx.lineTo(0, -4); ctx.lineTo(5, 0); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(0, -4); ctx.lineTo(4, 0); ctx.lineTo(0, 4); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(0, -4); ctx.lineTo(-4, 0); ctx.lineTo(0, 4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3b2c1e';
  ctx.font = `700 11px ${FONT.serif}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('N', 0, -33);
  ctx.restore();

  // scale bar
  ctx.save();
  ctx.fillStyle = 'rgba(59, 44, 30, 0.78)';
  ctx.font = `600 10px ${FONT.ui}`;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const sbx = MAP.x + 14, sby = MAP.y + MAP.h - 16;
  ctx.fillRect(sbx, sby, 100 * S * 4, 2);
  ctx.fillRect(sbx, sby - 4, 2, 8);
  ctx.fillRect(sbx + 100 * S * 4, sby - 4, 2, 8);
  ctx.fillText('400 paces', sbx + 100 * S * 4 + 8, sby);
  ctx.restore();
}

// ------------------------------------------------------------------ quest ledger panel
function drawLedger(ctx, g, env, t) {
  const world = g.world, p = g.player;
  const x = PANEL.x, y = PANEL.y, w = PANEL.w, h = PANEL.h;
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = 'rgba(19, 21, 32, 0.86)';
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = 'rgba(242, 193, 105, 0.55)';
  ctx.stroke();
  rr(ctx, x + 5, y + 5, w - 10, h - 10, 10);
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(242, 193, 105, 0.2)';
  ctx.stroke();

  const lx = x + 20;
  let cy = y + 34;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.gold;
  ctx.font = `700 12px ${FONT.ui}`;
  try { ctx.letterSpacing = '2.4px'; } catch (e) { /* ignore */ }
  ctx.fillText('THE LAMPLIGHTER\u2019S ROAD', lx, cy);
  try { ctx.letterSpacing = '0px'; } catch (e) { /* ignore */ }
  cy += 16;
  ctx.strokeStyle = 'rgba(242, 193, 105, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(lx, cy); ctx.lineTo(x + w - 20, cy); ctx.stroke();

  // quest
  cy += 26;
  ctx.fillStyle = COLORS.cream;
  ctx.font = `600 16px ${FONT.serif}`;
  ctx.fillText('Wake the seven waystones', lx, cy);
  cy += 18;
  ctx.fillStyle = 'rgba(234, 217, 182, 0.72)';
  ctx.font = `13px ${FONT.serif}`;
  ctx.fillText('before dawn breaks over the valley.', lx, cy);
  // seven pips
  cy += 30;
  const lit = litCount(world);
  for (let i = 0; i < 7; i++) {
    const sx = lx + 12 + i * 31.5;
    if (i < lit) drawGlyph(ctx, 'waystoneLit', sx, cy, t);
    else drawGlyph(ctx, 'waystoneDark', sx, cy, t);
  }
  cy += 24;
  ctx.fillStyle = COLORS.gold;
  ctx.font = `700 12.5px ${FONT.ui}`;
  ctx.fillText(`${lit} of 7 woken`, lx, cy);
  if (lit === 6) {
    ctx.fillStyle = COLORS.ember;
    ctx.font = `italic 12px ${FONT.serif}`;
    ctx.fillText('\u2014 one flame to go', lx + 92, cy);
  }
  cy += 14;
  ctx.strokeStyle = 'rgba(242, 193, 105, 0.22)';
  ctx.beginPath(); ctx.moveTo(lx, cy); ctx.lineTo(x + w - 20, cy); ctx.stroke();

  // legend
  cy += 24;
  ctx.fillStyle = 'rgba(242, 193, 105, 0.85)';
  ctx.font = `700 11px ${FONT.ui}`;
  try { ctx.letterSpacing = '2px'; } catch (e) { /* ignore */ }
  ctx.fillText('LEGEND', lx, cy);
  try { ctx.letterSpacing = '0px'; } catch (e) { /* ignore */ }
  cy += 22;
  const rows = [
    ['player', 'You, the lamplighter'],
    ['waystoneLit', 'Waystone woken'],
    ['waystoneDark', 'Waystone still dark'],
    ['next', 'Nearest dark stone'],
    ['moth', 'Glow-moth (3 \u2192 lantern level)'],
    ['bloom', 'Lantern-lily (oil)'],
    ['npc', 'Lanternfolk'],
    ['road', 'Old road & trails'],
    ['trail', 'Your trail tonight'],
    ['water', 'Hollowmere & Slowwake'],
  ];
  ctx.font = `12.5px ${FONT.ui}`;
  for (const [kind, label] of rows) {
    drawGlyph(ctx, kind, lx + 10, cy, t);
    ctx.fillStyle = 'rgba(240, 229, 206, 0.94)';
    ctx.fillText(label, lx + 30, cy + 0.5);
    cy += 23.5;
  }
  cy -= 4;
  ctx.strokeStyle = 'rgba(242, 193, 105, 0.22)';
  ctx.beginPath(); ctx.moveTo(lx, cy); ctx.lineTo(x + w - 20, cy); ctx.stroke();

  // tonight's tally
  cy += 22;
  ctx.fillStyle = 'rgba(242, 193, 105, 0.85)';
  ctx.font = `700 11px ${FONT.ui}`;
  try { ctx.letterSpacing = '2px'; } catch (e) { /* ignore */ }
  ctx.fillText('TONIGHT', lx, cy);
  try { ctx.letterSpacing = '0px'; } catch (e) { /* ignore */ }
  cy += 24;
  const stat = (label, value, col) => {
    ctx.fillStyle = 'rgba(234, 217, 182, 0.62)';
    ctx.font = `12.5px ${FONT.ui}`;
    ctx.textAlign = 'left';
    ctx.fillText(label, lx, cy);
    ctx.fillStyle = col || COLORS.cream;
    ctx.font = `700 13px ${FONT.ui}`;
    ctx.textAlign = 'right';
    ctx.fillText(value, x + w - 20, cy);
    ctx.textAlign = 'left';
    cy += 22.5;
  };
  stat('Hour', `${env.timeText} \u00b7 ${env.label}`, COLORS.gold);
  stat('Day', `${g.day}`, COLORS.cream);
  stat('Glow-moths', `${g.stats.moths} / ${world.moths.length}`, COLORS.moth);
  stat('Lantern', `Level ${p.lanternLevel}`, COLORS.gold);
  stat('Lamp oil', `${Math.round(p.oil)} / ${Math.round(100 + (p.lanternLevel - 1) * 16)}`, COLORS.oil);
  stat('Steps taken', `${g.stats.steps}`, COLORS.cream);

  // footer
  ctx.fillStyle = 'rgba(234, 217, 182, 0.66)';
  ctx.font = `italic 12.5px ${FONT.serif}`;
  ctx.textAlign = 'center';
  ctx.fillText('M or Esc \u2014 fold the map', x + w / 2, y + h - 19);
  ctx.textAlign = 'left';
}

/** Full-screen map overlay. `openT` animates 0→1. */
export function drawMap(ctx, g, env, openT = 1) {
  const e = easeOutCubic(clamp(openT, 0, 1));
  ctx.save();
  ctx.fillStyle = `rgba(8, 10, 20, ${(0.66 * e).toFixed(3)})`;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.globalAlpha = e;
  // gentle scale-in around the screen centre
  const sc = 0.965 + 0.035 * e;
  ctx.translate(VIEW_W / 2, VIEW_H / 2);
  ctx.scale(sc, sc);
  ctx.translate(-VIEW_W / 2, -VIEW_H / 2);
  // drop shadow under the paper
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 10;
  rr(ctx, PAPER.x, PAPER.y, PAPER.w, PAPER.h, 10);
  ctx.fillStyle = '#e6d3aa';
  ctx.fill();
  ctx.restore();
  drawChart(ctx, g, env, g.time);
  drawLedger(ctx, g, env, g.time);
  ctx.restore();
}

export { COLORS };