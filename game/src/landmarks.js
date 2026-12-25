// Bespoke landmarks of Hollowmere, drawn from scratch: the Marrow Lamp, the Wake-Sails
// windmill, Mossgate Abbey, Nine Stones, the Drowned Bell, Emberkiln, the Spire, the Elder
// Bough, both bridges, Brann's Rest and the Hushed Isle. Each returns its own light sources.

import { TAU, clamp, makeRng } from './rng.js';
import { COLORS } from './config.js';

function sh(ctx, env, x, y, rx, ry, lift = 1) {
  const s = env.shadow;
  ctx.fillStyle = `rgba(12, 14, 28, ${clamp(s.a * 0.8, 0, 1).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(x + s.dx * 34 * lift, y + s.dy * 26 * lift, rx, ry, 0, 0, TAU);
  ctx.fill();
}

function windowGlow(ctx, x, y, w, h, time, seed = 0, color = '255, 208, 122') {
  const fl = 0.86 + 0.14 * Math.sin(time * 2.4 + seed * 3.7);
  ctx.fillStyle = `rgba(${color}, ${fl.toFixed(3)})`;
  ctx.fillRect(x - w / 2, y - h / 2, w, h);
  ctx.fillStyle = 'rgba(255, 240, 200, 0.85)';
  ctx.fillRect(x - w / 2 + 1.5, y - h / 2 + 1.5, w * 0.38, h * 0.4);
  ctx.strokeStyle = '#3c2a1d';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(x - w / 2, y - h / 2, w, h);
  ctx.beginPath();
  ctx.moveTo(x, y - h / 2);
  ctx.lineTo(x, y + h / 2);
  ctx.moveTo(x - w / 2, y);
  ctx.lineTo(x + w / 2, y);
  ctx.stroke();
}

// ------------------------------------------------------------------ Marrow Lamp
function drawMarrow(ctx, lm, env, time) {
  sh(ctx, env, 0, -6, 66, 18, 1.5);
  // stone base + wall
  ctx.fillStyle = '#6d6659';
  ctx.fillRect(-46, -10, 92, 12);
  ctx.fillStyle = '#cfc3a4';
  ctx.fillRect(-38, -58, 76, 50);
  ctx.fillStyle = 'rgba(120, 106, 84, 0.45)';
  for (let i = 0; i < 7; i++) ctx.fillRect(-38 + i * 11, -56 + ((i * 5) % 7), 8, 4);
  // timber frame
  ctx.strokeStyle = '#4a3525';
  ctx.lineWidth = 4;
  ctx.strokeRect(-38, -58, 76, 50);
  ctx.beginPath();
  ctx.moveTo(-12, -58); ctx.lineTo(-12, -8);
  ctx.moveTo(20, -58); ctx.lineTo(20, -8);
  ctx.stroke();
  // roof
  ctx.fillStyle = '#3b3a44';
  ctx.beginPath();
  ctx.moveTo(-52, -56);
  ctx.lineTo(0, -100);
  ctx.lineTo(52, -56);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(120, 122, 140, 0.55)';
  ctx.beginPath();
  ctx.moveTo(-52, -56);
  ctx.lineTo(0, -100);
  ctx.lineTo(-12, -56);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2c2b33';
  ctx.fillRect(-4, -94, 8, 20);
  // chimney smoke
  ctx.fillStyle = 'rgba(210, 204, 196, 0.3)';
  for (let i = 0; i < 4; i++) {
    const t = (time * 0.35 + i * 0.25) % 1;
    ctx.beginPath();
    ctx.arc(0 + Math.sin(t * 5 + i) * 6, -100 - t * 34, 4 + t * 8, 0, TAU);
    ctx.fill();
  }
  // door and lit windows
  ctx.fillStyle = '#4a3122';
  ctx.beginPath();
  ctx.moveTo(-7, -8); ctx.lineTo(-7, -34); ctx.quadraticCurveTo(0, -42, 7, -34); ctx.lineTo(7, -8);
  ctx.closePath();
  ctx.fill();
  windowGlow(ctx, 28, -34, 14, 16, time, 1);
  windowGlow(ctx, -26, -36, 12, 12, time, 2);
  // guild lantern on a post
  ctx.fillStyle = '#3f2e20';
  ctx.fillRect(46, -52, 4, 44);
  ctx.fillRect(46, -52, 16, 3);
  ctx.fillStyle = '#ffd482';
  ctx.beginPath();
  ctx.moveTo(56, -49); ctx.lineTo(66, -49); ctx.lineTo(64, -34); ctx.lineTo(58, -34);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffefc4';
  ctx.beginPath();
  ctx.ellipse(61, -42, 2.2, 4.2, 0, 0, TAU);
  ctx.fill();
  // garden stones
  ctx.fillStyle = '#8d8676';
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.ellipse(-56 + i * 7, 4 + (i % 2) * 4, 4, 2.4, 0, 0, TAU);
    ctx.fill();
  }
}

// ------------------------------------------------------------------ Windmill
function drawWindmill(ctx, lm, env, time) {
  sh(ctx, env, 0, 0, 40, 12, 1.4);
  // tapered tower
  ctx.fillStyle = '#d8cdb2';
  ctx.beginPath();
  ctx.moveTo(-26, 0); ctx.lineTo(-17, -74); ctx.lineTo(17, -74); ctx.lineTo(26, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(150, 132, 100, 0.5)';
  ctx.beginPath();
  ctx.moveTo(8, 0); ctx.lineTo(6, -74); ctx.lineTo(17, -74); ctx.lineTo(26, 0);
  ctx.closePath();
  ctx.fill();
  // cap
  ctx.fillStyle = '#47392f';
  ctx.beginPath();
  ctx.moveTo(-21, -73); ctx.quadraticCurveTo(0, -104, 21, -73);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3b2e26';
  ctx.fillRect(-5, -12, 10, 12);
  windowGlow(ctx, 0, -38, 9, 11, time, 4);
  // sails
  ctx.save();
  ctx.translate(0, -78);
  ctx.rotate(time * 0.4);
  ctx.strokeStyle = '#33261d';
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 2);
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(0, -58);
    ctx.stroke();
    ctx.fillStyle = 'rgba(238, 226, 196, 0.92)';
    ctx.beginPath();
    ctx.moveTo(0, -16); ctx.lineTo(15, -20); ctx.lineTo(15, -54); ctx.lineTo(0, -58);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(74, 54, 38, 0.7)';
    ctx.lineWidth = 1.2;
    for (let k = 1; k < 4; k++) {
      ctx.beginPath();
      ctx.moveTo(0, -16 - k * 11); ctx.lineTo(15, -19 - k * 10);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.fillStyle = '#2a1f18';
  ctx.beginPath(); ctx.arc(0, 0, 5, 0, TAU); ctx.fill();
  ctx.restore();
}

// ------------------------------------------------------------------ Bridges
function drawFordBridge(ctx, lm, env, time) {
  ctx.rotate(lm.rot + Math.PI / 2);
  sh(ctx, env, 0, 6, 20, 78, 0.8);
  // stone deck
  ctx.fillStyle = '#8e8778';
  ctx.beginPath();
  ctx.roundRect(-19, -74, 38, 148, 10);
  ctx.fill();
  ctx.fillStyle = 'rgba(190, 184, 168, 0.6)';
  ctx.beginPath();
  ctx.roundRect(-15, -70, 12, 140, 6);
  ctx.fill();
  // parapets
  ctx.fillStyle = '#6b6558';
  ctx.fillRect(-21, -76, 6, 152);
  ctx.fillRect(15, -76, 6, 152);
  // stone joints
  ctx.strokeStyle = 'rgba(60, 56, 48, 0.5)';
  ctx.lineWidth = 1.4;
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-19, i * 21);
    ctx.lineTo(19, i * 21 + 4);
    ctx.stroke();
  }
  // moss and end lantern stones
  ctx.fillStyle = 'rgba(96, 120, 76, 0.7)';
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.ellipse(-18 + (i % 2) * 34, -60 + i * 28, 4, 3, 0, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = '#6f695c';
  ctx.fillRect(-25, -82, 10, 12);
  ctx.fillRect(15, 70, 10, 12);
}

function drawPlankBridge(ctx, lm, env, time) {
  ctx.rotate(lm.rot);
  sh(ctx, env, 0, 8, 62, 12, 0.8);
  ctx.fillStyle = '#7d5c3a';
  ctx.beginPath();
  ctx.roundRect(-64, -15, 128, 30, 4);
  ctx.fill();
  ctx.strokeStyle = 'rgba(50, 34, 20, 0.65)';
  ctx.lineWidth = 1.6;
  for (let i = -56; i <= 56; i += 12) {
    ctx.beginPath();
    ctx.moveTo(i, -15); ctx.lineTo(i + 1.5, 15);
    ctx.stroke();
  }
  // rails
  ctx.strokeStyle = '#4a3321';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-62, -15); ctx.lineTo(62, -15);
  ctx.moveTo(-62, 15); ctx.lineTo(62, 15);
  ctx.stroke();
  ctx.fillStyle = '#3a2818';
  for (let i = -56; i <= 56; i += 28) {
    ctx.fillRect(i - 2, -19, 4, 8);
    ctx.fillRect(i - 2, 11, 4, 8);
  }
}

// ------------------------------------------------------------------ Abbey
function drawAbbey(ctx, lm, env, time, world) {
  const lit = world && world.litById && world.litById.abbey;
  sh(ctx, env, 0, -4, 78, 18, 1.6);
  // nave wall
  ctx.fillStyle = '#8b8677';
  ctx.beginPath();
  ctx.moveTo(-72, 0); ctx.lineTo(-72, -60); ctx.lineTo(-52, -74); ctx.lineTo(-52, -84); ctx.lineTo(-30, -96);
  ctx.lineTo(-30, -70); ctx.lineTo(-6, -70); ctx.lineTo(-6, -100); ctx.lineTo(16, -100); ctx.lineTo(16, -74);
  ctx.lineTo(40, -74); ctx.lineTo(40, -58); ctx.lineTo(68, -58); ctx.lineTo(68, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(168, 164, 150, 0.55)';
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 9; c++) {
      if ((r + c) % 3 === 0) continue;
      ctx.fillRect(-68 + c * 15 + (r % 2) * 6, -56 + r * 14, 10, 5);
    }
  }
  // lancet arches (dark), the middle one glowing when the abbey is woken
  const arch = (x, w, h) => {
    ctx.beginPath();
    ctx.moveTo(x - w / 2, 0); ctx.lineTo(x - w / 2, -h + w * 0.6);
    ctx.quadraticCurveTo(x, -h - w * 0.35, x + w / 2, -h + w * 0.6);
    ctx.lineTo(x + w / 2, 0); ctx.closePath();
  };
  ctx.fillStyle = '#232a2c';
  arch(-44, 18, 44); ctx.fill();
  arch(38, 16, 40); ctx.fill();
  if (lit) {
    ctx.fillStyle = `rgba(255, 206, 128, ${(0.78 + 0.12 * Math.sin(time * 2.1)).toFixed(3)})`;
    arch(0, 24, 62); ctx.fill();
    ctx.fillStyle = 'rgba(255, 240, 204, 0.75)';
    arch(0, 12, 46); ctx.fill();
  } else {
    ctx.fillStyle = '#1c2426';
    arch(0, 24, 62); ctx.fill();
  }
  // rose window
  ctx.beginPath();
  ctx.arc(-2, -78, 11, 0, TAU);
  ctx.fillStyle = lit ? 'rgba(255, 196, 118, 0.9)' : '#2b3438';
  ctx.fill();
  ctx.strokeStyle = '#6b6558';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    ctx.moveTo(-2, -78);
    ctx.lineTo(-2 + Math.cos((i * TAU) / 6) * 10, -78 + Math.sin((i * TAU) / 6) * 10);
  }
  ctx.lineWidth = 1.3;
  ctx.stroke();
  // ivy and fallen stones
  ctx.fillStyle = 'rgba(74, 104, 70, 0.8)';
  for (const [ix, iy, ir] of [[-64, -48, 10], [-58, -22, 8], [44, -16, 9], [62, -44, 7], [16, -4, 10]]) {
    ctx.beginPath();
    ctx.ellipse(ix, iy, ir, ir * 0.7, 0.3, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = '#77726a';
  for (const [sx, sy, sw] of [[-84, 4, 14], [74, 6, 12], [-30, 8, 10]]) {
    ctx.beginPath();
    ctx.roundRect(sx, sy, sw, 8, 3);
    ctx.fill();
  }
}

// ------------------------------------------------------------------ Nine Stones
function drawStones(ctx, lm, env, time) {
  // circle of nine standing stones seen from above-front, ring radius 82
  ctx.save();
  ctx.strokeStyle = 'rgba(230, 220, 190, 0.24)';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.ellipse(0, 2, 82, 40, 0, 0, TAU);
  ctx.stroke();
  ctx.restore();
  const stones = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + 0.28;
    stones.push({ x: Math.cos(a) * 82, y: Math.sin(a) * 40 + 2, h: 40 + ((i * 37) % 17), tilt: ((i * 13) % 7 - 3) * 0.045 });
  }
  stones.sort((p, q) => p.y - q.y);
  for (const s of stones) {
    sh(ctx, env, s.x, s.y, 11, 4.5, 1.1);
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.tilt);
    ctx.fillStyle = '#77747c';
    ctx.beginPath();
    ctx.moveTo(-9, 0);
    ctx.lineTo(-7, -s.h * 0.82);
    ctx.lineTo(0, -s.h);
    ctx.lineTo(7, -s.h * 0.86);
    ctx.lineTo(9, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(180, 178, 190, 0.55)';
    ctx.beginPath();
    ctx.moveTo(-7, -s.h * 0.82);
    ctx.lineTo(0, -s.h);
    ctx.lineTo(0, -s.h * 0.25);
    ctx.lineTo(-8, -s.h * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(236, 210, 150, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-2, -s.h * 0.72); ctx.lineTo(2, -s.h * 0.62); ctx.lineTo(-1, -s.h * 0.5);
    ctx.stroke();
    ctx.restore();
  }
  // altar slab at the centre
  ctx.fillStyle = '#8a8790';
  ctx.beginPath();
  ctx.roundRect(-22, -6, 44, 16, 5);
  ctx.fill();
  ctx.fillStyle = 'rgba(200, 198, 208, 0.5)';
  ctx.beginPath();
  ctx.roundRect(-18, -5, 30, 6, 3);
  ctx.fill();
}

// ------------------------------------------------------------------ Drowned Bell
function drawBell(ctx, lm, env, time, world) {
  // jetty posts on the shore
  sh(ctx, env, 0, 0, 30, 9, 1.1);
  ctx.fillStyle = '#4a3626';
  ctx.fillRect(-24, -30, 5, 30);
  ctx.fillRect(20, -30, 5, 30);
  ctx.fillRect(-28, -32, 34, 4);
  ctx.strokeStyle = '#3a2c20';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(22, -30);
  ctx.quadraticCurveTo(28, -14, 22, -2);
  ctx.stroke();
  ctx.fillStyle = '#3b2d22';
  ctx.beginPath();
  ctx.arc(21, -8, 3.4, 0, TAU);
  ctx.fill();
  // the bell under the water, away from the shore
  const bx = 42, by = 158;
  for (let i = 0; i < 3; i++) {
    const t = (time * 0.32 + i * 0.33) % 1;
    ctx.strokeStyle = `rgba(214, 236, 232, ${(0.34 * (1 - t)).toFixed(3)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(bx, by, 20 + t * 46, 8 + t * 18, 0, 0, TAU);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(0.42);
  ctx.fillStyle = 'rgba(52, 74, 72, 0.92)';
  ctx.beginPath();
  ctx.moveTo(-6, -26);
  ctx.quadraticCurveTo(0, -36, 6, -26);
  ctx.quadraticCurveTo(22, -18, 22, 12);
  ctx.lineTo(28, 22); ctx.lineTo(-28, 22); ctx.lineTo(-22, 12);
  ctx.quadraticCurveTo(-22, -18, -6, -26);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(150, 178, 168, 0.45)';
  ctx.beginPath();
  ctx.ellipse(-8, -8, 8, 16, 0.2, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#2a3a38';
  ctx.beginPath(); ctx.arc(0, 26, 4.5, 0, TAU); ctx.fill();
  ctx.restore();
}

// ------------------------------------------------------------------ Emberkiln
function drawKiln(ctx, lm, env, time) {
  sh(ctx, env, 0, 0, 46, 14, 1.5);
  // brick body, bottle kiln
  ctx.fillStyle = '#8a4f36';
  ctx.beginPath();
  ctx.moveTo(-36, 0);
  ctx.quadraticCurveTo(-40, -40, -26, -62);
  ctx.lineTo(-16, -98); ctx.lineTo(18, -98); ctx.lineTo(26, -62);
  ctx.quadraticCurveTo(40, -40, 36, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(180, 112, 74, 0.5)';
  ctx.beginPath();
  ctx.moveTo(-34, -8);
  ctx.quadraticCurveTo(-38, -40, -25, -60);
  ctx.lineTo(-16, -96); ctx.lineTo(-4, -96); ctx.lineTo(-10, -40); ctx.lineTo(-12, 0);
  ctx.closePath();
  ctx.fill();
  // brick courses
  ctx.strokeStyle = 'rgba(58, 28, 18, 0.5)';
  ctx.lineWidth = 1.2;
  for (let r = 0; r < 7; r++) {
    ctx.beginPath();
    ctx.moveTo(-34 + r * 3.4, -10 - r * 12);
    ctx.lineTo(34 - r * 2.6, -10 - r * 12);
    ctx.stroke();
  }
  // mouth, glowing
  const fl = 0.82 + 0.18 * Math.sin(time * 5.2);
  ctx.fillStyle = '#2a140c';
  ctx.beginPath();
  ctx.moveTo(-13, 0); ctx.lineTo(-13, -22); ctx.quadraticCurveTo(0, -34, 13, -22); ctx.lineTo(13, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = `rgba(255, 138, 58, ${fl.toFixed(3)})`;
  ctx.beginPath();
  ctx.moveTo(-9, 0); ctx.lineTo(-9, -18); ctx.quadraticCurveTo(0, -27, 9, -18); ctx.lineTo(9, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = `rgba(255, 214, 130, ${(0.8 * fl).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(0, -8, 5, 8, 0, 0, TAU);
  ctx.fill();
  // chimney stack + smoke
  ctx.fillStyle = '#6f4130';
  ctx.fillRect(-7, -122, 14, 26);
  ctx.fillStyle = '#8a4f36';
  ctx.fillRect(-9, -126, 18, 5);
  ctx.fillStyle = 'rgba(190, 190, 200, 0.28)';
  for (let i = 0; i < 5; i++) {
    const t = (time * 0.3 + i * 0.2) % 1;
    ctx.beginPath();
    ctx.arc(Math.sin(t * 4 + i) * 7, -128 - t * 46, 4 + t * 10, 0, TAU);
    ctx.fill();
  }
  // stacked bricks and pots
  ctx.fillStyle = '#9a5c40';
  for (let i = 0; i < 4; i++) ctx.fillRect(42 + (i % 2) * 12, -6 - Math.floor(i / 2) * 7, 12, 6);
  ctx.fillStyle = '#b07a54';
  ctx.beginPath(); ctx.ellipse(-44, -6, 7, 8, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#7c4a34';
  ctx.beginPath(); ctx.ellipse(-44, -14, 4, 2.4, 0, 0, TAU); ctx.fill();
}

// ------------------------------------------------------------------ The Spire
function drawSpire(ctx, lm, env, time, world) {
  const lit = world && world.litById && world.litById.spire;
  sh(ctx, env, 0, 0, 34, 12, 2.2);
  // stone plinth
  ctx.fillStyle = '#5d5c66';
  ctx.fillRect(-30, -12, 60, 12);
  // tapering tower
  ctx.fillStyle = '#7c7c88';
  ctx.beginPath();
  ctx.moveTo(-22, -10); ctx.lineTo(-15, -128); ctx.lineTo(15, -128); ctx.lineTo(22, -10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(58, 58, 70, 0.55)';
  ctx.beginPath();
  ctx.moveTo(4, -10); ctx.lineTo(3, -128); ctx.lineTo(15, -128); ctx.lineTo(22, -10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(196, 196, 208, 0.45)';
  ctx.beginPath();
  ctx.moveTo(-22, -10); ctx.lineTo(-15, -128); ctx.lineTo(-8, -128); ctx.lineTo(-13, -10);
  ctx.closePath();
  ctx.fill();
  // buttresses
  ctx.fillStyle = '#6a6a76';
  ctx.beginPath();
  ctx.moveTo(-30, 0); ctx.lineTo(-22, -30); ctx.lineTo(-22, 0); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(30, 0); ctx.lineTo(22, -30); ctx.lineTo(22, 0); ctx.closePath(); ctx.fill();
  // narrow windows
  ctx.fillStyle = lit ? 'rgba(255, 214, 140, 0.9)' : '#2c2c38';
  for (const [wx, wy] of [[0, -52], [0, -82], [-1, -108]]) {
    ctx.beginPath();
    ctx.roundRect(wx - 2.6, wy - 7, 5.2, 14, 3);
    ctx.fill();
  }
  // balcony and brazier
  ctx.fillStyle = '#5d5c66';
  ctx.fillRect(-22, -132, 44, 6);
  ctx.fillStyle = '#4c4c56';
  ctx.fillRect(-16, -146, 32, 14);
  if (lit) {
    const fl = 0.85 + 0.15 * Math.sin(time * 6.1);
    const g = ctx.createRadialGradient(0, -164, 2, 0, -164, 30);
    g.addColorStop(0, `rgba(255, 246, 214, ${(0.95 * fl).toFixed(3)})`);
    g.addColorStop(0.45, `rgba(255, 184, 92, ${(0.75 * fl).toFixed(3)})`);
    g.addColorStop(1, 'rgba(255, 140, 60, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, -164, 30, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ffe8b0';
    ctx.beginPath();
    ctx.moveTo(-7, -148);
    ctx.quadraticCurveTo(-10, -168, 0, -182 - Math.sin(time * 9) * 3);
    ctx.quadraticCurveTo(9, -168, 7, -148);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#3a3a44';
    ctx.beginPath();
    ctx.ellipse(0, -148, 10, 4, 0, 0, TAU);
    ctx.fill();
  }
}

// ------------------------------------------------------------------ The Elder Bough
function drawElder(ctx, lm, env, time) {
  sh(ctx, env, 4, 2, 92, 26, 1.7);
  // roots
  ctx.strokeStyle = '#4a3526';
  ctx.lineCap = 'round';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-10, -8); ctx.quadraticCurveTo(-40, 0, -60, 10);
  ctx.moveTo(10, -8); ctx.quadraticCurveTo(42, 2, 62, 12);
  ctx.stroke();
  // trunk with a door
  ctx.fillStyle = '#5a4130';
  ctx.beginPath();
  ctx.moveTo(-24, 0);
  ctx.quadraticCurveTo(-18, -40, -16, -74);
  ctx.lineTo(18, -74);
  ctx.quadraticCurveTo(20, -38, 26, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(124, 96, 68, 0.55)';
  ctx.beginPath();
  ctx.moveTo(-22, 0); ctx.quadraticCurveTo(-16, -40, -14, -72); ctx.lineTo(-6, -72); ctx.lineTo(-8, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#33241b';
  ctx.beginPath();
  ctx.moveTo(-7, 0); ctx.lineTo(-7, -22); ctx.quadraticCurveTo(0, -30, 7, -22); ctx.lineTo(7, 0);
  ctx.closePath();
  ctx.fill();
  // vast layered canopy
  const sway = Math.sin(time * 0.6) * 2.2;
  const layers = [
    [-52, -96, 46, 34, '#2f4634'], [50, -98, 46, 34, '#2f4634'], [0, -122, 58, 44, '#2b4231'],
    [-40, -112, 38, 30, '#3c5a3d'], [36, -114, 40, 30, '#3c5a3d'], [-4, -132, 44, 34, '#46684a'],
    [-36, -130, 24, 18, '#5d8152'], [-2, -146, 28, 20, '#6f9259'], [28, -126, 22, 16, '#587a4c'],
    [-12, -152, 14, 9, '#93ad6a'],
  ];
  for (const [cx, cy, rx, ry, col] of layers) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(cx + sway * (1 + cy / 200), cy, rx, ry, 0, 0, TAU);
    ctx.fill();
  }
  // hanging lanterns on strings
  for (const [lx, ly, len] of [[-44, -74, 26], [-18, -70, 34], [16, -72, 30], [42, -76, 22]]) {
    ctx.strokeStyle = 'rgba(40, 30, 22, 0.7)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(lx + sway, ly);
    ctx.lineTo(lx + sway * 1.4 + Math.sin(time * 1.5 + lx) * 2, ly + len);
    ctx.stroke();
    const fl = 0.8 + 0.2 * Math.sin(time * 3.1 + lx);
    ctx.fillStyle = `rgba(255, 208, 126, ${fl.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(lx + sway * 1.4 + Math.sin(time * 1.5 + lx) * 2, ly + len + 3, 4.4, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 244, 210, 0.9)';
    ctx.beginPath();
    ctx.arc(lx + sway * 1.4, ly + len + 3, 1.8, 0, TAU);
    ctx.fill();
  }
}

// ------------------------------------------------------------------ Brann's Rest
function drawFerry(ctx, lm, env, time) {
  sh(ctx, env, 0, 0, 52, 14, 1.3);
  // jetty planks running east into the lake
  ctx.save();
  ctx.translate(34, 8);
  ctx.rotate(0.12);
  ctx.fillStyle = '#6f5236';
  ctx.fillRect(0, -12, 92, 24);
  ctx.strokeStyle = 'rgba(46, 32, 20, 0.6)';
  ctx.lineWidth = 1.4;
  for (let i = 4; i < 92; i += 9) {
    ctx.beginPath(); ctx.moveTo(i, -12); ctx.lineTo(i, 12); ctx.stroke();
  }
  ctx.fillStyle = '#3e2c1c';
  for (let i = 8; i < 92; i += 24) {
    ctx.beginPath(); ctx.arc(i, -13, 3.4, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(i, 13, 3.4, 0, TAU); ctx.fill();
  }
  ctx.restore();
  // hut
  ctx.fillStyle = '#9a8264';
  ctx.fillRect(-40, -44, 60, 44);
  ctx.fillStyle = 'rgba(70, 52, 36, 0.5)';
  for (let i = 0; i < 6; i++) ctx.fillRect(-40 + i * 10, -43, 2, 42);
  ctx.fillStyle = '#42362d';
  ctx.beginPath();
  ctx.moveTo(-48, -42); ctx.lineTo(-10, -74); ctx.lineTo(28, -42); ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2f2620';
  ctx.fillRect(-22, -28, 13, 28);
  windowGlow(ctx, 2, -24, 14, 13, time, 8);
  // mooring lantern
  ctx.fillStyle = '#3f2e20';
  ctx.fillRect(30, -30, 3.4, 32);
  ctx.fillStyle = '#ffd482';
  ctx.beginPath(); ctx.arc(31.7, -33, 4.6, 0, TAU); ctx.fill();
  ctx.fillStyle = '#fff0c8';
  ctx.beginPath(); ctx.arc(31.7, -33, 1.8, 0, TAU); ctx.fill();
}

// ------------------------------------------------------------------ Hushed Isle shrine
function drawIsle(ctx, lm, env, time) {
  sh(ctx, env, 0, 2, 36, 12, 1.1);
  // ring of small stones
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + 0.3;
    const sx = Math.cos(a) * 34, sy = Math.sin(a) * 15 + 2;
    ctx.fillStyle = i % 2 ? '#8b8794' : '#767280';
    ctx.beginPath();
    ctx.ellipse(sx, sy - 5, 5, 8, 0, 0, TAU);
    ctx.fill();
  }
  // stone lantern with a cold pale flame
  ctx.fillStyle = '#8b8794';
  ctx.fillRect(-4, -30, 8, 22);
  ctx.beginPath();
  ctx.moveTo(-12, -30); ctx.lineTo(12, -30); ctx.lineTo(8, -40); ctx.lineTo(-8, -40); ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-13, -44); ctx.lineTo(0, -56); ctx.lineTo(13, -44); ctx.closePath();
  ctx.fill();
  const fl = 0.8 + 0.2 * Math.sin(time * 2.7);
  ctx.fillStyle = `rgba(180, 232, 255, ${fl.toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(0, -36, 4.2, 4.8, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(236, 250, 255, 0.9)';
  ctx.beginPath();
  ctx.ellipse(0, -36, 1.8, 2.4, 0, 0, TAU);
  ctx.fill();
}

// ------------------------------------------------------------------ Wayfarer's Cairn
function drawCairn(ctx, lm, env) {
  sh(ctx, env, 0, 0, 20, 6, 1);
  const stones = [[0, 0, 18, 7], [-2, -10, 14, 6], [1, -19, 11, 5], [0, -27, 8, 4], [0, -33, 5, 3]];
  for (let i = 0; i < stones.length; i++) {
    const [sx, sy, rx, ry] = stones[i];
    ctx.fillStyle = i % 2 ? '#8b8790' : '#77737c';
    ctx.beginPath();
    ctx.ellipse(sx, sy - ry * 0.6, rx, ry, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(196, 192, 200, 0.5)';
    ctx.beginPath();
    ctx.ellipse(sx - rx * 0.3, sy - ry, rx * 0.5, ry * 0.4, 0, 0, TAU);
    ctx.fill();
  }
  ctx.strokeStyle = '#b5482f';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -36);
  ctx.quadraticCurveTo(6, -44, 14, -42);
  ctx.stroke();
}

const DRAWERS = {
  marrow: drawMarrow, windmill: drawWindmill, fordbridge: drawFordBridge, plankbridge: drawPlankBridge,
  abbey: drawAbbey, stones: drawStones, bell: drawBell, kiln: drawKiln, spire: drawSpire,
  elder: drawElder, ferry: drawFerry, isle: drawIsle, cairn: drawCairn,
};

export function drawLandmark(ctx, lm, env, time, world) {
  const fn = DRAWERS[lm.kind];
  if (!fn) return;
  ctx.save();
  ctx.translate(lm.x, lm.y);
  if (lm.kind !== 'fordbridge' && lm.kind !== 'plankbridge') {
    if (lm.rot) ctx.rotate(lm.rot);
  }
  fn(ctx, lm, env, time, world);
  ctx.restore();
}

/** Lights cast by a landmark, in world coordinates. */
export function landmarkLights(lm, env, world, out) {
  const push = (x, y, r, a, c, flicker, reflect) => out.push({ x: x + lm.x, y: y + lm.y, r, a, c, flicker, reflect });
  switch (lm.kind) {
    case 'marrow':
      push(-26, -36, 200, 0.95, [255, 196, 118], 0.2, true);
      push(28, -34, 170, 0.9, [255, 196, 118], 0.5, true);
      push(61, -42, 130, 0.85, [255, 206, 130], 0.8, true);
      break;
    case 'windmill':
      push(0, -38, 120, 0.7, [255, 200, 124], 0.4, false);
      break;
    case 'abbey':
      if (world && world.litById && world.litById.abbey) push(0, -30, 230, 0.95, [255, 204, 130], 0.3, false);
      break;
    case 'spire':
      if (world && world.litById && world.litById.spire) push(0, -162, 300, 1, [255, 214, 140], 0.6, false);
      break;
    case 'kiln':
      push(0, -14, 180, 0.9, [255, 142, 62], 0.9, false);
      break;
    case 'elder':
      push(-44, -45, 150, 0.85, [255, 202, 122], 0.2, false);
      push(16, -40, 150, 0.85, [255, 202, 122], 0.55, false);
      push(42, -52, 130, 0.8, [255, 202, 122], 0.75, false);
      break;
    case 'ferry':
      push(2, -24, 190, 0.9, [255, 198, 120], 0.35, true);
      push(31.7, -33, 120, 0.8, [255, 204, 128], 0.9, true);
      break;
    case 'isle':
      push(0, -36, 150, 0.8, [176, 228, 255], 0.6, true);
      break;
    default:
      break;
  }
}

export { COLORS };