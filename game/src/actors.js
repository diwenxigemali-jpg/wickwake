// The drawn cast: the postie on foot and on the sled, the islanders, the mist wolves and the
// feathers. Every figure is a handful of shapes with a shadow, sized to read at map scale.

import { PALETTE } from './config.js';

function shadowOval(ctx, x, y, rx, ry) {
  ctx.fillStyle = 'rgba(12,18,26,0.18)';
  ctx.beginPath(); ctx.ellipse(x, y, rx * 1.2, ry * 1.2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(10,14,22,0.36)';
  ctx.beginPath(); ctx.ellipse(x, y, rx * 0.76, ry * 0.76, 0, 0, Math.PI * 2); ctx.fill();
}

function drawFigure(ctx, x, y, opts) {
  const { cloak, hat, trim, bob = 0, stride = 0, seated = false } = opts;
  const top = y - 26 + bob;
  if (!seated) {
    ctx.fillStyle = '#3a2f28';
    ctx.fillRect(x - 5, y - 4 + stride, 4, 9);
    ctx.fillRect(x + 1, y - 4 - stride, 4, 9);
  }
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(x - 9, top + 4);
  ctx.lineTo(x + 9, top + 4);
  ctx.lineTo(x + 12, y - 2 + bob);
  ctx.lineTo(x - 12, y - 2 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.13)';
  ctx.beginPath();
  ctx.moveTo(x - 9, top + 4);
  ctx.lineTo(x - 2, top + 4);
  ctx.lineTo(x - 4, y - 2 + bob);
  ctx.lineTo(x - 12, y - 2 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = trim;
  ctx.fillRect(x - 9, top + 3, 18, 3.5);
  ctx.fillStyle = '#e8c9a8';
  ctx.beginPath();
  ctx.arc(x, top - 3, 6.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = hat;
  ctx.beginPath();
  ctx.ellipse(x, top - 7, 10, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 5.5, top - 14, 11, 7);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(x - 5.5, top - 9, 11, 1.8);
}

export function drawPostie(ctx, p, time) {
  if (p.onSled) return;
  const dir = Math.cos(p.facing) >= 0 ? 1 : -1;
  const bob = p.moving ? Math.sin(p.anim * 2) * 1.6 : Math.sin(time * 2) * 0.6;
  const stride = p.moving ? Math.sin(p.anim * 2) * 3 : 0;
  shadowOval(ctx, p.x, p.y + 7, 12, 5);
  drawFigure(ctx, p.x, p.y, {
    cloak: '#27394b',
    hat: '#1d2a36',
    trim: PALETTE.ember,
    bob,
    stride,
  });
  ctx.fillStyle = PALETTE.parchment;
  ctx.fillRect(p.x + dir * 8 - 4, p.y - 14 + bob, 9, 8);
  ctx.strokeStyle = '#6a5443';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(p.x - 7, p.y - 22 + bob);
  ctx.lineTo(p.x + dir * 8, p.y - 12 + bob);
  ctx.stroke();
}

export function drawSled(ctx, sled, time, wind, ridden) {
  const { x, y } = sled;
  const heading = ridden ? sled.heading : sled.heading;
  shadowOval(ctx, x, y + 9, 24, 8);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(heading) * 0.12);
  ctx.strokeStyle = '#4b3a2c';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-22, 6);
  ctx.lineTo(22, 6);
  ctx.moveTo(-22, -2);
  ctx.lineTo(22, -2);
  ctx.stroke();
  ctx.fillStyle = '#8a6c4e';
  ctx.fillRect(-19, -4, 38, 9);
  ctx.fillStyle = '#a98863';
  ctx.fillRect(-19, -4, 38, 3);
  ctx.lineCap = 'butt';
  ctx.strokeStyle = '#5a4636';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(0, -4);
  ctx.lineTo(0, -52);
  ctx.stroke();
  if (ridden) {
    const billow = 10 + Math.sin(time * 5) * 2 + wind.strength * 8;
    ctx.fillStyle = PALETTE.bone;
    ctx.beginPath();
    ctx.moveTo(0, -52);
    ctx.quadraticCurveTo(billow, -34, 2, -12);
    ctx.lineTo(-6, -14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.ember;
    ctx.beginPath();
    ctx.moveTo(1, -40);
    ctx.quadraticCurveTo(billow * 0.7, -32, 2, -24);
    ctx.lineTo(-3, -25);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.strokeStyle = PALETTE.bone;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -50);
    ctx.lineTo(3, -14);
    ctx.stroke();
  }
  ctx.restore();
  if (ridden) {
    drawFigure(ctx, x - 6, y - 2, {
      cloak: '#27394b',
      hat: '#1d2a36',
      trim: PALETTE.ember,
      bob: Math.sin(time * 6) * 0.8,
      seated: true,
    });
  }
}

const ROBES = {
  maren: '#c9b79a',
  tobin: '#7b6a8e',
  keeper: '#5c7a6f',
  ysolde: '#b5854f',
  vesk: '#6f7f96',
  postmaster: '#8a5a4a',
  shepherd: '#7d8a5a',
  kettle: '#9c7f6a',
};

export function drawIslander(ctx, npc, time, waiting) {
  const bob = Math.sin(time * 1.8 + npc.x) * 0.8;
  shadowOval(ctx, npc.x, npc.y + 7, 12, 5);
  drawFigure(ctx, npc.x, npc.y, {
    cloak: ROBES[npc.id] ?? '#8a7f72',
    hat: '#4b3d30',
    trim: '#d9cdb6',
    bob,
  });
  if (waiting) drawLetterIcon(ctx, npc.x, npc.y - 52 + Math.sin(time * 3) * 3, time);
}

export function drawLetterIcon(ctx, x, y, time) {
  ctx.fillStyle = 'rgba(246,198,90,0.28)';
  ctx.beginPath();
  ctx.arc(x, y, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.bone;
  ctx.fillRect(x - 9, y - 6, 18, 12);
  ctx.strokeStyle = PALETTE.parchmentInk;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x - 9, y - 6);
  ctx.lineTo(x, y + 1);
  ctx.lineTo(x + 9, y - 6);
  ctx.stroke();
  ctx.fillStyle = PALETTE.ember;
  ctx.beginPath();
  ctx.arc(x, y + 1, 2.6, 0, Math.PI * 2);
  ctx.fill();
}

export function drawWolf(ctx, w, time) {
  const dir = w.vx >= 0 ? 1 : -1;
  const run = Math.sin(time * 11 + w.x) * 2.5;
  const body = w.flash > 0 ? '#f7f3e8' : '#252c3a';
  shadowOval(ctx, w.x, w.y + 6, 17, 6);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(w.x, w.y - 4, 16, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(w.x + dir * 15, w.y - 9, 8, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(w.x + dir * 12, w.y - 14);
  ctx.lineTo(w.x + dir * 15, w.y - 22);
  ctx.lineTo(w.x + dir * 18, w.y - 13);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = body;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(w.x - dir * 15, w.y - 5);
  ctx.quadraticCurveTo(w.x - dir * 24, w.y - 8, w.x - dir * 26, w.y - 1);
  ctx.stroke();
  ctx.fillRect(w.x - 10 + run, w.y + 1, 4, 7);
  ctx.fillRect(w.x + 6 - run, w.y + 1, 4, 7);
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(w.x + dir * 18, w.y - 10, 1.8, 0, Math.PI * 2);
  ctx.fill();
}

export function drawFeather(ctx, f, time) {
  const y = f.y - 12 + Math.sin(time * 2.4 + f.bob) * 4;
  ctx.fillStyle = 'rgba(246,198,90,0.22)';
  ctx.beginPath();
  ctx.arc(f.x, y, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(f.x, y);
  ctx.rotate(Math.sin(time * 1.3 + f.bob) * 0.35);
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.moveTo(0, 10);
  ctx.quadraticCurveTo(8, 0, 0, -12);
  ctx.quadraticCurveTo(-8, 0, 0, 10);
  ctx.fill();
  ctx.strokeStyle = '#b98a2e';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, 10);
  ctx.lineTo(0, -11);
  ctx.stroke();
  ctx.restore();
}
