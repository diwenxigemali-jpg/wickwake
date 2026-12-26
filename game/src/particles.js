// Short-lived motes: dust off boots and runners, spray in the fords, the sparkle of a taken
// feather, embers off a camp fire, and the gulls that wheel over the islands.

import { PALETTE } from './config.js';
import { hash2 } from './noise.js';

export function createParticles() {
  return [];
}

function push(list, p) {
  if (list.length > 420) list.shift();
  list.push(p);
}

export function spawnDust(list, x, y, tone = 'dust') {
  const colour = tone === 'sand' ? PALETTE.sand : tone === 'snow' ? PALETTE.snow : tone === 'spray' ? PALETTE.foam : '#c9b89a';
  for (let i = 0; i < 3; i++) {
    push(list, {
      x: x + (Math.random() - 0.5) * 10,
      y: y + 4 + (Math.random() - 0.5) * 6,
      vx: (Math.random() - 0.5) * 26,
      vy: -8 - Math.random() * 16,
      life: 0,
      max: 0.5 + Math.random() * 0.3,
      size: 3 + Math.random() * 3,
      colour,
      kind: 'puff',
    });
  }
}

export function spawnSparkle(list, x, y, colour = PALETTE.gold) {
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    push(list, {
      x,
      y,
      vx: Math.cos(a) * (40 + Math.random() * 60),
      vy: Math.sin(a) * (40 + Math.random() * 60) - 20,
      life: 0,
      max: 0.7 + Math.random() * 0.3,
      size: 2.4,
      colour,
      kind: 'spark',
    });
  }
}

export function spawnEmber(list, x, y) {
  push(list, {
    x: x + (Math.random() - 0.5) * 10,
    y: y - 6,
    vx: (Math.random() - 0.5) * 14,
    vy: -22 - Math.random() * 22,
    life: 0,
    max: 1.1 + Math.random() * 0.6,
    size: 1.8,
    colour: PALETTE.ember,
    kind: 'spark',
  });
}

export function updateParticles(list, dt) {
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i];
    p.life += dt;
    if (p.life >= p.max) {
      list.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 1 - Math.min(1, dt * 2.4);
    p.vy *= 1 - Math.min(1, dt * 1.2);
  }
}

export function drawParticles(ctx, list, camera) {
  for (const p of list) {
    const t = p.life / p.max;
    const sx = p.x - camera.x;
    const sy = p.y - camera.y;
    ctx.globalAlpha = (1 - t) * (p.kind === 'spark' ? 0.95 : 0.55);
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.arc(sx, sy, p.kind === 'spark' ? p.size * (1 - t * 0.5) : p.size * (1 + t * 1.4), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawGulls(ctx, state, camera, time) {
  ctx.strokeStyle = 'rgba(243,237,224,0.85)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 7; i++) {
    const bx = hash2(i, 3, 77) * 4800;
    const by = hash2(i, 9, 77) * 3600;
    const orbit = 120 + hash2(i, 5, 77) * 160;
    const speed = 0.25 + hash2(i, 7, 77) * 0.25;
    const a = time * speed + i * 1.7;
    const x = bx + Math.cos(a) * orbit - camera.x;
    const y = by + Math.sin(a) * orbit * 0.6 - camera.y - 60;
    if (x < -40 || y < -40 || x > 1320 || y > 760) continue;
    const flap = Math.sin(time * 7 + i) * 4;
    ctx.beginPath();
    ctx.moveTo(x - 8, y - flap);
    ctx.quadraticCurveTo(x - 3, y - 3, x, y);
    ctx.quadraticCurveTo(x + 3, y - 3, x + 8, y - flap);
    ctx.stroke();
  }
}
