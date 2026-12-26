// Every tunable number and every colour of the Windward Post palette lives here.
// The palette is deliberately narrow: heather violet, moss green, sea teal and chalk,
// with one warm accent (ember) reserved for letters, fires and the things you must reach.

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const WORLD_W = 4800;
export const WORLD_H = 3600;
export const SEA_LEVEL = 0.34;
export const CHUNK = 512;

export const DAY_LENGTH_SEC = 840; // one full day in real seconds: 14 minutes before the storm
export const DAY_START_HOUR = 6.5;

export const BIOME = {
  SEA: 0,
  BEACH: 1,
  MEADOW: 2,
  MOOR: 3,
  FOREST: 4,
  ROCK: 5,
  SNOW: 6,
};

export const PALETTE = {
  ink: '#141a22',
  seaDeep: '#0f3140',
  seaMid: '#1b5564',
  seaShallow: '#3d8c8e',
  foam: '#d7ebe2',
  sand: '#d9c7a0',
  sandWet: '#b9a37d',
  meadow: '#7f9a58',
  meadowLight: '#9bb069',
  meadowDark: '#5f7b46',
  moor: '#86708f',
  moorLight: '#a48bab',
  moorDark: '#655a73',
  forest: '#3f5a45',
  forestDark: '#2c4234',
  rock: '#7d8087',
  rockDark: '#5b5f68',
  snow: '#eef3f5',
  snowShade: '#c8d6de',
  road: '#c8ab7c',
  roadEdge: '#a4875f',
  ember: '#f08a3c',
  emberDeep: '#c45a22',
  gold: '#f6c65a',
  parchment: '#ecdfc3',
  parchmentDark: '#d3c19a',
  parchmentInk: '#4b3d30',
  bone: '#f3ede0',
  shadow: 'rgba(12,18,26,0.38)',
};

export const FONT = {
  display: '600 44px Georgia, "Times New Roman", serif',
  title: '600 30px Georgia, "Times New Roman", serif',
  body: '15px Georgia, "Times New Roman", serif',
  small: '13px Georgia, "Times New Roman", serif',
  label: '600 12px Georgia, "Times New Roman", serif',
  mono: '12px "Consolas", "Menlo", monospace',
};

export const PLAYER = {
  radius: 11,
  walkSpeed: 128,
  sprintSpeed: 205,
  sledSpeed: 250,
  sledRoadBonus: 1.28,
  sledUphillPenalty: 0.62,
  accel: 900,
  sledAccel: 620,
  staminaMax: 100,
  sprintDrain: 20,
  staminaRegen: 15,
  interactRange: 58,
  featherStep: 4,
  sledLevelMax: 6,
};

export const SLED = {
  radius: 15,
  mountRange: 46,
  forestBlock: true,
};

export const STORM = {
  warningAt: 0.8, // fraction of the day when the sky starts to turn
  landAt: 1.0,
};

export const WOLF = {
  speed: 152,
  sledEscapeSpeed: 250,
  senseRange: 430,
  catchRange: 22,
  packMax: 4,
  nightStartHour: 20.5,
  nightEndHour: 5.0,
};

export const SAVE_KEY = 'windward-post.save.v1';
export const SETTINGS_KEY = 'windward-post.settings.v1';
