// Everything drawn over the world: the postie's instruments, prompts, toasts, the dialogue
// plate, and the title, pause and end screens.

import { VIEW_W, VIEW_H, PALETTE, FONT, DAY_LENGTH_SEC, PLAYER } from './config.js';
import { deliveredCount, dayFraction, stormPhase, objectiveLine, nearestUndelivered } from './quests.js';
import { sledLevel } from './player.js';
import { compassWord } from './map.js';
import { TITLE_LINES } from './worlddata.js';

export function pushToast(state, text) {
  state.toasts.push({ text, life: 0 });
  if (state.toasts.length > 4) state.toasts.shift();
}

export function updateToasts(state, dt) {
  for (let i = state.toasts.length - 1; i >= 0; i--) {
    state.toasts[i].life += dt;
    if (state.toasts[i].life > 3.6) state.toasts.splice(i, 1);
  }
}

function plate(ctx, x, y, w, h, alpha = 0.62) {
  ctx.fillStyle = `rgba(16,22,30,${alpha})`;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(236,223,195,0.28)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

function clockText(hour) {
  const h = Math.floor(hour);
  const m = Math.floor((hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function phaseWord(hour) {
  if (hour < 5) return 'Night';
  if (hour < 8) return 'Dawn';
  if (hour < 17) return 'Day';
  if (hour < 20.5) return 'Dusk';
  return 'Night';
}

function drawEnvelope(ctx, x, y, delivered) {
  ctx.fillStyle = delivered ? PALETTE.ember : 'rgba(236,223,195,0.22)';
  ctx.fillRect(x, y, 22, 15);
  ctx.strokeStyle = delivered ? PALETTE.bone : 'rgba(236,223,195,0.7)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(x + 0.5, y + 0.5, 21, 14);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + 11, y + 8);
  ctx.lineTo(x + 22, y);
  ctx.stroke();
  if (delivered) {
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(x + 11, y + 8, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawHud(ctx, state, world, time) {
  const p = state.player;
  plate(ctx, 18, 16, 268, 78);
  state.letters.forEach((letter, i) => drawEnvelope(ctx, 30 + i * 30, 26, letter.delivered));
  ctx.font = FONT.label;
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.bone;
  ctx.fillText(`LETTERS ${deliveredCount(state)}/${state.letters.length}`, 190, 38);

  ctx.fillStyle = PALETTE.gold;
  ctx.font = FONT.small;
  ctx.fillText(`Feathers ${state.feathersTaken}/${world.feathers.length}`, 30, 62);
  const level = sledLevel(state);
  ctx.fillStyle = PALETTE.bone;
  ctx.fillText(`Sail Lv ${level}`, 150, 62);
  for (let i = 0; i < PLAYER.sledLevelMax; i++) {
    ctx.fillStyle = i < level ? PALETTE.gold : 'rgba(236,223,195,0.25)';
    ctx.fillRect(212 + i * 9, 54, 6, 9);
  }

  ctx.fillStyle = 'rgba(236,223,195,0.22)';
  ctx.fillRect(30, 74, 150, 7);
  ctx.fillStyle = p.exhausted ? PALETTE.ember : PALETTE.bone;
  ctx.fillRect(30, 74, (150 * p.stamina) / p.staminaMax, 7);
  ctx.font = FONT.label;
  ctx.fillStyle = 'rgba(236,223,195,0.8)';
  ctx.fillText(p.onSled ? 'ON THE SLED' : p.exhausted ? 'WINDED' : 'BREATH', 188, 81);

  const fReady = 1 - Math.min(1, (state.flareCd || 0) / 1.2);
  plate(ctx, 18, 98, 268, 22);
  ctx.fillStyle = 'rgba(236,223,195,0.2)'; ctx.fillRect(30, 106, 98, 6);
  ctx.fillStyle = fReady >= 1 ? PALETTE.gold : PALETTE.ember; ctx.fillRect(30, 106, 98 * fReady, 6);
  ctx.fillStyle = fReady >= 1 ? PALETTE.gold : 'rgba(236,223,195,0.75)';
  ctx.fillText(fReady >= 1 ? 'F / SPACE  FLARE READY' : 'F / SPACE  RECHARGING', 136, 113);

  plate(ctx, VIEW_W - 246, 16, 228, 92);
  ctx.textAlign = 'left';
  ctx.font = FONT.title;
  ctx.fillStyle = PALETTE.bone;
  ctx.fillText(clockText(state.hour), VIEW_W - 234, 46);
  ctx.font = FONT.small;
  ctx.fillStyle = 'rgba(236,223,195,0.85)';
  ctx.fillText(`${phaseWord(state.hour)} · ${state.weather.kind}`, VIEW_W - 234, 65);
  const frac = dayFraction(state);
  const phase = stormPhase(state);
  ctx.fillStyle = 'rgba(236,223,195,0.22)';
  ctx.fillRect(VIEW_W - 234, 73, 204, 6);
  ctx.fillStyle = phase === 'warning' ? PALETTE.ember : PALETTE.gold;
  ctx.fillRect(VIEW_W - 234, 73, 204 * frac, 6);
  ctx.fillStyle = PALETTE.emberDeep;
  ctx.fillRect(VIEW_W - 234 + 204 * 0.8, 70, 2, 12);
  ctx.font = FONT.label;
  ctx.fillStyle = phase === 'warning' ? PALETTE.ember : 'rgba(236,223,195,0.75)';
  const left = Math.max(0, DAY_LENGTH_SEC - state.time);
  ctx.fillText(phase === 'warning' ? `STORM IN ${Math.ceil(left)}s` : 'STORM AT NIGHTFALL', VIEW_W - 234, 98);

  ctx.save();
  ctx.translate(VIEW_W - 46, 36);
  ctx.rotate(state.weather.wind.angle);
  ctx.strokeStyle = PALETTE.bone;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-12, 0);
  ctx.lineTo(12, 0);
  ctx.lineTo(6, -5);
  ctx.moveTo(12, 0);
  ctx.lineTo(6, 5);
  ctx.stroke();
  ctx.restore();

  const next = nearestUndelivered(state, p.x, p.y);
  if (next) {
    plate(ctx, VIEW_W - 330, VIEW_H - 78, 312, 60);
    ctx.textAlign = 'left';
    ctx.font = FONT.body;
    ctx.fillStyle = PALETTE.bone;
    ctx.fillText(next.site.name, VIEW_W - 316, VIEW_H - 54);
    ctx.font = FONT.small;
    ctx.fillStyle = 'rgba(236,223,195,0.8)';
    ctx.fillText(`${next.letter.recipient} · ${(next.distance / 12).toFixed(0)} paces ${compassWord(next.site.x - p.x, next.site.y - p.y)}`, VIEW_W - 316, VIEW_H - 32);
    ctx.save();
    ctx.translate(VIEW_W - 52, VIEW_H - 48);
    ctx.rotate(Math.atan2(next.site.y - p.y, next.site.x - p.x));
    ctx.fillStyle = PALETTE.ember;
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(-8, 9);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-8, -9);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.textAlign = 'left';
  ctx.font = FONT.small;
  ctx.fillStyle = 'rgba(236,223,195,0.82)';
  ctx.fillText(objectiveLine(state), 22, VIEW_H - 20);

  state.toasts.forEach((t, i) => {
    const alpha = Math.min(1, (3.6 - t.life) * 2);
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.font = FONT.body;
    const w = ctx.measureText(t.text).width + 28;
    plate(ctx, VIEW_W / 2 - w / 2, VIEW_H - 150 - i * 30, w, 26, 0.7);
    ctx.fillStyle = PALETTE.bone;
    ctx.textAlign = 'center';
    ctx.fillText(t.text, VIEW_W / 2, VIEW_H - 132 - i * 30);
    ctx.globalAlpha = 1;
  });

  if (state.prompt && state.screen === 'play') {
    ctx.font = FONT.body;
    const w = ctx.measureText(state.prompt).width + 32;
    plate(ctx, VIEW_W / 2 - w / 2, VIEW_H - 96, w, 30, 0.74);
    ctx.fillStyle = PALETTE.gold;
    ctx.textAlign = 'center';
    ctx.fillText(state.prompt, VIEW_W / 2, VIEW_H - 76);
  }
  if (state.hurtFlash > 0) {
    const vg = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.28, VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.68);
    vg.addColorStop(0, 'rgba(180,28,24,0)');
    vg.addColorStop(1, `rgba(180,28,24,${(state.hurtFlash / 0.45) * 0.48})`);
    ctx.fillStyle = vg; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  void time;
}

export function drawDialog(ctx, state) {
  const d = state.dialog;
  if (!d) return;
  plate(ctx, 180, VIEW_H - 190, VIEW_W - 360, 120, 0.82);
  ctx.textAlign = 'left';
  ctx.font = FONT.label;
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(d.name.toUpperCase(), 204, VIEW_H - 162);
  ctx.font = FONT.body;
  ctx.fillStyle = PALETTE.bone;
  wrapText(ctx, d.lines[d.index], 204, VIEW_H - 136, VIEW_W - 408, 22);
  ctx.font = FONT.small;
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(236,223,195,0.75)';
  ctx.fillText(d.index < d.lines.length - 1 ? 'E — next' : 'E — close', VIEW_W - 204, VIEW_H - 84);
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let cy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = word;
      cy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, cy);
}

export function drawTitle(ctx, state, time, hasSave) {
  ctx.fillStyle = 'rgba(10,14,22,0.56)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.bone;
  ctx.font = FONT.display;
  ctx.fillText('WINDWARD POST', VIEW_W / 2, 236);
  ctx.font = FONT.title;
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText('The Vess Islands', VIEW_W / 2, 282);
  ctx.font = FONT.body;
  ctx.fillStyle = 'rgba(243,237,224,0.9)';
  ctx.fillText(TITLE_LINES[0], VIEW_W / 2, 330);
  ctx.fillText(TITLE_LINES[1], VIEW_W / 2, 354);

  plate(ctx, VIEW_W / 2 - 250, 386, 500, 166, 0.6);
  ctx.font = FONT.small;
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(243,237,224,0.88)';
  const rows = [
    ['W A S D / arrows', 'walk, or steer the sled'],
    ['Shift', 'run (spends breath)'],
    ['E', 'talk, deliver, ride or park the sled'],
    ['F / Space', 'lantern flare (shoo mist wolves)'],
    ['Q', 'call the sled to you'],
    ['M / Tab', 'open the chart'],
    ['Esc', 'pause'],
  ];
  rows.forEach(([key, what], i) => {
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText(key, VIEW_W / 2 - 226, 412 + i * 20);
    ctx.fillStyle = 'rgba(243,237,224,0.88)';
    ctx.fillText(what, VIEW_W / 2 - 60, 412 + i * 20);
  });

  ctx.textAlign = 'center';
  ctx.font = FONT.title;
  ctx.fillStyle = PALETTE.bone;
  const blink = 0.65 + Math.sin(time * 3) * 0.35;
  ctx.globalAlpha = blink;
  ctx.fillText(hasSave ? 'ENTER — continue the round    ·    N — new round' : 'ENTER — begin the round', VIEW_W / 2, 590);
  ctx.globalAlpha = 1;
  void state;
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(10,14,22,0.66)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.bone;
  ctx.font = FONT.display;
  ctx.fillText('PAUSED', VIEW_W / 2, 300);
  ctx.font = FONT.body;
  ctx.fillStyle = 'rgba(243,237,224,0.88)';
  ctx.fillText('Esc — back to the road', VIEW_W / 2, 350);
  ctx.fillText('R — start the round again', VIEW_W / 2, 378);
}

export function drawEnd(ctx, state, outcome, time) {
  ctx.fillStyle = outcome === 'victory' ? 'rgba(20,26,34,0.6)' : 'rgba(14,16,24,0.76)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = outcome === 'victory' ? PALETTE.gold : PALETTE.ember;
  ctx.font = FONT.display;
  ctx.fillText(outcome === 'victory' ? 'THE ROUND IS WALKED' : 'THE STORM HAS LANDED', VIEW_W / 2, 250);
  ctx.font = FONT.body;
  ctx.fillStyle = PALETTE.bone;
  const lines =
    outcome === 'victory'
      ? ['Five letters, five doors, and the islands still standing.']
      : ['The glass fell and the skiff left without the last letters.'];
  for (const line of lines) ctx.fillText(line, VIEW_W / 2, 300);

  plate(ctx, VIEW_W / 2 - 220, 330, 440, 130, 0.62);
  ctx.font = FONT.small;
  const stats = [
    `Letters delivered ${deliveredCount(state)} / ${state.letters.length}`,
    `Feathers gathered ${state.feathersTaken} · sail level ${sledLevel(state)}`,
    `Walked ${(state.stats.distance / 100).toFixed(0)} chains · charted ${(state.stats.charted * 100).toFixed(0)}%`,
    `Driven back by wolves ${state.stats.caught}`,
  ];
  stats.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 360 + i * 24));

  ctx.font = FONT.title;
  ctx.globalAlpha = 0.7 + Math.sin(time * 3) * 0.3;
  ctx.fillStyle = PALETTE.bone;
  ctx.fillText(outcome === 'victory' ? 'C — walk the islands a while longer    ·    R — a new round' : 'R — walk the round again', VIEW_W / 2, 520);
  ctx.globalAlpha = 1;
}
