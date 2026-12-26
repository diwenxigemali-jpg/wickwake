// The day's work: five letters to five doors before the storm lands, the feathers that
// widen the sail, and what happens when the wolves get you.

import { DELIVERIES, SITES, siteById } from './worlddata.js';
import { DAY_LENGTH_SEC, STORM, PLAYER } from './config.js';

export function createLetters() {
  return DELIVERIES.map((d) => ({ ...d, delivered: false }));
}

export function deliveredCount(state) {
  return state.letters.filter((l) => l.delivered).length;
}

export function deliverLetter(state, letter) {
  if (letter.delivered) return false;
  letter.delivered = true;
  state.stats.delivered += 1;
  const left = state.letters.length - deliveredCount(state);
  state.fx.chime();
  state.fx.toast(left === 0 ? 'Every letter delivered' : `Delivered — ${left} to go`);
  return true;
}

export function nearestUndelivered(state, x, y) {
  let best = null;
  for (const letter of state.letters) {
    if (letter.delivered) continue;
    const site = siteById(letter.site);
    const d = Math.hypot(site.x - x, site.y - y);
    if (!best || d < best.distance) best = { letter, site, distance: d };
  }
  return best;
}

export function dayFraction(state) {
  return Math.min(1, state.time / DAY_LENGTH_SEC);
}

export function stormPhase(state) {
  const f = dayFraction(state);
  if (f >= STORM.landAt) return 'landed';
  if (f >= STORM.warningAt) return 'warning';
  return 'calm';
}

export function resolveOutcome(state) {
  if (deliveredCount(state) === state.letters.length) return 'victory';
  if (stormPhase(state) === 'landed') return 'defeat';
  return null;
}

export function objectiveLine(state) {
  const next = nearestUndelivered(state, state.player.x, state.player.y);
  if (!next) return 'All letters delivered';
  return `Next: ${next.letter.recipient} · ${next.site.name}`;
}

export function respawnPoint(world, x, y) {
  const nearest = world.nearestSite(x, y, (s) => s.kind === 'camp');
  const site = nearest ? nearest.site : SITES[0];
  return { x: site.x + 34, y: site.y + 44 };
}

// A wolf catches the postie: no letters are lost, but the walk back to a fire costs daylight.
export function handleCaught(state, world) {
  const p = state.player;
  const spot = respawnPoint(world, p.x, p.y);
  p.x = spot.x;
  p.y = spot.y;
  p.vx = 0;
  p.vy = 0;
  p.onSled = false;
  p.stamina = 0;
  p.exhausted = true;
  state.sled.x = spot.x - 36;
  state.sled.y = spot.y + 8;
  state.time = Math.min(DAY_LENGTH_SEC, state.time + 20);
  state.stats.caught += 1;
  state.wolves.length = 0;
  state.fx.toast('The wolves drove you back to the fire — twenty seconds of daylight gone');
}
