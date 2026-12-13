// Campaign maps. Terrain legend:
//   . plain   P road   F forest (cover)   H hill (ranged bonus)
//   W water (blocked)  R rock (blocked, blocks line of sight)
export const COLS = 10;
export const ROWS = 8;
export const TILE = 76;
export const BOARD_X = 26;
export const BOARD_Y = 106;

export const TERRAIN = {
  '.': { name: 'Plain', cost: 1, cover: 0, blocks: false, hint: 'Open ground. No bonus.' },
  P: { name: 'Road', cost: 1, cover: 0, blocks: false, hint: 'Easy marching. No bonus.' },
  F: { name: 'Forest', cost: 2, cover: 20, blocks: false, hint: 'Cover: defender is 20% harder to hit, +1 DEF. Costs 2 to enter.' },
  H: { name: 'Hill', cost: 2, cover: 0, blocks: false, hint: 'High ground: ranged attacks +1 range, +10% hit. Costs 2 to enter.' },
  W: { name: 'River', cost: Infinity, cover: 0, blocks: true, hint: 'Deep water. Cannot enter; cross at the bridge.' },
  R: { name: 'Rock', cost: Infinity, cover: 0, blocks: true, hint: 'Solid rock. Cannot enter and blocks line of sight.' },
};

export const MAPS = [
  {
    name: 'Battle 1 · Ember Ford',
    intro: 'Raiders hold the far bank. Cross the bridge, use the forest cover, and break their line.',
    objective: 'Defeat all raiders',
    rows: [
      '..F..W..F.',
      '.F...W.H..',
      '....FW....',
      '.H..PPPPF.',
      '....FW..R.',
      '.F..W...F.',
      '..H.W.F...',
      '.F..W..H..',
    ],
    party: [[0, 2], [0, 4], [1, 3], [0, 5]],
    foes: [
      { cls: 'brute', x: 8, y: 3 },
      { cls: 'skirmisher', x: 9, y: 1 },
      { cls: 'hexer', x: 9, y: 5 },
      { cls: 'skirmisher', x: 7, y: 6 },
    ],
  },
  {
    name: 'Battle 2 · Thornwood Hollow',
    intro: 'Hexers nest in the thornwood. Forest cover blunts arrows — flush them out with fire.',
    objective: 'Defeat the thornwood coven',
    rows: [
      '..F..F..F.',
      '.FF.RR.FH.',
      '..F....F..',
      '.H.FFF.R..',
      '....F...F.',
      '.R..FF.H..',
      '..F....FF.',
      '.H..F..F..',
    ],
    party: [[0, 3], [0, 5], [1, 4], [0, 2]],
    foes: [
      { cls: 'brute', x: 8, y: 4 },
      { cls: 'hexer', x: 9, y: 2 },
      { cls: 'hexer', x: 9, y: 6 },
      { cls: 'skirmisher', x: 7, y: 1 },
      { cls: 'skirmisher', x: 7, y: 7 },
    ],
  },
  {
    name: 'Battle 3 · The Ashen Keep',
    intro: 'Wraiths drift through the ruined keep — terrain does not slow them. Hold together and finish it.',
    objective: 'Destroy the Ashen host',
    rows: [
      '..R....R..',
      '.H..RR..H.',
      '....FF....',
      '.R..PP..R.',
      '....PP....',
      '.F..RR..F.',
      '..H....H..',
      '.R..FF..R.',
    ],
    party: [[0, 3], [0, 4], [1, 4], [0, 5]],
    foes: [
      { cls: 'brute', x: 8, y: 3 },
      { cls: 'wraith', x: 9, y: 1 },
      { cls: 'wraith', x: 9, y: 6 },
      { cls: 'hexer', x: 9, y: 4 },
      { cls: 'skirmisher', x: 7, y: 5 },
      { cls: 'brute', x: 8, y: 6 },
    ],
  },
];

export function tileAt(map, x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return 'R';
  return map.rows[y][x];
}

export function terrainAt(map, x, y) {
  return TERRAIN[tileAt(map, x, y)];
}
