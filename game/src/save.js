// Autosave: the round is written to localStorage as the postie walks, so a reload offers
// Continue on the title screen. Nothing but the round is stored.

import { SAVE_KEY } from './config.js';

export function hasSave() {
  try {
    return Boolean(localStorage.getItem(SAVE_KEY));
  } catch {
    return false;
  }
}

export function clearSave() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    /* storage unavailable */
  }
}

export function saveGame(state, world) {
  try {
    const data = {
      v: 1,
      time: state.time,
      player: { x: state.player.x, y: state.player.y, stamina: state.player.stamina, onSled: state.player.onSled },
      sled: { x: state.sled.x, y: state.sled.y, heading: state.sled.heading },
      feathersTaken: state.feathersTaken,
      takenIds: world.feathers.filter((f) => f.taken).map((f) => f.id),
      letters: state.letters.map((l) => l.delivered),
      stats: state.stats,
      fog: Array.from(world.fog).join(''),
      trail: world.trail.slice(-400).map((t) => [Math.round(t.x), Math.round(t.y)]),
      weather: state.weather.kind,
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    return data && data.v === 1 ? data : null;
  } catch {
    return null;
  }
}

export function applySave(state, world, data) {
  state.time = data.time;
  state.player.x = data.player.x;
  state.player.y = data.player.y;
  state.player.stamina = data.player.stamina;
  state.player.onSled = data.player.onSled;
  state.sled.x = data.sled.x;
  state.sled.y = data.sled.y;
  state.sled.heading = data.sled.heading;
  state.feathersTaken = data.feathersTaken;
  state.letters.forEach((l, i) => {
    l.delivered = Boolean(data.letters[i]);
  });
  state.stats = { ...state.stats, ...data.stats };
  state.weather.kind = data.weather || 'clear';
  const taken = new Set(data.takenIds);
  for (const f of world.feathers) f.taken = taken.has(f.id);
  for (let k = 0; k < world.fog.length && k < data.fog.length; k++) world.fog[k] = data.fog[k] === '1' ? 1 : 0;
  world.trail = data.trail.map(([x, y]) => ({ x, y }));
}
