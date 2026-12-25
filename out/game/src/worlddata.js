// The hand-authored world of Hollowmere: its waystones, landmarks, roads, river, npcs,
// glow-moths and lantern-lilies. Terrain shapes are derived from these in terrain.js.

export const WORLD_W = 5200;
export const WORLD_H = 3800;

export const LAKE = { x: 3050, y: 2950, rx: 720, ry: 420, seed: 41 };
export const ISLE = { x: 3040, y: 2965, r: 86, seed: 67 };

// Half-width is the last number of each river control point.
export const RIVER_PTS = [
  [4100, -60, 34], [3880, 160, 36], [3600, 400, 38], [3320, 620, 40], [3040, 840, 42],
  [2720, 1040, 44], [2380, 1220, 46], [2050, 1400, 48], [1800, 1580, 48], [1650, 1780, 48],
  [1520, 1960, 48], [1420, 2160, 48], [1370, 2320, 48], [1300, 2440, 46], [1150, 2500, 44],
  [1000, 2600, 42], [880, 2820, 40], [760, 3080, 40], [520, 3300, 40], [300, 3560, 42], [140, 3820, 44],
];

export const REGIONS = [
  { id: 'hearthfield', name: 'Hearthfield', x: 980, y: 3080, r: 760, color: [104, 122, 68], alt: [122, 132, 72] },
  { id: 'downs', name: 'Windmill Downs', x: 1300, y: 1560, r: 720, color: [150, 138, 72], alt: [168, 148, 78] },
  { id: 'mosswood', name: 'Mosswood', x: 2360, y: 1480, r: 880, color: [58, 82, 62], alt: [74, 98, 70] },
  { id: 'ridge', name: 'Crowsback Ridge', x: 3650, y: 720, r: 860, color: [112, 104, 116], alt: [132, 124, 128] },
  { id: 'kiln', name: 'Emberkilns', x: 4120, y: 2800, r: 800, color: [138, 92, 62], alt: [158, 112, 72] },
  { id: 'spire', name: 'The Spire', x: 2560, y: 380, r: 520, color: [102, 106, 122], alt: [142, 144, 152] },
  { id: 'lake', name: 'Hollowmere', x: 3050, y: 2950, r: 860, color: [98, 118, 86], alt: [112, 126, 88] },
];

export const WAYSTONES = [
  { id: 'ford', name: 'The Crooked Ford', sub: 'Where the old road wades the Slowwake', x: 1290, y: 2500, hint: 'Cross the crooked ford east of the Marrow Lamp.' },
  { id: 'windmill', name: 'Windmill Rise', sub: 'Tilda\u2019s wheat turns gold beneath the sails', x: 1355, y: 1608, hint: 'Follow the old road north to Windmill Rise.' },
  { id: 'abbey', name: 'Mossgate Abbey', sub: 'The bell-less abbey keeps the wood\u2019s hush', x: 2255, y: 1125, hint: 'Keep east along the old road to Mossgate Abbey.' },
  { id: 'perch', name: 'Crow\u2019s Perch', sub: 'Nine stones keep watch where the ridge ends', x: 3790, y: 702, hint: 'Climb the ridge road northeast to Crow\u2019s Perch.' },
  { id: 'bell', name: 'The Drowned Bell', sub: 'A bell sleeps under Hollowmere\u2019s skin', x: 3235, y: 2385, hint: 'Row across Hollowmere, or take the shore path, to the Drowned Bell.' },
  { id: 'kiln', name: 'Emberkiln', sub: 'Brick and cinder remember fire', x: 4240, y: 2832, hint: 'Follow the lake\u2019s east shore down to Emberkiln.' },
  { id: 'spire', name: 'The Spire Beacon', sub: 'The last light of Hollowmere', x: 2560, y: 468, hint: 'Climb the north path from the Abbey to the Spire Beacon.' },
];

export const LANDMARKS = [
  { id: 'marrow', kind: 'marrow', name: 'Marrow Lamp', x: 855, y: 3148, rot: -0.12 },
  { id: 'fordbridge', kind: 'fordbridge', name: '', x: 1238, y: 2466, rot: -1.22 },
  { id: 'windmill', kind: 'windmill', name: 'The Wake-Sails', x: 1468, y: 1548, rot: 0 },
  { id: 'plankbridge', kind: 'plankbridge', name: '', x: 1988, y: 1414, rot: -0.26 },
  { id: 'abbey', kind: 'abbey', name: 'Mossgate Abbey', x: 2202, y: 1062, rot: 0 },
  { id: 'spire', kind: 'spire', name: 'The Spire', x: 2560, y: 412, rot: 0 },
  { id: 'stones', kind: 'stones', name: 'Nine Stones', x: 3858, y: 646, rot: 0 },
  { id: 'bell', kind: 'bell', name: 'The Drowned Bell', x: 3248, y: 2452, rot: 0.5 },
  { id: 'kiln', kind: 'kiln', name: 'Emberkiln', x: 4322, y: 2772, rot: 0 },
  { id: 'elder', kind: 'elder', name: 'The Elder Bough', x: 1800, y: 1898, rot: 0 },
  { id: 'ferry', kind: 'ferry', name: 'Brann\u2019s Rest', x: 2258, y: 2948, rot: 0 },
  { id: 'isle', kind: 'isle', name: 'The Hushed Isle', x: 3040, y: 2965, rot: 0 },
  { id: 'cairn', kind: 'cairn', name: 'Wayfarer\u2019s Cairn', x: 2402, y: 826, rot: 0 },
];

export const NPCS = [
  {
    id: 'brann', name: 'Old Brann, the Ferryman', x: 2282, y: 2900,
    lines: [
      'Evening, lamplighter. The old road has gone to shadow, but my skiff still floats.',
      'Step up to her gunwale and press E to row. She cuts straight across Hollowmere \u2014 faster than walking round her skirt.',
      'Mind the far shore. The Gloam keeps to the dark, and your little ember is the only argument it listens to.',
      'Wake the waystones, and this valley might see a morning yet.',
    ],
  },
  {
    id: 'tilda', name: 'Tilda the Tinker', x: 1588, y: 2072,
    lines: [
      'Sell? No, love \u2014 trade. And I trade in light.',
      'See a pale glow-moth? Let it follow you. Every third one deepens your lantern: wider glow, deeper oil, a stronger flare.',
      'When the Gloam crowds you, flare with Space. It scatters them and buys you a breath \u2014 costs a swallow of oil.',
      'A woken waystone holds the dark at bay and mends your warmth. Stand near one when the night gets loud.',
    ],
  },
  {
    id: 'moss', name: 'Old Moss of the Stones', x: 3742, y: 792,
    lines: [
      'Nine stones. Eight stones. Six... no matter. They keep their own count.',
      'From up here you can count every beam you have lit. Look for them along the horizon.',
      'The Spire is the last. Follow the ridge road back west, then north past the abbey \u2014 it climbs.',
      'Light the road lanterns as you pass, if you have oil to spare. The road remembers.',
    ],
  },
];

export const MOTH_SITES = [
  [962, 2872], [1468, 1702], [2136, 1010], [2430, 1362], [1802, 1858], [2012, 2332],
  [2832, 746], [3906, 622], [3642, 1290], [3052, 2900], [2480, 3292], [3392, 2502],
  [4142, 2706], [4562, 3062], [2578, 542], [2332, 642], [1186, 2396], [600, 3432],
];

export const BLOOM_SITES = [
  [1000, 2932], [1158, 2620], [1432, 1882], [1518, 1642], [1702, 1382], [2060, 1282],
  [2300, 990], [2500, 800], [2382, 680], [3084, 902], [3302, 842], [3900, 782], [3702, 1200],
  [3562, 1800], [3322, 2302], [2500, 2700], [2852, 2562], [3702, 2762], [4402, 2902],
  [2480, 3152], [3050, 3088], [2142, 2790], [900, 3232],
];

// Roads: the first is the Old Lamplighter's Road, the rest are trails that join it.
export const ROADS = [
  {
    id: 'old-road', main: true,
    pts: [
      [936, 3040], [1042, 2900], [1132, 2742], [1196, 2592], [1238, 2470], [1268, 2358], [1288, 2160],
      [1300, 1960], [1320, 1800], [1362, 1650], [1560, 1540], [1760, 1470], [1900, 1432], [2010, 1402],
      [2200, 1252], [2250, 1150], [2340, 1090], [2580, 1000], [2740, 964], [2864, 950], [3150, 872],
      [3420, 812], [3640, 760], [3790, 720],
    ],
  },
  {
    id: 'spire-path', main: false,
    pts: [[2300, 1082], [2380, 902], [2452, 742], [2512, 604], [2550, 504], [2560, 474]],
  },
  {
    id: 'ridge-south', main: false,
    pts: [[3792, 812], [3746, 1082], [3672, 1382], [3562, 1700], [3432, 1990], [3322, 2232], [3254, 2366], [3238, 2384]],
  },
  {
    id: 'bell-kiln', main: false,
    pts: [[3268, 2440], [3302, 2562], [3482, 2672], [3762, 2742], [4022, 2802], [4218, 2826], [4240, 2830]],
  },
  {
    id: 'ferry-road', main: false,
    pts: [[1250, 2452], [1422, 2522], [1662, 2602], [1922, 2722], [2162, 2842], [2302, 2912]],
  },
  {
    id: 'elder-trail', main: false,
    pts: [[1362, 1652], [1560, 1790], [1790, 1898], [1652, 2112], [1492, 2302], [1342, 2412], [1288, 2440]],
  },
  {
    id: 'lake-trail', main: false,
    pts: [[2305, 2912], [2440, 2742], [2622, 2602], [2862, 2492], [3062, 2422], [3200, 2392]],
  },
];

/** Catmull-Rom sampling through control points; returns [{x, y, w?}] every `step` world px. */
export function sampleSpline(pts, step, withW = false) {
  const out = [];
  const n = pts.length;
  const at = (i) => pts[Math.max(0, Math.min(n - 1, i))];
  for (let i = 0; i < n - 1; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const segLen = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const count = Math.max(2, Math.ceil(segLen / step));
    for (let k = 0; k < count; k++) {
      const t = k / count;
      const t2 = t * t, t3 = t2 * t;
      const x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
      const y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
      const o = { x, y };
      if (withW) o.w = p1[2] + (p2[2] - p1[2]) * t;
      out.push(o);
    }
  }
  const last = pts[n - 1];
  const o = { x: last[0], y: last[1] };
  if (withW) o.w = last[2];
  out.push(o);
  return out;
}

export const RIVER = sampleSpline(RIVER_PTS, 14, true);
export const ROAD_PATHS = ROADS.map((r) => ({ ...r, samples: sampleSpline(r.pts, 12) }));