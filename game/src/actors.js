// Everyone who stands or floats in the world: the lamplighter, the skiff, waystones, moths,
// lantern-lilies and the three lanternfolk, each painted by hand in code.

import { TAU, clamp } from './rng.js';
import { COLORS, PLAYER } from './config.js';

// ------------------------------------------------------------------ lantern anchor
export function lanternAnchor(p) {
  const bob = p.moving ? Math.abs(Math.sin(p.walkPhase * Math.PI)) * 2 : Math.sin(p.walkPhase + p.x * 0.01) * 0.7;
  const sway = Math.sin(p.walkPhase * TAU) * 2.4;
  if (p.onBoat) return { x: p.x + 24, y: p.y - 30 };
  switch (p.facing) {
    case 'up': return { x: p.x - 11 + sway * 0.2, y: p.y - 30 - bob };
    case 'left': return { x: p.x - 17 + sway * 0.3, y: p.y - 26 - bob };
    case 'right': return { x: p.x + 17 + sway * 0.3, y: p.y - 26 - bob };
    default: return { x: p.x + 12 + sway * 0.3, y: p.y - 23 - bob };
  }
}

// ------------------------------------------------------------------ the Lamplighter
export function drawPlayer(ctx, g, env, time) {
  const p = g.player;
  if (p.onBoat) return;
  const sh = env.shadow;
  const bob = p.moving ? Math.abs(Math.sin(p.walkPhase * Math.PI)) * 2 : Math.sin(time * 1.6) * 0.7;
  const stride = p.moving ? Math.sin(p.walkPhase * TAU) : 0;
  const speedLean = clamp((p.speedNow || 0) / 220, 0, 1) * 0.09 * (p.facing === 'right' ? 1 : p.facing === 'left' ? -1 : 0);

  ctx.save();
  ctx.translate(p.x, p.y);
  // shadow
  ctx.fillStyle = `rgba(10, 12, 26, ${clamp(sh.a * 0.9, 0, 1).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(sh.dx * 12, 1 + sh.dy * 8, 13, 5.2, 0, 0, TAU);
  ctx.fill();

  ctx.translate(0, -bob);
  ctx.rotate(speedLean);
  if (p.hurtCd > 0.45 && Math.floor(time * 16) % 2 === 0) ctx.globalAlpha = 0.55;

  const left = p.facing === 'left';
  const back = p.facing === 'up';
  ctx.save();
  if (left) ctx.scale(-1, 1);

  // boots
  ctx.fillStyle = '#2e241d';
  const step = stride * 4.2;
  ctx.beginPath();
  ctx.ellipse(-4 + step, -1, 3.6, 2.6, 0, 0, TAU);
  ctx.ellipse(4.5 - step, -1, 3.6, 2.6, 0, 0, TAU);
  ctx.fill();

  // cloak body
  ctx.fillStyle = p.hasten ? '#d9a04c' : '#c98f43';
  ctx.beginPath();
  ctx.moveTo(-8.4, -35);
  ctx.quadraticCurveTo(-11.5, -22, -11 - stride * 1.6, -7);
  ctx.quadraticCurveTo(-5, -4.4 + stride * 0.8, 0, -6.4);
  ctx.quadraticCurveTo(6, -4.6 - stride * 0.8, 11 + stride * 1.6, -7);
  ctx.quadraticCurveTo(11.5, -22, 8.4, -35);
  ctx.closePath();
  ctx.fill();
  // cloak shade and fold
  ctx.fillStyle = 'rgba(122, 74, 34, 0.5)';
  ctx.beginPath();
  ctx.moveTo(2.5, -34);
  ctx.quadraticCurveTo(6, -20, 7.5 + stride, -6.6);
  ctx.quadraticCurveTo(11, -12, 9.8, -33);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(90, 54, 24, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-3.5, -30); ctx.quadraticCurveTo(-5, -18, -5.5 - stride * 0.8, -8);
  ctx.moveTo(1.5, -29); ctx.quadraticCurveTo(2, -18, 2 + stride * 0.8, -8);
  ctx.stroke();
  // belt with ember clasp
  ctx.fillStyle = '#4c3320';
  ctx.fillRect(-9, -22, 18, 2.8);
  ctx.fillStyle = '#f6c56c';
  ctx.beginPath();
  ctx.arc(0, -20.6, 2, 0, TAU);
  ctx.fill();

  // crimson scarf trailing behind
  const tail = Math.sin(time * 3 + p.walkPhase) * 2 + (p.moving ? 4 : 0);
  ctx.fillStyle = '#b5482f';
  ctx.beginPath();
  ctx.moveTo(-6, -37);
  ctx.quadraticCurveTo(-15 - tail, -36 + Math.sin(time * 2.4) * 2, -20 - tail * 1.6, -30 + Math.cos(time * 2) * 2);
  ctx.quadraticCurveTo(-13, -30, -5, -33);
  ctx.closePath();
  ctx.fill();

  // head and hood
  if (back) {
    ctx.fillStyle = '#2c5b63';
    ctx.beginPath();
    ctx.arc(0, -41, 8.2, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#3d7279';
    ctx.beginPath();
    ctx.arc(-2, -43.5, 5, 0, TAU);
    ctx.fill();
  } else {
    ctx.fillStyle = '#e5bf95';
    ctx.beginPath();
    ctx.arc(1.6, -40.2, 5.6, 0, TAU);
    ctx.fill();
    // hood: teal cap with a drooping point
    ctx.fillStyle = '#2c5b63';
    ctx.beginPath();
    ctx.moveTo(-7.4, -41);
    ctx.quadraticCurveTo(-7.6, -49.5, 1.2, -50.4);
    ctx.quadraticCurveTo(8.6, -49.4, 8, -42.6);
    ctx.quadraticCurveTo(6.4, -46.6, 1, -46.2);
    ctx.quadraticCurveTo(-3.6, -45.6, -7.4, -41);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-6.4, -46.6);
    ctx.quadraticCurveTo(-13, -47, -15.5 - tail * 0.4, -41);
    ctx.quadraticCurveTo(-10.5, -43, -6, -43);
    ctx.closePath();
    ctx.fill();
    // eye
    ctx.fillStyle = '#2a1f19';
    ctx.beginPath();
    ctx.arc(4.6, -40, 1.15, 0, TAU);
    ctx.fill();
    if (p.facing === 'down') {
      ctx.beginPath();
      ctx.arc(-1.4, -40, 1.15, 0, TAU);
      ctx.fill();
    }
  }

  // staff arm and the held lantern
  const la = lanternAnchor(p);
  let lx = la.x - p.x, ly = la.y - p.y + bob;
  if (left) lx = -lx; // mirrored space
  if (p.facing === 'up') { lx = -lx; }
  ctx.strokeStyle = '#4b3623';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(5, -29);
  ctx.lineTo(lx * 0.72, ly + 4);
  ctx.stroke();
  drawLantern(ctx, lx, ly, time, p.oil <= 0.5, p.flareAnim, 1);
  ctx.restore(); // mirror
  ctx.restore();
}

export function drawLantern(ctx, x, y, time, dry, flare, scale = 1) {
  const sway = Math.sin(time * 2.2) * 0.08;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sway);
  ctx.scale(scale, scale);
  // ring and cap
  ctx.strokeStyle = '#3c2a1b';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, -8.6, 2.6, 0, TAU);
  ctx.stroke();
  ctx.fillStyle = '#4a3320';
  ctx.beginPath();
  ctx.moveTo(-5.2, -6.4); ctx.lineTo(5.2, -6.4); ctx.lineTo(3.4, -8.4); ctx.lineTo(-3.4, -8.4);
  ctx.closePath();
  ctx.fill();
  // glass
  ctx.beginPath();
  ctx.moveTo(-4.2, -6.2); ctx.lineTo(4.2, -6.2); ctx.lineTo(3.4, 5.2); ctx.lineTo(-3.4, 5.2);
  ctx.closePath();
  if (dry) {
    ctx.fillStyle = 'rgba(92, 96, 104, 0.9)';
  } else {
    ctx.fillStyle = flare > 0 ? '#fff2c8' : '#ffd482';
  }
  ctx.fill();
  if (!dry) {
    ctx.fillStyle = flare > 0 ? '#ffffff' : '#fff0c2';
    ctx.beginPath();
    ctx.ellipse(0, 0.6 + Math.sin(time * 9) * 0.5, 1.9 + flare * 1.8, 3.4 + flare * 2.6, 0, 0, TAU);
    ctx.fill();
  }
  // base
  ctx.fillStyle = '#4a3320';
  ctx.fillRect(-4.6, 5, 9.2, 2.4);
  ctx.fillStyle = 'rgba(255, 232, 180, 0.5)';
  ctx.fillRect(-3.6, -5.6, 1.6, 9.6);
  ctx.restore();
}

// ------------------------------------------------------------------ skiff
export function drawBoat(ctx, g, env, time) {
  const boat = g.boat;
  const p = g.player;
  ctx.save();
  ctx.translate(boat.x, boat.y);
  // shadow on the water
  ctx.fillStyle = `rgba(8, 18, 30, ${(0.3 + env.dark * 0.2).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(2, 8, 34, 12, boat.angle, 0, TAU);
  ctx.fill();
  ctx.rotate(boat.angle);
  const row = Math.sin(boat.rowPhase * TAU);
  // hull
  ctx.fillStyle = '#6b472c';
  ctx.beginPath();
  ctx.moveTo(-30, -11);
  ctx.quadraticCurveTo(6, -14, 24, -9);
  ctx.quadraticCurveTo(36, -3, 38, 0);
  ctx.quadraticCurveTo(36, 3, 24, 9);
  ctx.quadraticCurveTo(6, 14, -30, 11);
  ctx.quadraticCurveTo(-25, 0, -30, -11);
  ctx.closePath();
  ctx.fill();
  // inner
  ctx.fillStyle = '#3d2a1a';
  ctx.beginPath();
  ctx.moveTo(-24, -7.4);
  ctx.quadraticCurveTo(6, -10, 22, -6);
  ctx.quadraticCurveTo(31, -2, 32, 0);
  ctx.quadraticCurveTo(31, 2, 22, 6);
  ctx.quadraticCurveTo(6, 10, -24, 7.4);
  ctx.quadraticCurveTo(-19, 0, -24, -7.4);
  ctx.closePath();
  ctx.fill();
  // ribs and gunwale
  ctx.strokeStyle = '#a8794a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-30, -11); ctx.quadraticCurveTo(6, -14, 24, -9); ctx.quadraticCurveTo(36, -3, 38, 0);
  ctx.quadraticCurveTo(36, 3, 24, 9); ctx.quadraticCurveTo(6, 14, -30, 11);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(190, 140, 88, 0.55)';
  ctx.lineWidth = 1.2;
  for (const rx of [-16, -4, 8, 20]) {
    ctx.beginPath();
    ctx.moveTo(rx, -9.6 + Math.abs(rx) * 0.04);
    ctx.lineTo(rx, 9.6 - Math.abs(rx) * 0.04);
    ctx.stroke();
  }
  // prow post + lantern
  ctx.fillStyle = '#4b3421';
  ctx.fillRect(26, -16, 3.6, 16);
  ctx.beginPath();
  ctx.moveTo(27.8, -16); ctx.quadraticCurveTo(34, -20, 38, -15);
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = '#4b3421';
  ctx.stroke();
  drawLantern(ctx, 38, -6, time, false, p.onBoat ? p.flareAnim : 0, 0.82);
  // rower
  if (p.onBoat) {
    const bob = Math.sin(time * 2) * 0.8;
    ctx.save();
    ctx.translate(-6, -8 + bob);
    // seated cloak
    ctx.fillStyle = '#c98f43';
    ctx.beginPath();
    ctx.moveTo(-9, 2);
    ctx.quadraticCurveTo(-8, -14, 0, -17);
    ctx.quadraticCurveTo(8, -14, 9, 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(122, 74, 34, 0.5)';
    ctx.beginPath();
    ctx.moveTo(2, -15); ctx.quadraticCurveTo(7, -8, 7.5, 2); ctx.lineTo(9, 2); ctx.quadraticCurveTo(8, -13, 1, -16.6);
    ctx.closePath();
    ctx.fill();
    // scarf
    ctx.fillStyle = '#b5482f';
    ctx.beginPath();
    ctx.moveTo(-4, -17);
    ctx.quadraticCurveTo(-14, -16 + Math.sin(time * 3) * 2, -20, -10 + Math.cos(time * 2.4) * 2);
    ctx.quadraticCurveTo(-12, -11, -3, -14);
    ctx.closePath();
    ctx.fill();
    // hood
    ctx.fillStyle = '#2c5b63';
    ctx.beginPath();
    ctx.arc(0.5, -21, 7.4, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#3d7279';
    ctx.beginPath();
    ctx.arc(-1, -23.4, 4.4, 0, TAU);
    ctx.fill();
    // hand lantern at the centre of the boat
    drawLantern(ctx, 10, -12, time, p.oil <= 0.5, p.flareAnim, 1);
    ctx.restore();
    // oars
    ctx.strokeStyle = '#5a3f28';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(4, -2);
    ctx.lineTo(-8 + row * 10, -13);
    ctx.moveTo(4, 2);
    ctx.lineTo(-8 + row * 10, 14);
    ctx.stroke();
  } else {
    // oars stowed
    ctx.strokeStyle = '#5a3f28';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-12, -2); ctx.lineTo(14, -5);
    ctx.stroke();
  }
  ctx.restore();
}

// ------------------------------------------------------------------ waystones
export function drawWaystone(ctx, w, env, time) {
  const pulse = w.pulse || 0;
  const sc = 1 + pulse * 0.1;
  ctx.save();
  ctx.translate(w.x, w.y);
  const sh = env.shadow;
  ctx.fillStyle = `rgba(10, 12, 24, ${clamp(sh.a * 0.75, 0, 1).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(sh.dx * 22, 3 + sh.dy * 14, 24, 8, 0, 0, TAU);
  ctx.fill();
  // plinth stones
  ctx.fillStyle = '#6f6d72';
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI + Math.PI * 0.1;
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * 22, 1 + Math.sin(a) * 5, 7, 3.6, 0, 0, TAU);
    ctx.fill();
  }
  ctx.scale(sc, sc);
  // monolith
  const grad = ctx.createLinearGradient(-16, -64, 16, 0);
  if (w.lit) {
    grad.addColorStop(0, '#d8c9a8');
    grad.addColorStop(0.55, '#a89a86');
    grad.addColorStop(1, '#7c7068');
  } else {
    grad.addColorStop(0, '#9aa0ac');
    grad.addColorStop(0.55, '#767c8a');
    grad.addColorStop(1, '#565c6a');
  }
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-15, 0);
  ctx.lineTo(-13, -48);
  ctx.quadraticCurveTo(-12, -61, -3, -66);
  ctx.quadraticCurveTo(10, -63, 14, -46);
  ctx.lineTo(16, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.beginPath();
  ctx.moveTo(-15, 0); ctx.lineTo(-13, -48); ctx.quadraticCurveTo(-12, -61, -3, -66);
  ctx.lineTo(-6, -58); ctx.lineTo(-8, -30); ctx.lineTo(-9, 0);
  ctx.closePath();
  ctx.fill();
  // cracks
  ctx.strokeStyle = 'rgba(40, 42, 54, 0.45)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(6, -58); ctx.lineTo(3, -44); ctx.lineTo(8, -32); ctx.lineTo(5, -16);
  ctx.moveTo(-6, -24); ctx.lineTo(-2, -18);
  ctx.stroke();
  // rune: a spiral sun
  ctx.save();
  ctx.translate(0, -36);
  ctx.strokeStyle = w.lit ? 'rgba(255, 226, 150, 0.98)' : 'rgba(170, 204, 232, 0.55)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (let i = 0; i <= 34; i++) {
    const a = (i / 34) * TAU * 1.55;
    const r = 1 + (i / 34) * 9;
    const x = Math.cos(a) * r, y = Math.sin(a) * r * 1.1;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.fillStyle = w.lit ? 'rgba(255, 240, 190, 0.95)' : 'rgba(190, 216, 240, 0.5)';
  ctx.beginPath();
  ctx.arc(0, 0, 2.2, 0, TAU);
  ctx.fill();
  ctx.restore();
  // flame bowl when woken
  if (w.lit) {
    ctx.fillStyle = '#6b5a48';
    ctx.beginPath();
    ctx.moveTo(-8, -66); ctx.lineTo(8, -66); ctx.lineTo(5, -72); ctx.lineTo(-5, -72);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// ------------------------------------------------------------------ glow-moth
export function drawMoth(ctx, m, time) {
  const y = m.y + Math.sin(time * 2.1 + m.ph) * 4;
  ctx.save();
  ctx.translate(m.x, y);
  const flap = Math.sin(time * 16 + m.ph);
  ctx.fillStyle = 'rgba(196, 236, 255, 0.92)';
  ctx.beginPath();
  ctx.ellipse(-3.4, -1, 4.6, 2 + Math.abs(flap) * 2.2, -0.5, 0, TAU);
  ctx.ellipse(3.4, -1, 4.6, 2 + Math.abs(flap) * 2.2, 0.5, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(244, 252, 255, 0.98)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 1.6, 2.6, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
}

// ------------------------------------------------------------------ lantern-lily
export function drawBloom(ctx, b, time) {
  ctx.save();
  ctx.translate(b.x, b.y);
  if (b.got) {
    // spent stem
    ctx.strokeStyle = 'rgba(96, 118, 82, 0.8)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.quadraticCurveTo(2, -6, 1, -11);
    ctx.stroke();
    ctx.restore();
    return;
  }
  const bob = Math.sin(time * 1.3 + b.ph) * 0.8;
  ctx.strokeStyle = '#5d7a52';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.quadraticCurveTo(-2, -7, 0, -12);
  ctx.stroke();
  // lily leaves
  ctx.fillStyle = 'rgba(86, 116, 76, 0.9)';
  ctx.beginPath();
  ctx.ellipse(-7, -1, 7, 2.6, 0.2, 0, TAU);
  ctx.ellipse(7, 0, 6.4, 2.4, -0.2, 0, TAU);
  ctx.fill();
  // amber bud
  ctx.fillStyle = '#ffc463';
  ctx.beginPath();
  ctx.ellipse(0, -15 + bob, 3.6, 5.2, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#fff0c4';
  ctx.beginPath();
  ctx.ellipse(-0.8, -16.4 + bob, 1.5, 2.4, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
}

// ------------------------------------------------------------------ lanternfolk
const NPC_PALETTE = {
  brann: { coat: '#35565c', trim: '#d9c9a4', hat: '#3b2f2a', skin: '#e0b78f' },
  tilda: { coat: '#8f4a44', trim: '#e9d8ac', hat: '#d9b35c', skin: '#e6c19a' },
  moss: { coat: '#4c6346', trim: '#cfc4a0', hat: '#5e6a52', skin: '#dcb894' },
};

export function drawNpc(ctx, n, env, time) {
  const c = NPC_PALETTE[n.id] || NPC_PALETTE.moss;
  const bob = Math.sin(time * 1.4 + n.x * 0.01) * 0.8;
  const sh = env.shadow;
  ctx.save();
  ctx.translate(n.x, n.y);
  ctx.fillStyle = `rgba(10, 12, 26, ${clamp(sh.a * 0.85, 0, 1).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(sh.dx * 12, 1 + sh.dy * 8, 12.5, 5, 0, 0, TAU);
  ctx.fill();
  ctx.translate(0, -bob);
  // robe
  ctx.fillStyle = c.coat;
  ctx.beginPath();
  ctx.moveTo(-8, -32);
  ctx.quadraticCurveTo(-11, -16, -10, -1);
  ctx.lineTo(10, -1);
  ctx.quadraticCurveTo(11, -16, 8, -32);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.beginPath();
  ctx.moveTo(2, -31); ctx.quadraticCurveTo(6, -16, 6.5, -1); ctx.lineTo(10, -1); ctx.quadraticCurveTo(11, -16, 8, -32);
  ctx.closePath();
  ctx.fill();
  // trim
  ctx.fillStyle = c.trim;
  ctx.fillRect(-8.6, -20, 17.2, 2.2);
  // head
  ctx.fillStyle = c.skin;
  ctx.beginPath();
  ctx.arc(0, -38, 5.8, 0, TAU);
  ctx.fill();
  // hats & beards by character
  if (n.id === 'brann') {
    ctx.fillStyle = c.hat;
    ctx.beginPath();
    ctx.ellipse(0, -42.6, 8.6, 3, 0, 0, TAU);
    ctx.fill();
    ctx.fillRect(-5.4, -47, 10.8, 5);
    ctx.fillStyle = '#e8e2d2';
    ctx.beginPath();
    ctx.moveTo(-5, -35.4); ctx.quadraticCurveTo(0, -22, 5, -35.4); ctx.closePath();
    ctx.fill();
    // oar
    ctx.strokeStyle = '#7a5a38';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(10, -44); ctx.lineTo(14, 2);
    ctx.stroke();
  } else if (n.id === 'tilda') {
    ctx.fillStyle = c.hat;
    ctx.beginPath();
    ctx.ellipse(0, -42.4, 12, 3.4, 0, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-6, -42.4); ctx.quadraticCurveTo(0, -52, 6, -42.4); ctx.closePath();
    ctx.fill();
    // pack
    ctx.fillStyle = '#6d5436';
    ctx.beginPath();
    ctx.roundRect(-17, -32, 8, 20, 3);
    ctx.fill();
    // tin lantern in hand
    drawLantern(ctx, 12, -20, time, false, 0, 0.7);
  } else {
    ctx.fillStyle = c.hat;
    ctx.beginPath();
    ctx.moveTo(-7, -40); ctx.quadraticCurveTo(0, -54, 7, -40); ctx.quadraticCurveTo(0, -45, -7, -40);
    ctx.fill();
    ctx.fillStyle = '#d9d3c4';
    ctx.beginPath();
    ctx.moveTo(-4.6, -35); ctx.quadraticCurveTo(-3, -18, 0, -15); ctx.quadraticCurveTo(3, -18, 4.6, -35);
    ctx.closePath();
    ctx.fill();
    // crooked staff
    ctx.strokeStyle = '#5c4730';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-12, 2); ctx.quadraticCurveTo(-15, -30, -11, -48);
    ctx.quadraticCurveTo(-7, -55, -2, -51);
    ctx.stroke();
  }
  // eyes
  ctx.fillStyle = '#241a14';
  ctx.beginPath();
  ctx.arc(-2, -38.4, 1, 0, TAU);
  ctx.arc(2, -38.4, 1, 0, TAU);
  ctx.fill();
  ctx.restore();
}

export { COLORS, PLAYER };