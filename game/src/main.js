// Entry point: bootstraps the canvas, input, audio, the state machine (title / play / pause /
// victory), autosave and the render loop. Also exposes a small debug API for the test harness.

import { VIEW_W, VIEW_H, TIME, STEP } from './config.js';
import { clamp, makeRng, TAU, easeInOut } from './rng.js';
import { envAt, blendEnv } from './lighting.js';
import { createWorld, createGame, litCount, setWaystoneLit, nearestLand, walkable, lanternRadius } from './world.js';
import { updatePlayer, updatePlayerAmbient, markVisited, computePrompt } from './player.js';
import { updateGloam, flareGloam, spawnGloam } from './gloam.js';
import { updateParticles } from './particles.js';
import { renderWorld, updateDust } from './render.js';
import { drawHud, drawTitle, drawPause, drawVictory, advanceDialogue, menuLayout } from './hud.js';
import { drawMap } from './map.js';
import { createAudio } from './audio.js';
import { hasSave, saveGame, loadGame, readSave, applySave, clearSave, readPrefs, writePrefs } from './save.js';
import { shotNameFromUrl, applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d', { alpha: false });
const statusEl = document.getElementById('status');

const SEED = 20261225;
const world = createWorld(SEED);
const audio = createAudio();
const keys = new Set();
const edge = new Set();
let g = null;
let shot = null;
let last = 0;
let acc = 0;
let frames = 0;
let mutedPref = false;

const DAWN = (() => { const e = envAt(6.25); return { ...e, clock: 6.25, label: 'Dawn', timeText: '06:12', dark: 0.04, isNight: false }; })();

// ------------------------------------------------------------------ game state helpers
function attachHooks(game) {
  game.onStep = () => { if (game.player.onBoat) audio.splash(); else audio.step(); };
  game.onFlare = () => { audio.flare(); flareGloam(game); };
  game.onPickup = (kind) => { if (kind === 'moth') audio.moth(); else if (kind === 'oil' || kind === 'post') audio.post(); };
  game.onTalk = () => audio.talk();
  game.onHurt = () => audio.hurt();
  game.onCollapse = () => audio.collapse();
}

function freshState(clockOverride) {
  const fresh = createGame(world, clockOverride !== undefined ? { clock: clockOverride } : {});
  const hooks = { onStep: g && g.onStep, onFlare: g && g.onFlare, onPickup: g && g.onPickup, onTalk: g && g.onTalk, onHurt: g && g.onHurt, onCollapse: g && g.onCollapse };
  if (!g) g = fresh; else for (const k of Object.keys(fresh)) g[k] = fresh[k];
  if (hooks.onStep) Object.assign(g, hooks);
  g.muted = mutedPref;
  g.hasSave = hasSave();
  g.mapOpen = false; g.mapT = 0;
  g.lastRegion = null; g.victoryScreenT = 0;
  if (!g.onStep) attachHooks(g);
  audio.setMuted(g.muted);
  return g;
}

function setupAttract() {
  // the title screen shows the Old Road just north of the Lamplighter's Yard, the ford newly woken
  freshState();
  g.screen = 'title';
  g.clock = 17.86;
  g.introT = 1;
  setWaystoneLit(world, 0, true);
  world.waystones[0].pulse = 0;
  const p = g.player;
  let ax = 1214, ay = 2597;
  if (!walkable(world, ax, ay)) { const l = nearestLand(world, ax, ay, 80); if (l) { ax = l.x; ay = l.y; } }
  p.x = ax; p.y = ay; p.facing = 'up'; p.oil = 86; p.warmth = 96; p.lanternLevel = 2;
  const ts = world.terr.trailSamples.oldRoad;
  for (let i = 0; i < Math.min(ts.length, 34); i += 2) {
    markVisited(g, ts[i].x, ts[i].y);
    if (i % 4 === 0) g.trail.push([Math.round(ts[i].x), Math.round(ts[i].y)]);
  }
  g.trail.push([Math.round(ax), Math.round(ay)]);
  g.cam.x = 1082; g.cam.y = 2672;
  g.stats.moths = 2; g.stats.steps = 120;
  const rng = makeRng(31337);
  g.fireflies = [];
  for (let i = 0; i < 12; i++) {
    const a = rng() * TAU, d = 100 + rng() * 320;
    g.fireflies.push({ x: ax + Math.cos(a) * d, y: ay + Math.sin(a) * d * 0.7, ph: rng() * TAU, vx: 0, vy: 0, life: 20 });
  }
}

function startNewGame() {
  freshState();
  g.screen = 'play';
  g.introT = 0;
  g.hintT = 7;
  g.menuIndex = 0;
  audio.resume();
  audio.ui();
  syncStatus();
}

function pauseGame() {
  if (g.screen !== 'play') return;
  g.dialogue = null;
  g.screen = 'pause';
  g.menuIndex = 0;
  if (!g.shotMode) { saveGame(g); g.hasSave = true; }
  audio.ui();
}

function resumeGame() {
  g.screen = 'play';
  g.menuIndex = 0;
  audio.ui();
}

function toggleSound() {
  mutedPref = !mutedPref;
  g.muted = mutedPref;
  audio.setMuted(mutedPref);
  writePrefs({ muted: mutedPref });
  if (!mutedPref) audio.resume();
  audio.ui();
}

function activate(id) {
  if (id === 'sound') { toggleSound(); return; }
  if (id === 'begin') { startNewGame(); return; }
  if (id === 'continue') {
    if (loadGame(g)) {
      g.screen = 'play'; g.introT = 1; g.hintT = 0; g.menuIndex = 0; g.mapOpen = false; g.mapT = 0;
      g.muted = mutedPref; audio.setMuted(mutedPref); audio.resume(); audio.ui(); syncStatus();
    }
    return;
  }
  if (id === 'resume') { resumeGame(); return; }
  if (id === 'map') { g.screen = 'play'; g.mapOpen = true; g.mapT = 0.05; audio.ui(); return; }
  if (id === 'restart') { startNewGame(); return; }
  if (id === 'again') { startNewGame(); return; }
  if (id === 'wander') {
    g.screen = 'play'; g.menuIndex = 0; g.dawnAnim = 0; g.victory = true;
    g.clock = 6.4; g.hintT = 5; audio.ui();
    return;
  }
}

function triggerVictory() {
  g.victory = true;
  g.victoryT = 0;
  g.dawnAnim = 0;
  g.dialogue = null;
  clearSave();
  g.hasSave = false;
  audio.dawn();
  syncStatus();
}

function toggleMap() {
  if (g.screen !== 'play' || g.dialogue) return;
  g.mapOpen = !g.mapOpen;
  audio.ui();
}

// ------------------------------------------------------------------ status line for assistive tech
let lastStatus = '';
function syncStatus() {
  let text = '';
  if (g.screen === 'title') text = 'Wickwake: The Lamplighter\u2019s Road. Press Enter to begin the walk.';
  else if (g.screen === 'pause') text = 'Paused.';
  else if (g.screen === 'victory') text = 'Dawn over Hollowmere. All seven waystones are woken.';
  else {
    const n = litCount(world);
    text = `Waystones woken: ${n} of 7. Glow-moths: ${g.stats.moths} of ${world.moths.length}.`;
  }
  if (text !== lastStatus && statusEl) { lastStatus = text; statusEl.textContent = text; }
}

// ------------------------------------------------------------------ input
function onKeyDown(e) {
  const c = e.code;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab', 'Enter'].includes(c)) e.preventDefault();
  if (e.repeat) { keys.add(c); return; }
  keys.add(c);
  edge.add(c);
  audio.resume();
  if (!g) return;
  const confirm = c === 'Enter' || c === 'NumpadEnter' || c === 'Space' || c === 'KeyE';
  const up = c === 'ArrowUp' || c === 'KeyW';
  const down = c === 'ArrowDown' || c === 'KeyS';
  if (g.screen === 'title' || g.screen === 'pause' || g.screen === 'victory') {
    const menu = menuLayout(g);
    const n = menu.items.length;
    if (n > 0) {
      if (up) { g.menuIndex = (g.menuIndex - 1 + n) % n; audio.ui(); }
      if (down) { g.menuIndex = (g.menuIndex + 1) % n; audio.ui(); }
      if (confirm) { const it = menu.items[clamp(g.menuIndex, 0, n - 1)]; if (it) activate(it.id); }
    }
    return;
  }
  if (g.screen === 'play') {
    if (c === 'Escape') {
      if (g.mapOpen) { g.mapOpen = false; audio.ui(); }
      else if (g.dialogue) { g.dialogue = null; audio.ui(); }
      else pauseGame();
      return;
    }
    if (c === 'KeyM' || c === 'Tab') { toggleMap(); return; }
  }
}

function onKeyUp(e) { keys.delete(e.code); }

function onCanvasClick(e) {
  audio.resume();
  const r = canvas.getBoundingClientRect();
  const x = ((e.clientX - r.left) / r.width) * VIEW_W;
  const y = ((e.clientY - r.top) / r.height) * VIEW_H;
  if (g.screen === 'title' || g.screen === 'pause' || g.screen === 'victory') {
    const menu = menuLayout(g);
    for (let i = 0; i < menu.items.length; i++) {
      const it = menu.items[i];
      if (x >= it.x && x <= it.x + it.w && y >= it.y && y <= it.y + it.h) { g.menuIndex = i; activate(it.id); return; }
    }
    return;
  }
  if (g.screen === 'play' && g.mapOpen) { g.mapOpen = false; audio.ui(); }
}

window.addEventListener('keydown', onKeyDown);
window.addEventListener('keyup', onKeyUp);
window.addEventListener('blur', () => { keys.clear(); if (g && g.screen === 'play' && !g.shotMode) pauseGame(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { keys.clear(); if (g && g.screen === 'play' && !g.shotMode) pauseGame(); }
});
canvas.addEventListener('pointerdown', onCanvasClick);
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

// ------------------------------------------------------------------ update
function readMoveInput() {
  let mx = 0, my = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) my -= 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) my += 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
  return { mx, my, hasten: keys.has('ShiftLeft') || keys.has('ShiftRight') };
}

function updateCamera(dt) {
  if (g.shotMode && g.shotCam) {
    g.cam.x = g.shotCam.x; g.cam.y = g.shotCam.y;
  } else if (g.screen === 'title') {
    g.cam.x = 1082 + Math.sin(g.time * 0.12) * 22;
    g.cam.y = 2672 + Math.cos(g.time * 0.09) * 7;
  } else {
    const p = g.player;
    const leadX = p.onBoat ? p.vx * 0.42 : p.vx * 0.22;
    const leadY = p.onBoat ? p.vy * 0.26 : p.vy * 0.14;
    const tx = p.x + leadX, ty = p.y - 36 + leadY;
    g.cam.x += (tx - g.cam.x) * Math.min(1, dt * 4.4);
    g.cam.y += (ty - g.cam.y) * Math.min(1, dt * 4.4);
  }
  g.cam.x = clamp(g.cam.x, VIEW_W / 2, 5200 - VIEW_W / 2);
  g.cam.y = clamp(g.cam.y, VIEW_H / 2, 3800 - VIEW_H / 2);
}

function update(dt) {
  g.time += dt;
  if (g.screen === 'title') {
    const env = envAt(g.clock);
    updateParticles(g, dt, env);
    updateDust(g, dt, env);
    updateCamera(dt);
    return;
  }
  if (g.screen === 'pause') return;
  if (g.screen === 'victory') {
    g.victoryScreenT += dt;
    const env = DAWN;
    updateParticles(g, dt, env);
    updateDust(g, dt, env);
    updateCamera(dt);
    return;
  }

  // ---- play
  if (!g.shotMode && g.stats) g.stats.playTime += dt;
  const env = envAt(g.clock);
  if (g.mapOpen) {
    // the world holds its breath while the map is open
    g.mapT = clamp((g.mapT || 0) + dt * 5.6, 0, 1);
    updateCamera(dt);
    return;
  }
  g.mapT = clamp((g.mapT || 0) - dt * 6.5, 0, 1);

  if (!g.shotMode) {
    g.clock += TIME.hoursPerSecond * dt;
    if (g.clock >= 24) { g.clock -= 24; g.day += 1; }
  }
  g.introT = Math.min(1, g.introT + dt / 1.0);
  g.areaT = Math.max(0, g.areaT - dt);
  g.hintT = Math.max(0, g.hintT - dt);
  g.saveFlash = Math.max(0, g.saveFlash - dt);
  for (const w of world.waystones) w.pulse = Math.max(0, w.pulse - dt * 0.7);

  const p = g.player;
  // region banner
  const regObj = world.terr.regionAt(p.x, p.y);
  const reg = regObj ? regObj.name : null;
  if (reg && g.lastRegion === null) g.lastRegion = reg;
  else if (reg && reg !== g.lastRegion) {
    g.lastRegion = reg;
    g.areaName = reg;
    g.areaT = 3.4;
  }

  // input → simulation
  let inp = readMoveInput();
  if (g.victory && g.dawnAnim < 1) inp = { mx: 0, my: 0, hasten: false };
  const wantInteract = edge.has('KeyE') || edge.has('Enter') || edge.has('NumpadEnter');
  const wantFlare = edge.has('Space') && !g.dialogue;
  const hadDialogue = !!g.dialogue;
  if (g.dialogue) inp = { mx: 0, my: 0, hasten: false };
  const press = { interact: wantInteract && !hadDialogue && !(g.victory && g.dawnAnim < 1), flare: wantFlare };
  updatePlayer(g, dt, inp, env, press);
  if (hadDialogue && g.dialogue) {
    g.dialogue.t = (g.dialogue.t || 0) + dt;
    if (wantInteract) advanceDialogue(g);
  }
  updateGloam(g, dt, env);
  updatePlayerAmbient(g, dt);
  updateParticles(g, dt, env);
  updateDust(g, dt, env);

  // toasts
  for (let i = g.toasts.length - 1; i >= 0; i--) {
    g.toasts[i].life -= dt;
    if (g.toasts[i].life <= 0) g.toasts.splice(i, 1);
  }
  if (g.toasts.length > 6) g.toasts.splice(0, g.toasts.length - 6);

  // victory sweep
  if (g.victory) {
    g.victoryT += dt;
    g.dawnAnim = Math.min(1, g.dawnAnim + dt / 3.4);
    if (g.victoryT > 3.6 && g.screen === 'play') {
      g.screen = 'victory';
      g.victoryScreenT = 0;
      g.menuIndex = 0;
      g.mapOpen = false;
      syncStatus();
    }
  } else if (litCount(world) >= 7) {
    triggerVictory();
  }

  // autosave every 14 seconds of walking
  if (!g.shotMode) {
    g.autoSaveT += dt;
    if (g.autoSaveT > 14) {
      g.autoSaveT = 0;
      if (saveGame(g)) { g.hasSave = true; audio.save(); }
    }
  }
  audio.setAmbient(env.dark);
  updateCamera(dt);
  if (frames % 30 === 0) syncStatus();
  void STEP; void computePrompt; void lanternRadius; void readSave; void applySave; void spawnGloam;
}

// ------------------------------------------------------------------ render
function currentEnv() {
  if (g.screen === 'victory') {
    const t = clamp(g.dawnAnim, 0, 1);
    if (t >= 1) return DAWN;
    return blendEnv(envAt(g.clock), DAWN, easeInOut(t));
  }
  if (g.victory && g.dawnAnim > 0 && g.screen === 'play') {
    return blendEnv(envAt(g.clock), DAWN, easeInOut(clamp(g.dawnAnim, 0, 1)));
  }
  return envAt(g.clock);
}

function render() {
  const env = currentEnv();
  renderWorld(ctx, g, env);
  if (g.screen === 'title') {
    drawTitle(ctx, g, env);
  } else if (g.screen === 'play') {
    if (g.mapT < 0.35) drawHud(ctx, g, env);
    if (g.mapT > 0.01) drawMap(ctx, g, env, g.mapT);
  } else if (g.screen === 'pause') {
    drawPause(ctx, g, env);
  } else if (g.screen === 'victory') {
    drawVictory(ctx, g, env, g.victoryScreenT);
  }
  if (g.screen === 'play' && g.introT < 1 && !g.victory) {
    ctx.fillStyle = `rgba(5, 6, 10, ${Math.pow(1 - g.introT, 2).toFixed(3)})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

// ------------------------------------------------------------------ main loop
function frame(ts) {
  if (!last) last = ts;
  let dt = (ts - last) / 1000;
  last = ts;
  if (!(dt > 0)) dt = STEP;
  if (dt > 0.25) dt = 0.25;
  acc += dt;
  let steps = 0;
  while (acc >= STEP && steps < 6) {
    update(STEP);
    acc -= STEP;
    steps += 1;
    edge.clear();
  }
  if (steps === 6) acc = 0;
  render();
  frames += 1;
  if (shot && frames >= 3 && !window.__shotReady) {
    window.__shotReady = true;
    window.__shotName = shot;
  }
  requestAnimationFrame(frame);
}

// ------------------------------------------------------------------ boot
function boot() {
  const prefs = readPrefs();
  mutedPref = !!prefs.muted;
  g = createGame(world);
  attachHooks(g);
  shot = shotNameFromUrl();
  if (shot) {
    mutedPref = true;
    applyShot(g, shot);
    g.muted = true;
    audio.setMuted(true);
    g.hasSave = false;
  } else {
    setupAttract();
  }
  canvas.focus({ preventScroll: true });
  // debug / test surface (small, read-mostly)
  window.__wickwake = {
    get game() { return g; },
    world,
    env: () => envAt(g.clock),
    startNew: startNewGame,
    pause: pauseGame,
    resume: resumeGame,
    toggleMap,
    save: () => { const ok = saveGame(g); g.hasSave = ok; return ok; },
    load: () => loadGame(g),
    clearSave,
    litCount: () => litCount(world),
    regionAt: (x, y) => world.terr.regionAt(x, y),
    walkable: (x, y) => walkable(world, x, y),
    teleport(x, y) { g.player.x = x; g.player.y = y; g.cam.x = x; g.cam.y = y - 30; },
    pressInteract() { edge.add('KeyE'); },
    ray: (x, y, dx, dy, dist) => world.terr.isWater(x + dx * dist, y + dy * dist),
  };
  requestAnimationFrame(frame);
}

boot();