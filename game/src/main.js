// Boot, input, the state machine and the frame loop. Everything else is a module with one job;
// this file only decides what runs when.

import { VIEW_W, VIEW_H, DAY_LENGTH_SEC, PLAYER } from './config.js';
import { createWorld } from './world.js';
import { createRenderer, drawFrame, clampCamera } from './render.js';
import { createPlayer, updatePlayer, mountSled, dismountSled, recallSled, sledLevel } from './player.js';
import { createNpcs, findInteractable, openDialog, advanceDialog, promptFor } from './npcs.js';
import { createLetters, resolveOutcome, handleCaught } from './quests.js';
import { createWeather, updateWeather } from './lighting.js';
import { createParticles, updateParticles, spawnDust, spawnSparkle } from './particles.js';
import { updateWolves, hourOf, isNightHour } from './creatures.js';
import { drawHud, drawTitle, drawPause, drawEnd, drawDialog, pushToast, updateToasts } from './hud.js';
import { drawChart } from './map.js';
import { saveGame, loadGame, applySave, hasSave, clearSave } from './save.js';
import { playStep, playBump, playChime, playPickup, playBlip, playCaught, unlockAudio, setAmbience } from './audio.js';
import { applyShot } from './shots.js';

const SEED = 20261225;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const world = createWorld(SEED);
const renderer = createRenderer(world);
const statusLine = document.getElementById('status');

function createState() {
  const state = {
    screen: 'title',
    time: 0,
    hour: 6.5,
    weather: createWeather(),
    player: createPlayer(858, 2524),
    sled: { x: 884, y: 2548, heading: -0.4, parked: true },
    sledCooldown: 0,
    feathersTaken: 0,
    letters: createLetters(),
    wolves: [],
    wolfClock: 4,
    npcs: createNpcs(),
    particles: createParticles(),
    toasts: [],
    prompt: null,
    dialog: null,
    camera: { x: 0, y: 0 },
    shake: 0,
    frozen: false,
    freeRoam: false,
    saveClock: 0,
    chartClock: 0,
    stats: { distance: 0, delivered: 0, caught: 0, charted: 0 },
  };
  state.fx = {
    step(x, y, surface, onSled) {
      playStep(surface, onSled);
      const tone = surface === 'sand' ? 'sand' : surface === 'snow' ? 'snow' : surface === 'ford' ? 'spray' : 'dust';
      spawnDust(state.particles, x, y, tone);
    },
    bump() {
      playBump();
      state.shake = Math.max(state.shake, 5);
    },
    toast(text) {
      pushToast(state, text);
    },
    chime() {
      playChime();
    },
    caught() {
      playCaught();
      state.shake = 14;
      handleCaught(state, world);
    },
  };
  return state;
}

let state = createState();
const keys = new Set();

function startNew() {
  clearSave();
  world.reset();
  state = createState();
  state.screen = 'play';
  world.reveal(state.player.x, state.player.y, 300);
  pushToast(state, 'Five letters in the bag — the storm lands at nightfall');
  exposeDebug();
}

function continueSaved() {
  const data = loadGame();
  if (!data) return startNew();
  world.reset();
  state = createState();
  applySave(state, world, data);
  state.screen = 'play';
  exposeDebug();
}

function exposeDebug() {
  window.__game = { state, world, renderer, startNew, continueSaved };
}

function moveInput() {
  let x = 0;
  let y = 0;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
  if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
  return { moveX: x, moveY: y, sprint: keys.has('ShiftLeft') || keys.has('ShiftRight') };
}

function handlePress(code) {
  unlockAudio();
  if (code === 'KeyH') {
    statusLine.textContent = 'Windward Post';
    return;
  }
  if (state.screen === 'title') {
    if (code === 'Enter' || code === 'Space') {
      playBlip();
      if (hasSave()) continueSaved();
      else startNew();
    } else if (code === 'KeyN') {
      playBlip();
      startNew();
    }
    return;
  }
  if (state.screen === 'play') {
    if (code === 'KeyE' || code === 'Enter' || code === 'Space') {
      const target = findInteractable(state, world);
      if (target && target.kind === 'sled') {
        mountSled(state);
      } else if (target) {
        openDialog(state, target);
        state.screen = 'dialog';
        playBlip();
      } else if (state.player.onSled) {
        dismountSled(state, world);
      }
    } else if (code === 'KeyQ') {
      recallSled(state, world);
    } else if (code === 'KeyM' || code === 'Tab') {
      state.screen = 'map';
      playBlip();
    } else if (code === 'Escape' || code === 'KeyP') {
      state.screen = 'pause';
    }
    return;
  }
  if (state.screen === 'dialog') {
    if (code === 'KeyE' || code === 'Enter' || code === 'Space' || code === 'Escape') {
      playBlip();
      if (!advanceDialog(state)) state.screen = 'play';
    }
    return;
  }
  if (state.screen === 'map') {
    if (code === 'KeyM' || code === 'Tab' || code === 'Escape' || code === 'KeyE') {
      state.screen = 'play';
      playBlip();
    }
    return;
  }
  if (state.screen === 'pause') {
    if (code === 'Escape' || code === 'KeyP' || code === 'Enter') state.screen = 'play';
    else if (code === 'KeyR') startNew();
    return;
  }
  if (state.screen === 'victory' || state.screen === 'defeat') {
    if (code === 'KeyR') startNew();
    else if (code === 'KeyC' && state.screen === 'victory') {
      state.freeRoam = true;
      state.screen = 'play';
    }
  }
}

window.addEventListener('keydown', (event) => {
  if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
  if (!event.repeat) handlePress(event.code);
  keys.add(event.code);
});
window.addEventListener('keyup', (event) => keys.delete(event.code));
window.addEventListener('blur', () => keys.clear());

function collectFeathers() {
  const p = state.player;
  for (const f of world.feathers) {
    if (f.taken || Math.hypot(f.x - p.x, f.y - p.y) > 30) continue;
    f.taken = true;
    state.feathersTaken += 1;
    spawnSparkle(state.particles, f.x, f.y - 10);
    playPickup();
    if (state.feathersTaken % PLAYER.featherStep === 0) {
      const level = sledLevel(state);
      p.staminaMax = PLAYER.staminaMax + (level - 1) * 8;
      pushToast(state, `A fourth feather — the sail widens to level ${level}`);
    } else {
      pushToast(state, `Feather ${state.feathersTaken} — ${PLAYER.featherStep - (state.feathersTaken % PLAYER.featherStep)} to the next sail`);
    }
  }
}

function updateCamera(dt) {
  const p = state.player;
  const lookX = p.vx * 0.42;
  const lookY = p.vy * 0.42;
  const targetX = p.x - VIEW_W / 2 + lookX;
  const targetY = p.y - VIEW_H / 2 + lookY;
  const k = Math.min(1, dt * 4.2);
  state.camera.x += (targetX - state.camera.x) * k;
  state.camera.y += (targetY - state.camera.y) * k;
  clampCamera(state.camera);
}

function update(dt) {
  if (state.screen === 'play') {
    if (!state.freeRoam) state.time = Math.min(DAY_LENGTH_SEC, state.time + dt);
    state.hour = hourOf(state);
    updateWeather(state, dt);
    updatePlayer(state, world, moveInput(), dt);
    updateWolves(state, world, dt);
    collectFeathers();
    state.sledCooldown = Math.max(0, state.sledCooldown - dt);
    state.prompt = promptFor(state, findInteractable(state, world), world);
    state.saveClock += dt;
    if (state.saveClock > 12) {
      state.saveClock = 0;
      saveGame(state, world);
    }
    state.chartClock += dt;
    if (state.chartClock > 1) {
      state.chartClock = 0;
      state.stats.charted = world.revealedShare();
    }
    const outcome = state.freeRoam ? null : resolveOutcome(state);
    if (outcome) {
      state.stats.charted = world.revealedShare();
      state.screen = outcome;
      saveGame(state, world);
    }
  }
  updateToasts(state, dt);
  updateParticles(state.particles, dt);
  state.shake = Math.max(0, state.shake - dt * 28);
  updateCamera(dt);
  setAmbience(state.weather.kind, isNightHour(state.hour));
}

let clock = 0;
let last = performance.now();

function render() {
  const shakeX = state.shake ? Math.sin(clock * 60) * state.shake : 0;
  const shakeY = state.shake ? Math.cos(clock * 47) * state.shake : 0;
  ctx.save();
  ctx.translate(shakeX, shakeY);
  drawFrame(ctx, state, world, renderer, clock);
  ctx.restore();
  if (state.screen === 'map') {
    drawChart(ctx, state, world, clock);
    return;
  }
  if (state.screen === 'title') {
    drawTitle(ctx, state, clock, hasSave());
    return;
  }
  drawHud(ctx, state, world, clock);
  if (state.screen === 'dialog') drawDialog(ctx, state);
  else if (state.screen === 'pause') drawPause(ctx);
  else if (state.screen === 'victory' || state.screen === 'defeat') drawEnd(ctx, state, state.screen, clock);
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  clock += dt;
  if (!state.frozen) update(dt);
  render();
  requestAnimationFrame(frame);
}

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  state = createState();
  state.screen = 'play';
  applyShot(state, world, shot);
  renderer.warm(state.camera);
  exposeDebug();
  statusLine.textContent = `Showcase scene: ${shot}`;
  render();
  window.__ready = true;
} else {
  state.camera.x = state.player.x - VIEW_W / 2;
  state.camera.y = state.player.y - VIEW_H / 2;
  clampCamera(state.camera);
  world.reveal(state.player.x, state.player.y, 300);
  renderer.warm(state.camera);
  exposeDebug();
  window.__ready = true;
  requestAnimationFrame(frame);
}
