// The chart: a parchment map of the islands drawn from the same terrain colours the game
// renders, with fog over ground not yet walked, the postie's trail, the landmarks and the
// post book of letters on the right.

import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, PALETTE, FONT } from './config.js';
import { shadeTerrain } from './terrain.js';
import { FOG_CELL } from './world.js';
import { SITES, BRIDGES, FORDS } from './worlddata.js';
import { deliveredCount, nearestUndelivered } from './quests.js';
import { sledLevel } from './player.js';

const MAP_X = 36;
const MAP_Y = 40;
const MAP_W = 853;
const MAP_H = 640;
const SCALE = MAP_H / WORLD_H;

let baseChart = null;

function buildChart(world) {
  const canvas = document.createElement('canvas');
  canvas.width = MAP_W;
  canvas.height = MAP_H;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(MAP_W, MAP_H);
  const data = image.data;
  const out = [0, 0, 0];
  let p = 0;
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      shadeTerrain(world.terrain, (x + 0.5) / SCALE, (y + 0.5) / SCALE, out);
      data[p++] = out[0] * 0.86 + 24;
      data[p++] = out[1] * 0.84 + 20;
      data[p++] = out[2] * 0.78 + 14;
      data[p++] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

function toMap(x, y) {
  return [MAP_X + x * SCALE, MAP_Y + y * SCALE];
}

function drawGlyph(ctx, kind, x, y, delivered) {
  ctx.fillStyle = PALETTE.parchmentInk;
  ctx.strokeStyle = PALETTE.parchmentInk;
  ctx.lineWidth = 1.6;
  if (kind === 'camp') {
    ctx.beginPath();
    ctx.moveTo(x - 6, y + 5);
    ctx.lineTo(x, y - 6);
    ctx.lineTo(x + 6, y + 5);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'tower') {
    ctx.fillRect(x - 3, y - 9, 6, 14);
    ctx.beginPath();
    ctx.moveTo(x - 5, y - 9);
    ctx.lineTo(x, y - 14);
    ctx.lineTo(x + 5, y - 9);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'ring') {
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.stroke();
  } else if (kind === 'observatory') {
    ctx.beginPath();
    ctx.arc(x, y - 2, 6, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(x - 6, y - 2, 12, 7);
  } else {
    ctx.fillRect(x - 6, y - 5, 12, 10);
    ctx.beginPath();
    ctx.moveTo(x - 7, y - 5);
    ctx.lineTo(x, y - 11);
    ctx.lineTo(x + 7, y - 5);
    ctx.closePath();
    ctx.fill();
  }
  if (delivered) {
    ctx.fillStyle = PALETTE.ember;
    ctx.beginPath();
    ctx.arc(x + 9, y - 8, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawChart(ctx, state, world, time) {
  if (!baseChart) baseChart = buildChart(world);

  ctx.fillStyle = 'rgba(12,16,22,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = PALETTE.parchment;
  ctx.fillRect(MAP_X - 14, MAP_Y - 26, MAP_W + 28, MAP_H + 42);
  ctx.strokeStyle = PALETTE.parchmentInk;
  ctx.lineWidth = 2;
  ctx.strokeRect(MAP_X - 14, MAP_Y - 26, MAP_W + 28, MAP_H + 42);
  ctx.drawImage(baseChart, MAP_X, MAP_Y);

  ctx.fillStyle = 'rgba(236,223,195,0.93)';
  const cell = FOG_CELL * SCALE;
  for (let j = 0; j < world.fogRows; j++) {
    for (let i = 0; i < world.fogCols; i++) {
      if (world.fog[j * world.fogCols + i]) continue;
      ctx.fillRect(MAP_X + i * cell - 0.5, MAP_Y + j * cell - 0.5, cell + 1, cell + 1);
    }
  }

  ctx.strokeStyle = PALETTE.ember;
  ctx.lineWidth = 2;
  ctx.beginPath();
  world.trail.forEach((pt, idx) => {
    const [mx, my] = toMap(pt.x, pt.y);
    if (idx === 0) ctx.moveTo(mx, my);
    else ctx.lineTo(mx, my);
  });
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = FONT.label;
  for (const site of SITES) {
    const [mx, my] = toMap(site.x, site.y);
    const letter = state.letters.find((l) => l.site === site.id);
    const seen = world.isRevealed(site.x, site.y);
    if (!seen && !letter) continue;
    drawGlyph(ctx, site.kind, mx, my, letter ? letter.delivered : false);
    ctx.fillStyle = PALETTE.parchmentInk;
    ctx.fillText(site.name, mx, my + 20);
  }
  for (const f of world.feathers) {
    if (!f.taken || !world.isRevealed(f.x, f.y)) continue;
    const [mx, my] = toMap(f.x, f.y);
    ctx.fillStyle = '#b98a2e';
    ctx.fillRect(mx - 1.5, my - 4, 3, 8);
  }

  const [px, py] = toMap(state.player.x, state.player.y);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(state.player.facing);
  ctx.fillStyle = PALETTE.emberDeep;
  ctx.beginPath();
  ctx.moveTo(9, 0);
  ctx.lineTo(-6, 6);
  ctx.lineTo(-3, 0);
  ctx.lineTo(-6, -6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  const panelX = MAP_X + MAP_W + 34;
  ctx.fillStyle = PALETTE.parchment;
  ctx.fillRect(panelX, MAP_Y - 26, VIEW_W - panelX - 24, MAP_H + 42);
  ctx.strokeStyle = PALETTE.parchmentInk;
  ctx.strokeRect(panelX, MAP_Y - 26, VIEW_W - panelX - 24, MAP_H + 42);
  ctx.fillStyle = PALETTE.parchmentInk;
  ctx.textAlign = 'left';
  ctx.font = FONT.title;
  ctx.fillText('The Post Book', panelX + 18, MAP_Y + 6);
  ctx.font = FONT.small;
  ctx.fillText(`Charted ${(world.revealedShare() * 100).toFixed(0)}% of the islands`, panelX + 18, MAP_Y + 30);

  let y = MAP_Y + 66;
  for (const letter of state.letters) {
    const site = SITES.find((s) => s.id === letter.site);
    ctx.fillStyle = letter.delivered ? PALETTE.ember : PALETTE.parchmentDark;
    ctx.fillRect(panelX + 18, y - 11, 14, 10);
    ctx.fillStyle = PALETTE.parchmentInk;
    ctx.font = FONT.body;
    ctx.fillText(letter.recipient, panelX + 42, y);
    ctx.font = FONT.small;
    ctx.fillStyle = 'rgba(75,61,48,0.75)';
    ctx.fillText(letter.delivered ? `delivered · ${site.name}` : `${site.name} · ${letter.letter}`, panelX + 42, y + 16);
    y += 44;
  }

  ctx.fillStyle = PALETTE.parchmentInk;
  ctx.font = FONT.body;
  ctx.fillText(`Feathers ${state.feathersTaken} / ${world.feathers.length}`, panelX + 18, y + 12);
  ctx.fillText(`Sail level ${sledLevel(state)}`, panelX + 18, y + 34);
  ctx.fillText(`Walked ${(state.stats.distance / 100).toFixed(0)} chains`, panelX + 18, y + 56);

  const wind = state.weather.wind;
  ctx.save();
  ctx.translate(panelX + 40, y + 104);
  ctx.rotate(wind.angle);
  ctx.strokeStyle = PALETTE.parchmentInk;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-18, 0);
  ctx.lineTo(18, 0);
  ctx.lineTo(10, -6);
  ctx.moveTo(18, 0);
  ctx.lineTo(10, 6);
  ctx.stroke();
  ctx.restore();
  ctx.font = FONT.small;
  ctx.fillText(`Wind ${state.weather.kind}`, panelX + 68, y + 108);

  const next = nearestUndelivered(state, state.player.x, state.player.y);
  ctx.font = FONT.small;
  if (next) {
    ctx.fillText(`Nearest letter: ${next.site.name}`, panelX + 18, y + 144);
    ctx.fillText(`${(next.distance / 12).toFixed(0)} paces ${compassWord(next.site.x - state.player.x, next.site.y - state.player.y)}`, panelX + 18, y + 162);
  }
  ctx.fillText('M / Tab — fold the chart', panelX + 18, y + 196);

  ctx.textAlign = 'center';
  ctx.font = FONT.label;
  ctx.fillStyle = PALETTE.parchmentInk;
  ctx.fillText('THE VESS ISLANDS', MAP_X + MAP_W / 2, MAP_Y - 6);
  for (const b of BRIDGES) {
    const [mx, my] = toMap(b.x, b.y);
    ctx.fillStyle = PALETTE.parchmentInk;
    ctx.fillText('⌒', mx, my + 4);
  }
  for (const f of FORDS) {
    const [mx, my] = toMap(f.x, f.y);
    ctx.fillStyle = PALETTE.parchmentInk;
    ctx.fillText('≈', mx, my + 4);
  }
  void time;
  void deliveredCount;
}

export function compassWord(dx, dy) {
  const a = Math.atan2(dy, dx);
  const words = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];
  const idx = Math.round(((a + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 4)) % 8;
  return words[idx];
}
