// Saving to localStorage: the whole night's progress in one small record, plus sound prefs.
// Every read is defensive — a corrupt or missing save must never stop the game from starting.

import { SAVE_KEY, PREF_KEY, PLAYER } from './config.js';
import { resetWorld, setWaystoneLit, lanternRadius, oilMax } from './world.js';
import { updatePlayerAmbient } from './player.js';

function encU8(u8) {
  let s = '';
  const CH = 0x8000;
  for (let i = 0; i < u8.length; i += CH) {
    s += String.fromCharCode.apply(null, u8.subarray(i, Math.min(u8.length, i + CH)));
  }
  try { return btoa(s); } catch (e) { return ''; }
}

function decU8(str, len) {
  const out = new Uint8Array(len);
  if (!str) return out;
  try {
    const bin = atob(str);
    for (let i = 0; i < Math.min(len, bin.length); i++) out[i] = bin.charCodeAt(i) & 1;
  } catch (e) { /* ignore */ }
  return out;
}

export function serializeGame(g) {
  const world = g.world, p = g.player;
  const litPosts = [];
  world.props.props.forEach((pr, i) => { if (pr.kind === 'post' && pr.lit) litPosts.push(i); });
  return {
    v: 2,
    seed: world.seed,
    clock: g.clock,
    day: g.day,
    player: {
      x: p.x, y: p.y, facing: p.facing, lanternLevel: p.lanternLevel,
      oil: p.oil, warmth: p.warmth,
    },
    boat: { x: g.boat.x, y: g.boat.y, angle: g.boat.angle },
    waystones: world.waystones.map((w) => (w.lit ? 1 : 0)),
    litPosts,
    moths: world.moths.map((m) => (m.got ? 1 : 0)),
    blooms: world.blooms.map((b) => (b.got ? 1 : 0)),
    stats: { ...g.stats },
    trail: g.trail.slice(-500).map((t) => [Math.round(t[0]), Math.round(t[1])]),
    visited: encU8(g.visited),
    npcMet: { ...g.npcMet },
    muted: !!g.muted,
  };
}

/** Apply a save record to an existing game; the world is reset first. */
export function applySave(g, d, keepScreen = true) {
  if (!d || d.v !== 2) return false;
  const world = g.world, p = g.player;
  resetWorld(world);
  if (Array.isArray(d.waystones)) {
    for (let i = 0; i < world.waystones.length; i++) {
      if (d.waystones[i]) setWaystoneLit(world, i, true);
    }
  }
  if (Array.isArray(d.litPosts)) {
    for (const i of d.litPosts) {
      const pr = world.props.props[i];
      if (pr && pr.kind === 'post') pr.lit = true;
    }
  }
  if (Array.isArray(d.moths)) for (let i = 0; i < world.moths.length; i++) world.moths[i].got = !!d.moths[i];
  if (Array.isArray(d.blooms)) {
    for (let i = 0; i < world.blooms.length; i++) {
      world.blooms[i].got = !!d.blooms[i];
      world.blooms[i].regrow = d.blooms[i] ? 90 : 0;
    }
  }
  p.lanternLevel = Math.max(1, Math.min(5, (d.player && d.player.lanternLevel) || 1));
  p.oil = Math.max(0, Math.min(oilMax(p), (d.player && d.player.oil) || PLAYER.oilMax));
  p.warmth = Math.max(12, Math.min(PLAYER.warmthMax, (d.player && d.player.warmth) || PLAYER.warmthMax));
  p.facing = (d.player && d.player.facing) || 'up';
  p.onBoat = false; p.vx = 0; p.vy = 0; p.hasten = false; p.moving = false;
  p.hurtCd = 0; p.flareCd = 0; p.flareAnim = 0; p.collapsing = false;
  if (d.player && Number.isFinite(d.player.x) && Number.isFinite(d.player.y)) { p.x = d.player.x; p.y = d.player.y; }
  if (d.boat && Number.isFinite(d.boat.x)) {
    g.boat.x = d.boat.x; g.boat.y = d.boat.y; g.boat.angle = d.boat.angle || 0;
    g.boat.vx = 0; g.boat.vy = 0;
  }
  g.clock = Number.isFinite(d.clock) ? d.clock : g.clock;
  g.day = Number.isFinite(d.day) ? d.day : 1;
  if (d.stats) g.stats = { steps: 0, wisps: 0, playTime: 0, moths: 0, oilCollected: 0, ...d.stats };
  g.trail = Array.isArray(d.trail) ? d.trail.filter((t) => Array.isArray(t) && t.length === 2).map((t) => [t[0], t[1]]) : [];
  const cols = Math.ceil(5200 / 80), rows = Math.ceil(3800 / 80);
  g.visited = decU8(d.visited, cols * rows);
  g.npcMet = d.npcMet && typeof d.npcMet === 'object' ? { ...d.npcMet } : {};
  g.gloam = []; g.parts = []; g.ripples = []; g.toasts = []; g.dialogue = null; g.fireflies = []; g.leaves = [];
  g.gloamTimer = 4;
  g.cam.x = p.x; g.cam.y = p.y - 40;
  if (keepScreen) g.screen = 'play';
  // make sure the starting tile is revealed
  markStart(g, p.x, p.y);
  void lanternRadius; void updatePlayerAmbient;
  return true;
}

function markStart(g, x, y) {
  const cols = Math.ceil(5200 / 80), rows = Math.ceil(3800 / 80);
  const cx = Math.floor(x / 80), cy = Math.floor(y / 80);
  for (let oy = -2; oy <= 2; oy++) for (let ox = -2; ox <= 2; ox++) {
    if (ox * ox + oy * oy > 6) continue;
    const ix = cx + ox, iy = cy + oy;
    if (ix >= 0 && iy >= 0 && ix < cols && iy < rows) g.visited[iy * cols + ix] = 1;
  }
}

export function saveGame(g) {
  try {
    const data = serializeGame(g);
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    g.saveFlash = 1.6;
    return true;
  } catch (e) { return false; }
}

export function readSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw);
    return d && d.v === 2 ? d : null;
  } catch (e) { return null; }
}

export function hasSave() { return !!readSave(); }

export function loadGame(g) {
  const d = readSave();
  if (!d) return false;
  return applySave(g, d);
}

export function clearSave() {
  try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
}

export function readPrefs() {
  try {
    const raw = localStorage.getItem(PREF_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (e) { return {}; }
}

export function writePrefs(prefs) {
  try { localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); } catch (e) { /* ignore */ }
}