// Deterministic showcase scenes for the screenshots: each one places the postie, the sled,
// the letters and the light exactly where a good picture wants them. The game still draws
// these frames itself; nothing here paints over the canvas.

import { DAY_LENGTH_SEC, DAY_START_HOUR } from './config.js';
import { ROADS, siteById } from './worlddata.js';
import { createPlayer } from './player.js';
import { spawnDust, spawnSparkle } from './particles.js';

function setHour(state, hour) {
  state.time = ((((hour - DAY_START_HOUR) % 24) + 24) % 24) / 24 * DAY_LENGTH_SEC;
  state.hour = hour;
}

function walkRoads(world, ids, radius = 260) {
  for (const road of ROADS) {
    if (!ids.includes(road.id)) continue;
    for (let i = 0; i < road.points.length - 1; i++) {
      const [ax, ay] = road.points[i];
      const [bx, by] = road.points[i + 1];
      for (let s = 0; s <= 10; s++) {
        world.reveal(ax + ((bx - ax) * s) / 10, ay + ((by - ay) * s) / 10, radius);
        world.markTrail(ax + ((bx - ax) * s) / 10, ay + ((by - ay) * s) / 10);
      }
    }
  }
}

function deliver(state, ids) {
  for (const letter of state.letters) letter.delivered = ids.includes(letter.site);
  state.stats.delivered = ids.length;
}

export function applyShot(state, world, name) {
  const p = state.player;
  state.frozen = true;
  state.screen = 'play';
  state.weather.kind = 'clear';

  if (name === 'cover') {
    setHour(state, 8.4);
    Object.assign(state.player, createPlayer(2040, 2028), { facing: -0.2 });
    state.sled.x = 1996;
    state.sled.y = 2068;
    state.sled.heading = -0.3;
    state.feathersTaken = 5;
    state.stats.distance = 6400;
    deliver(state, ['saltwick']);
    walkRoads(world, ['landing-market', 'landing-saltwick']);
    world.reveal(p.x, p.y, 320);
    spawnSparkle(state.particles, 2110, 1990);
  } else if (name === 'sled') {
    setHour(state, 17.7);
    Object.assign(state.player, createPlayer(3226, 2146), { facing: 1.15, onSled: true, vx: 240, vy: 120 });
    state.sled.x = 3226;
    state.sled.y = 2146;
    state.sled.heading = 1.15;
    state.weather.kind = 'wind';
    state.weather.wind = { angle: 1.0, strength: 0.95 };
    state.feathersTaken = 9;
    state.stats.distance = 21400;
    deliver(state, ['saltwick', 'thornwick', 'chime']);
    walkRoads(world, ['landing-market', 'market-ring', 'market-chime']);
    for (let i = 0; i < 9; i++) spawnDust(state.particles, 3226 - i * 16, 2146 - i * 9);
    state.prompt = 'E  Park the sled';
  } else if (name === 'night') {
    setHour(state, 22.6);
    Object.assign(state.player, createPlayer(3196, 2036), { facing: 2.8 });
    state.sled.x = 3236;
    state.sled.y = 2066;
    state.sled.heading = 2.6;
    state.feathersTaken = 13;
    state.stats.distance = 31800;
    deliver(state, ['saltwick', 'thornwick', 'chime', 'ring']);
    walkRoads(world, ['landing-market', 'market-ring', 'market-chime', 'chime-ridge']);
    state.wolves = [
      { x: 3392, y: 2094, vx: -120, vy: -40, mode: 'hunt', wander: 0, howl: 0 },
      { x: 3344, y: 1936, vx: -110, vy: 60, mode: 'hunt', wander: 0, howl: 0 },
      { x: 3452, y: 2012, vx: -130, vy: 10, mode: 'hunt', wander: 0, howl: 0 },
    ];
    for (let i = 0; i < 6; i++) spawnDust(state.particles, 3150, 2000, 'dust');
  } else if (name === 'chart') {
    setHour(state, 15.2);
    const ridge = siteById('ridgecamp');
    Object.assign(state.player, createPlayer(ridge.x + 30, ridge.y + 46), { facing: -0.6 });
    state.sled.x = ridge.x - 40;
    state.sled.y = ridge.y + 30;
    state.feathersTaken = 12;
    state.stats.distance = 36200;
    state.stats.charted = world.revealedShare();
    deliver(state, ['saltwick', 'thornwick', 'chime', 'ring']);
    walkRoads(world, ['landing-market', 'landing-saltwick', 'market-chime', 'chime-ridge', 'market-ring', 'market-observatory'], 230);
    state.screen = 'map';
  }
  state.stats.charted = world.revealedShare();
  state.camera.x = p.x - 640;
  state.camera.y = p.y - 380;
}
