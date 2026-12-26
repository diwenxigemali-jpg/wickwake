// The hand-authored layout of the Vess Islands: where the landmarks stand, how the roads
// and the river run between them, and what the islanders say. Terrain is generated around
// this data, never the other way round, so every coordinate here is a decision.

export const SITES = [
  {
    id: 'harbor',
    name: 'Kestrel Landing',
    kind: 'camp',
    x: 820,
    y: 2500,
    elev: 0.4,
    moist: 0.45,
    radius: 150,
    blurb: 'The mail skiff ties up here. The postmaster waits for the last sack.',
  },
  {
    id: 'saltwick',
    name: 'Saltwick Saltworks',
    kind: 'saltworks',
    x: 1250,
    y: 3050,
    elev: 0.366,
    moist: 0.2,
    radius: 170,
    blurb: 'Salt pans bleached white by the wind, and a crane that never stops creaking.',
  },
  {
    id: 'thornwick',
    name: 'Thornwick Market',
    kind: 'market',
    x: 2250,
    y: 1950,
    elev: 0.45,
    moist: 0.45,
    radius: 180,
    blurb: 'Four stalls, one well, and the only hot soup on the island.',
  },
  {
    id: 'ring',
    name: 'The Ring of Nine',
    kind: 'ring',
    x: 3350,
    y: 2650,
    elev: 0.57,
    moist: 0.36,
    radius: 160,
    blurb: 'Nine leaning stones on the heather. The wind hums in them at dusk.',
  },
  {
    id: 'chime',
    name: 'Chime Tower',
    kind: 'tower',
    x: 1750,
    y: 1050,
    elev: 0.6,
    moist: 0.4,
    radius: 140,
    blurb: 'A hollow tower of brass chimes that rings when the sea-wind turns.',
  },
  {
    id: 'observatory',
    name: 'High Vess Observatory',
    kind: 'observatory',
    x: 3750,
    y: 850,
    elev: 0.86,
    moist: 0.3,
    radius: 150,
    blurb: 'A cracked dome above the snow line, watching a sky that will not stay clear.',
  },
  {
    id: 'moorcamp',
    name: 'Moor Camp',
    kind: 'camp',
    x: 3150,
    y: 2000,
    elev: 0.5,
    moist: 0.45,
    radius: 120,
    blurb: 'A shepherd fire and a windbreak of stacked turf.',
  },
  {
    id: 'ridgecamp',
    name: 'Ridge Camp',
    kind: 'camp',
    x: 3050,
    y: 1150,
    elev: 0.6,
    moist: 0.4,
    radius: 120,
    blurb: 'Two tents under the snow line, and a kettle that is always on.',
  },
];

export const DELIVERIES = [
  { site: 'saltwick', recipient: 'Maren Saltwick', letter: 'The Salt Ledger' },
  { site: 'thornwick', recipient: 'Old Tobin', letter: 'A Recipe for Split-Pea Soup' },
  { site: 'ring', recipient: 'The Stonekeeper', letter: 'A Map of the Nine' },
  { site: 'chime', recipient: 'Bellwright Ysolde', letter: 'Brass Wire, Twelve Reels' },
  { site: 'observatory', recipient: 'Astronomer Vesk', letter: 'The Storm Glass' },
];

// The river splits the island in two: sleds must use the bridge, walkers may wade the fords.
export const RIVER = [
  [4000, 1250],
  [3450, 1520],
  [2950, 1900],
  [2800, 2450],
  [2950, 2950],
  [3200, 3350],
];
export const RIVER_HALF_WIDTH = 44;

export const FORDS = [
  { id: 'northford', name: 'Heron Ford', x: 2950, y: 1900, radius: 62 },
  { id: 'southford', name: 'Otter Ford', x: 2800, y: 2450, radius: 62 },
];

export const BRIDGES = [{ id: 'stonebridge', name: 'The Old Span', x: 3450, y: 1520, halfW: 90, halfH: 26 }];

export const ROADS = [
  {
    id: 'landing-market',
    points: [
      [820, 2500],
      [1150, 2350],
      [1600, 2150],
      [2250, 1950],
    ],
  },
  {
    id: 'market-chime',
    points: [
      [2250, 1950],
      [2050, 1600],
      [1900, 1300],
      [1750, 1050],
    ],
  },
  {
    id: 'market-ring',
    points: [
      [2250, 1950],
      [2650, 1900],
      [2950, 1900],
      [3150, 2000],
      [3300, 2300],
      [3350, 2650],
    ],
  },
  {
    id: 'landing-saltwick',
    points: [
      [820, 2500],
      [950, 2750],
      [1250, 3050],
    ],
  },
  {
    id: 'market-observatory',
    points: [
      [2250, 1950],
      [2500, 1650],
      [2800, 1350],
      [3050, 1150],
      [3250, 1400],
      [3450, 1520],
      [3650, 1300],
      [3750, 850],
    ],
  },
  {
    id: 'chime-ridge',
    points: [
      [1750, 1050],
      [2200, 1050],
      [2700, 1100],
      [3050, 1150],
    ],
  },
  {
    id: 'saltwick-ring',
    points: [
      [1250, 3050],
      [1800, 2900],
      [2300, 2700],
      [2800, 2450],
      [3100, 2500],
      [3350, 2650],
    ],
  },
];
export const ROAD_HALF_WIDTH = 17;

export const SIGNPOSTS = [
  { x: 1150, y: 2350, text: 'Thornwick Market — east' },
  { x: 1600, y: 2150, text: 'Chime Tower — north' },
  { x: 2650, y: 1900, text: 'Heron Ford — mind the sled' },
  { x: 2500, y: 1650, text: 'Ridge Camp — the bridge lies beyond' },
  { x: 1800, y: 2900, text: 'Otter Ford — the long way round' },
  { x: 2200, y: 1050, text: 'Ridge Camp — east along the ridge' },
];

export const ISLANDERS = [
  {
    id: 'maren',
    name: 'Maren Saltwick',
    x: 1250,
    y: 3010,
    site: 'saltwick',
    lines: [
      'You are late, postie. The pans are dry and the ledger is still wet.',
      'The storm will take the salt before it takes the roofs. Tell Tobin I want my shovel back.',
    ],
  },
  {
    id: 'tobin',
    name: 'Old Tobin',
    x: 2250,
    y: 1910,
    site: 'thornwick',
    lines: [
      'Soup first, letters second. That is the market rule.',
      'The Ring folk went quiet after the last gale. Somebody ought to walk out there.',
    ],
  },
  {
    id: 'keeper',
    name: 'The Stonekeeper',
    x: 3350,
    y: 2610,
    site: 'ring',
    lines: [
      'Nine stones, nine winds. Count them and you will know which way to run.',
      'Wolves come off the moor after dark. A sled outruns them; boots do not.',
    ],
  },
  {
    id: 'ysolde',
    name: 'Bellwright Ysolde',
    x: 1750,
    y: 1090,
    site: 'chime',
    lines: [
      'Twelve reels of brass wire and not one of them straight. Bless you.',
      'If the chimes go still, the wind has dropped. That is when the fog rolls in.',
    ],
  },
  {
    id: 'vesk',
    name: 'Astronomer Vesk',
    x: 3750,
    y: 890,
    site: 'observatory',
    lines: [
      'The glass is falling. Fourteen minutes of light, give or take a cloud.',
      'Sleds cannot climb the snow. Leave it at the bridge and walk the last ridge.',
    ],
  },
  {
    id: 'postmaster',
    name: 'Postmaster Hale',
    x: 860,
    y: 2470,
    site: 'harbor',
    lines: [
      'Five letters, five doors. The sled in the shed is yours until the storm lands.',
      'Feathers on the wind are worth gold: every fourth one widens your sail.',
    ],
  },
  {
    id: 'shepherd',
    name: 'Shepherd Orla',
    x: 3150,
    y: 1970,
    site: 'moorcamp',
    lines: [
      'The ford is fine for boots. The old span is fine for anything with wheels.',
      'Ring of Nine is south of here. Follow the road and you will hear it before you see it.',
    ],
  },
  {
    id: 'kettle',
    name: 'Kettle-Keeper Bram',
    x: 3050,
    y: 1120,
    site: 'ridgecamp',
    lines: [
      'Cross the span, then climb. The sled will not thank you above the snow line.',
      'The observatory has not answered since Tuesday. Somebody must.',
    ],
  },
];

export const MAP_LABELS = [
  { name: 'Kestrel Landing', x: 820, y: 2500 },
  { name: 'Saltwick', x: 1250, y: 3050 },
  { name: 'Thornwick', x: 2250, y: 1950 },
  { name: 'Ring of Nine', x: 3350, y: 2650 },
  { name: 'Chime Tower', x: 1750, y: 1050 },
  { name: 'High Vess', x: 3750, y: 850 },
  { name: 'Heron Ford', x: 2950, y: 1900 },
  { name: 'Otter Ford', x: 2800, y: 2450 },
  { name: 'The Old Span', x: 3450, y: 1520 },
];

export const TITLE_LINES = [
  'Five letters. Five doors. One storm on the way.',
  'The Vess Islands, the day the glass fell.',
];

export function siteById(id) {
  return SITES.find((s) => s.id === id);
}
