// The set-pieces a traveller sees from far off: the salt pans, the market stalls, the ring of
// stones, the chime tower, the observatory dome, the camps, the bridge and the signposts.
// Each one also declares the circles the player and the sled cannot walk through.

import { PALETTE, FONT } from './config.js';
import { SITES, BRIDGES, FORDS, SIGNPOSTS } from './worlddata.js';

function circle(x, y, r) {
  return { x, y, r };
}

export function buildLandmarks() {
  const colliders = [];
  for (const site of SITES) {
    const { x, y } = site;
    if (site.kind === 'camp') {
      colliders.push(circle(x - 46, y - 18, 22), circle(x + 48, y - 22, 22), circle(x, y + 6, 10));
    } else if (site.kind === 'saltworks') {
      colliders.push(circle(x - 58, y - 40, 30), circle(x + 70, y - 30, 12));
    } else if (site.kind === 'market') {
      colliders.push(circle(x - 62, y - 34, 20), circle(x + 62, y - 34, 20), circle(x - 40, y + 44, 20), circle(x + 40, y + 44, 20), circle(x, y, 13));
    } else if (site.kind === 'ring') {
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        colliders.push(circle(x + Math.cos(a) * 74, y + Math.sin(a) * 52, 10));
      }
    } else if (site.kind === 'tower') {
      colliders.push(circle(x, y - 6, 26));
    } else if (site.kind === 'observatory') {
      colliders.push(circle(x, y - 4, 40));
    }
  }
  for (const s of SIGNPOSTS) colliders.push(circle(s.x, s.y, 6));
  return { colliders };
}

function pennant(ctx, x, y, delivered, time) {
  ctx.strokeStyle = '#5b4a3c';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - 46);
  ctx.stroke();
  const wave = Math.sin(time * 3 + x) * 3;
  ctx.fillStyle = delivered ? PALETTE.ember : PALETTE.bone;
  ctx.beginPath();
  ctx.moveTo(x, y - 46);
  ctx.lineTo(x + 24, y - 40 + wave);
  ctx.lineTo(x, y - 32);
  ctx.closePath();
  ctx.fill();
  if (delivered) {
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(x + 8, y - 40 + wave * 0.4, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTent(ctx, x, y, hue) {
  ctx.fillStyle = PALETTE.shadow;
  ctx.beginPath();
  ctx.ellipse(x + 8, y + 6, 30, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = hue;
  ctx.beginPath();
  ctx.moveTo(x - 28, y + 4);
  ctx.lineTo(x, y - 34);
  ctx.lineTo(x + 28, y + 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(20,26,34,0.45)';
  ctx.beginPath();
  ctx.moveTo(x - 6, y + 4);
  ctx.lineTo(x, y - 16);
  ctx.lineTo(x + 6, y + 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.moveTo(x - 28, y + 4);
  ctx.lineTo(x, y - 34);
  ctx.lineTo(x - 8, y + 4);
  ctx.closePath();
  ctx.fill();
}

function crate(ctx, x, y, w, h) {
  ctx.fillStyle = '#7a6450'; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(36,26,18,0.45)'; ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.beginPath(); ctx.moveTo(x, y + h * 0.5); ctx.lineTo(x + w, y + h * 0.5); ctx.stroke();
  ctx.fillStyle = '#2d231a';
  ctx.fillRect(x + 2, y + 2, 1.4, 1.4); ctx.fillRect(x + w - 3.4, y + 2, 1.4, 1.4);
  ctx.fillRect(x + 2, y + h - 3.4, 1.4, 1.4); ctx.fillRect(x + w - 3.4, y + h - 3.4, 1.4, 1.4);
}

function drawCamp(ctx, site, time) {
  const { x, y } = site;
  drawTent(ctx, x - 46, y - 18, '#b7a58a');
  drawTent(ctx, x + 48, y - 22, '#9c8f7c');
  ctx.fillStyle = '#5a4a3c';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * 11, y + 6 + Math.sin(a) * 5, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  const flick = 0.8 + Math.sin(time * 9) * 0.12 + Math.sin(time * 5.3) * 0.08;
  ctx.fillStyle = PALETTE.emberDeep;
  ctx.beginPath();
  ctx.moveTo(x - 8, y + 8);
  ctx.quadraticCurveTo(x, y - 22 * flick, x + 8, y + 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.moveTo(x - 4, y + 8);
  ctx.quadraticCurveTo(x, y - 12 * flick, x + 4, y + 8);
  ctx.closePath();
  ctx.fill();
  crate(ctx, x + 84, y - 8, 16, 12);
  crate(ctx, x + 92, y - 18, 12, 10);
  pennant(ctx, x - 96, y + 22, false, time);
}

function drawSaltworks(ctx, site, time, delivered) {
  const { x, y } = site;
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 3; c++) {
      const px = x - 10 + c * 56;
      const py = y - 10 + r * 44;
      ctx.fillStyle = '#8a7a63';
      ctx.fillRect(px - 2, py - 2, 50, 34);
      ctx.fillStyle = r === 0 ? '#f4f1e6' : '#e2e8e6';
      ctx.fillRect(px, py, 46, 30);
      ctx.fillStyle = 'rgba(160,200,205,0.35)';
      ctx.fillRect(px + 4, py + 5, 38, 20);
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath();
      ctx.moveTo(px + 6, py + 22);
      ctx.lineTo(px + 20, py + 8);
      ctx.lineTo(px + 26, py + 22);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.fillStyle = PALETTE.shadow;
  ctx.beginPath();
  ctx.ellipse(x - 50, y - 32, 46, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8c6f55';
  ctx.fillRect(x - 92, y - 74, 68, 46);
  ctx.fillStyle = '#5d4a3b';
  ctx.beginPath();
  ctx.moveTo(x - 98, y - 72);
  ctx.lineTo(x - 58, y - 100);
  ctx.lineTo(x - 18, y - 72);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(26,20,14,0.36)'; ctx.lineWidth = 1;
  for (let r = 1; r <= 3; r++) {
    const ry = y - 100 + r * 7, hw = r * 10;
    ctx.beginPath(); ctx.moveTo(x - 58 - hw, ry); ctx.lineTo(x - 58 + hw, ry); ctx.stroke();
  }
  ctx.fillStyle = '#2b2119';
  ctx.fillRect(x - 68, y - 54, 16, 26);
  ctx.strokeStyle = '#6a5443';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + 70, y - 12);
  ctx.lineTo(x + 70, y - 78);
  ctx.lineTo(x + 104, y - 92);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x + 104, y - 92);
  ctx.lineTo(x + 104, y - 52 + Math.sin(time * 1.6) * 4);
  ctx.stroke();
  ctx.fillStyle = '#f4f1e6';
  ctx.beginPath();
  ctx.arc(x + 104, y - 46 + Math.sin(time * 1.6) * 4, 7, 0, Math.PI * 2);
  ctx.fill();
  pennant(ctx, x - 116, y + 30, delivered, time);
}

function drawStall(ctx, x, y, colour) {
  ctx.fillStyle = PALETTE.shadow;
  ctx.beginPath();
  ctx.ellipse(x + 6, y + 8, 28, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6f5a46';
  ctx.fillRect(x - 22, y - 8, 44, 14);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(x - 28, y - 22);
  ctx.lineTo(x + 28, y - 22);
  ctx.lineTo(x + 22, y - 40);
  ctx.lineTo(x - 22, y - 40);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let i = 0; i < 3; i++) ctx.fillRect(x - 20 + i * 16, y - 40, 7, 18);
  ctx.strokeStyle = '#4b3d30';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 24, y - 22);
  ctx.lineTo(x - 24, y + 6);
  ctx.moveTo(x + 24, y - 22);
  ctx.lineTo(x + 24, y + 6);
  ctx.stroke();
}

function drawMarket(ctx, site, time, delivered) {
  const { x, y } = site;
  drawStall(ctx, x - 62, y - 34, PALETTE.ember);
  drawStall(ctx, x + 62, y - 34, '#5c8a8b');
  drawStall(ctx, x - 40, y + 44, '#8b6f9c');
  drawStall(ctx, x + 40, y + 44, '#c9a04a');
  ctx.fillStyle = '#6d6f76';
  ctx.beginPath();
  ctx.ellipse(x, y, 15, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2f4a55';
  ctx.beginPath();
  ctx.ellipse(x, y - 1, 10, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  crate(ctx, x - 96, y + 6, 14, 16);
  crate(ctx, x + 84, y + 10, 14, 16);
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(x - 89, y + 4, 5, 0, Math.PI * 2);
  ctx.arc(x + 91, y + 8, 5, 0, Math.PI * 2);
  ctx.fill();
  pennant(ctx, x + 108, y - 12, delivered, time);
}

function drawRing(ctx, site, time, delivered) {
  const { x, y } = site;
  ctx.strokeStyle = 'rgba(240,220,190,0.25)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(x, y, 74, 52, 0, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const sx = x + Math.cos(a) * 74;
    const sy = y + Math.sin(a) * 52;
    const tall = 40 + ((i * 7) % 5) * 5;
    ctx.fillStyle = PALETTE.shadow;
    ctx.beginPath();
    ctx.ellipse(sx + 10, sy + 4, 15, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.rockDark;
    ctx.beginPath();
    ctx.moveTo(sx - 9, sy + 4);
    ctx.lineTo(sx - 7, sy - tall);
    ctx.lineTo(sx + 2, sy - tall - 5);
    ctx.lineTo(sx + 9, sy - tall + 6);
    ctx.lineTo(sx + 10, sy + 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.rock;
    ctx.beginPath();
    ctx.moveTo(sx - 9, sy + 4);
    ctx.lineTo(sx - 7, sy - tall);
    ctx.lineTo(sx - 1, sy - tall - 2);
    ctx.lineTo(sx - 1, sy + 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.moorLight;
    ctx.beginPath();
    ctx.ellipse(sx - 2, sy - tall - 2, 6, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const glow = 0.5 + Math.sin(time * 1.4) * 0.3;
  ctx.fillStyle = `rgba(246,198,90,${0.18 * glow})`;
  ctx.beginPath();
  ctx.ellipse(x, y, 34, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  pennant(ctx, x + 118, y + 26, delivered, time);
}

function drawTower(ctx, site, time, delivered) {
  const { x, y } = site;
  ctx.fillStyle = PALETTE.shadow;
  ctx.beginPath();
  ctx.ellipse(x + 22, y + 8, 40, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  const grad = ctx.createLinearGradient(x - 30, 0, x + 30, 0);
  grad.addColorStop(0, '#d9cdb6');
  grad.addColorStop(1, '#9c8f7c');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x - 30, y + 8);
  ctx.lineTo(x - 22, y - 122);
  ctx.lineTo(x + 22, y - 122);
  ctx.lineTo(x + 30, y + 8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(46,38,32,0.24)'; ctx.lineWidth = 1;
  for (let r = 0; r < 8; r++) {
    const ry = y - 110 + r * 15, hw = 22.5 + r * 0.9;
    ctx.beginPath(); ctx.moveTo(x - hw, ry); ctx.lineTo(x + hw, ry); ctx.stroke();
  }
  ctx.fillStyle = '#5d4a3b';
  ctx.beginPath();
  ctx.moveTo(x - 30, y - 122);
  ctx.lineTo(x, y - 158);
  ctx.lineTo(x + 30, y - 122);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(24,18,14,0.36)';
  for (let r = 1; r <= 3; r++) {
    const ry = y - 158 + r * 9, hw = r * 7.5;
    ctx.beginPath(); ctx.moveTo(x - hw, ry); ctx.lineTo(x + hw, ry); ctx.stroke();
  }
  ctx.fillStyle = '#2b2119';
  ctx.fillRect(x - 8, y - 30, 16, 38);
  ctx.fillStyle = '#3a2f25';
  ctx.fillRect(x - 5, y - 96, 10, 16);
  for (let i = 0; i < 6; i++) {
    const cx = x - 24 + i * 10;
    const swing = Math.sin(time * 2.2 + i) * 2.4;
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, y - 118);
    ctx.lineTo(cx + swing, y - 96 + (i % 3) * 5);
    ctx.stroke();
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(cx + swing, y - 94 + (i % 3) * 5, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  pennant(ctx, x + 52, y + 20, delivered, time);
}

function drawObservatory(ctx, site, time, delivered) {
  const { x, y } = site;
  ctx.fillStyle = PALETTE.shadow;
  ctx.beginPath();
  ctx.ellipse(x + 18, y + 12, 58, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8d8f98';
  ctx.fillRect(x - 44, y - 34, 88, 46);
  ctx.strokeStyle = 'rgba(34,38,48,0.28)'; ctx.lineWidth = 1;
  for (let r = 1; r < 4; r++) {
    const ry = y - 34 + r * 11;
    ctx.beginPath(); ctx.moveTo(x - 44, ry); ctx.lineTo(x + 44, ry); ctx.stroke();
    for (let c = -28 + (r % 2) * 12; c < 40; c += 22) {
      ctx.beginPath(); ctx.moveTo(x + c, ry - 11); ctx.lineTo(x + c, ry); ctx.stroke();
    }
  }
  ctx.fillStyle = '#b9bcc6';
  ctx.beginPath();
  ctx.arc(x, y - 34, 44, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(20,26,34,0.35)';
  ctx.beginPath();
  ctx.arc(x + 14, y - 40, 34, -Math.PI * 0.45, -Math.PI * 0.05);
  ctx.lineTo(x, y - 34);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#2b2119';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x + 12, y - 58);
  ctx.lineTo(x + 52, y - 92);
  ctx.stroke();
  ctx.fillStyle = '#2b2119';
  ctx.fillRect(x - 9, y - 16, 18, 28);
  ctx.fillStyle = `rgba(246,198,90,${0.35 + Math.sin(time * 1.1) * 0.15})`;
  ctx.fillRect(x - 32, y - 24, 12, 14);
  pennant(ctx, x - 74, y + 26, delivered, time);
}

export function drawLandmark(ctx, site, time, delivered) {
  switch (site.kind) {
    case 'camp':
      drawCamp(ctx, site, time);
      break;
    case 'saltworks':
      drawSaltworks(ctx, site, time, delivered);
      break;
    case 'market':
      drawMarket(ctx, site, time, delivered);
      break;
    case 'ring':
      drawRing(ctx, site, time, delivered);
      break;
    case 'tower':
      drawTower(ctx, site, time, delivered);
      break;
    case 'observatory':
      drawObservatory(ctx, site, time, delivered);
      break;
    default:
      break;
  }
}

export function drawBridge(ctx, bridge) {
  const { x, y, halfW, halfH } = bridge;
  ctx.fillStyle = 'rgba(12,18,26,0.3)';
  ctx.fillRect(x - halfW, y - halfH + 8, halfW * 2, halfH * 2);
  ctx.fillStyle = '#8f8676';
  ctx.fillRect(x - halfW, y - halfH, halfW * 2, halfH * 2);
  ctx.fillStyle = '#b3a994';
  for (let i = 0; i < 9; i++) {
    const px = x - halfW + i * 20 + 2;
    ctx.fillRect(px, y - halfH + 3, 16, halfH * 2 - 6);
    ctx.fillStyle = '#4a3d31';
    ctx.fillRect(px + 2, y - halfH + 5, 1.8, 1.8); ctx.fillRect(px + 12, y - halfH + 5, 1.8, 1.8);
    ctx.fillRect(px + 2, y + halfH - 7, 1.8, 1.8); ctx.fillRect(px + 12, y + halfH - 7, 1.8, 1.8);
    ctx.fillStyle = '#b3a994';
  }
  ctx.fillStyle = '#5f5a52';
  ctx.fillRect(x - halfW, y - halfH - 5, halfW * 2, 6);
  ctx.fillRect(x - halfW, y + halfH - 1, halfW * 2, 6);
}

export function drawFord(ctx, ford, time) {
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.3;
    const sx = ford.x + Math.cos(a) * ford.radius * 0.62;
    const sy = ford.y + Math.sin(a) * ford.radius * 0.45;
    const bob = Math.sin(time * 2 + i) * 1.2;
    ctx.fillStyle = 'rgba(12,18,26,0.25)';
    ctx.beginPath();
    ctx.ellipse(sx + 2, sy + 3, 9, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9aa3a6';
    ctx.beginPath();
    ctx.ellipse(sx, sy + bob, 8, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(236,223,195,0.9)';
  ctx.font = FONT.label;
  ctx.textAlign = 'center';
  ctx.fillText(ford.name.toUpperCase(), ford.x, ford.y - ford.radius * 0.62);
}

export function drawSignpost(ctx, sign) {
  ctx.fillStyle = PALETTE.shadow;
  ctx.beginPath();
  ctx.ellipse(sign.x + 4, sign.y + 2, 9, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6a5443';
  ctx.fillRect(sign.x - 2, sign.y - 26, 4, 28);
  ctx.fillStyle = '#d9c7a0';
  ctx.beginPath();
  ctx.moveTo(sign.x - 16, sign.y - 28);
  ctx.lineTo(sign.x + 12, sign.y - 28);
  ctx.lineTo(sign.x + 20, sign.y - 22);
  ctx.lineTo(sign.x + 12, sign.y - 16);
  ctx.lineTo(sign.x - 16, sign.y - 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.parchmentInk;
  ctx.fillRect(sign.x - 12, sign.y - 24, 20, 1.6);
  ctx.fillRect(sign.x - 12, sign.y - 20, 14, 1.6);
}

export function landmarkSortY(site) {
  return site.y + 40;
}

export { SITES, BRIDGES, FORDS, SIGNPOSTS };
