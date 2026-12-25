// Tuning constants, palettes and time-of-day keyframes for Wickwake.
// Every module imports from here so balance and look are tuned in one place.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 5200;
export const WORLD_H = 3800;
export const STEP = 1 / 60;

export const FONT = {
  serif: '"Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif',
  ui: '"Segoe UI", "Trebuchet MS", system-ui, sans-serif',
};

export const PLAYER = {
  walk: 134,
  hasten: 206,
  accel: 980,
  friction: 860,
  radius: 11,
  lanternR: 214,        // base lantern reach in world px
  lanternRPerLevel: 22,
  oilMax: 100,
  oilMaxPerLevel: 16,
  oilDrain: 0.5,        // oil per second while walking at dusk/night
  oilHastenDrain: 0.42,
  warmthMax: 100,
  warmthRegen: 3.4,     // per second inside lantern light
  warmthDarkDrain: 5.5, // per second in full dark when gloam is near
  flareCost: 13,
  flareRadius: 236,
  flarePush: 420,
  flareCooldown: 1.1,
  hurtCooldown: 0.9,
  bloomOil: 24,
  postOil: 3,
};

export const BOAT = {
  speed: 218,
  accel: 330,
  drag: 1.35,
  radius: 15,
  boardR: 52,
  lanternR: 236,
  oilDrain: 0.18,
};

export const GLOAM = {
  maxActive: 13,
  spawnEvery: 4.2,
  chaseR: 430,
  loseR: 720,
  speed: 88,
  speedNight: 118,
  contactR: 24,
  warmthHit: 16,
  oilHit: 4.5,
  stunTime: 5.5,
  scatterOil: 5,
};

export const TIME = {
  startClock: 17.5,          // 17:30, golden hour turning to dusk
  hoursPerSecond: 24 / 600,  // a full day and night takes ten real minutes
  dawnHour: 5.6,
  nightStart: 19.6,
  nightEnd: 5.2,
};

export const SAVE_KEY = 'wickwake.save.v2';
export const PREF_KEY = 'wickwake.pref.v1';

// Time-of-day keyframes: darkness 0..1, ambient wash colour, and the direction of cast shadows.
export const ENV_KEYS = [
  { h: 0.0, dark: 0.9, tint: [12, 16, 46, 0.34], glow: [150, 170, 255], shadow: [0.10, 0.10, 0.13] },
  { h: 4.4, dark: 0.9, tint: [12, 16, 46, 0.34], glow: [150, 170, 255], shadow: [0.10, 0.10, 0.13] },
  { h: 5.3, dark: 0.62, tint: [58, 54, 100, 0.22], glow: [255, 190, 160], shadow: [-0.16, 0.12, 0.18] },
  { h: 6.2, dark: 0.1, tint: [255, 168, 128, 0.13], glow: [255, 210, 150], shadow: [-0.38, 0.16, 0.27] },
  { h: 7.6, dark: 0.0, tint: [255, 236, 205, 0.05], glow: [255, 235, 190], shadow: [-0.22, 0.2, 0.24] },
  { h: 12.0, dark: 0.0, tint: [255, 250, 235, 0.02], glow: [255, 245, 220], shadow: [0.05, 0.22, 0.22] },
  { h: 16.2, dark: 0.0, tint: [255, 224, 176, 0.07], glow: [255, 220, 150], shadow: [0.28, 0.2, 0.27] },
  { h: 17.4, dark: 0.08, tint: [255, 172, 104, 0.12], glow: [255, 206, 140], shadow: [0.42, 0.2, 0.31] },
  { h: 18.5, dark: 0.42, tint: [255, 124, 72, 0.15], glow: [255, 180, 110], shadow: [0.4, 0.16, 0.26] },
  { h: 19.8, dark: 0.8, tint: [64, 52, 112, 0.24], glow: [220, 170, 160], shadow: [0.12, 0.1, 0.15] },
  { h: 21.0, dark: 0.9, tint: [12, 16, 46, 0.34], glow: [150, 170, 255], shadow: [0.10, 0.10, 0.13] },
  { h: 24.0, dark: 0.9, tint: [12, 16, 46, 0.34], glow: [150, 170, 255], shadow: [0.10, 0.10, 0.13] },
];

export const COLORS = {
  ink: '#1d1a17',
  parchment: '#ead9b6',
  parchmentDark: '#d3bd92',
  cream: '#f7ecd2',
  gold: '#f2c169',
  goldDeep: '#c88a34',
  ember: '#ff9c4a',
  rose: '#e2775e',
  teal: '#2f6268',
  tealDeep: '#173b44',
  night: '#0b1030',
  gloam: '#221a44',
  moth: '#bfe9ff',
  oil: '#f3b24c',
  warmth: '#e87a5c',
};