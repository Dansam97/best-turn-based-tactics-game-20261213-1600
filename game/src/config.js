// Ashen Banner — board geometry, terrain rules, unit classes and the opening roster.
// One job: every number the rest of the game reads, in one place.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const COLS = 12;
export const ROWS = 8;
export const TILE = 68;
export const BOARD_X = 18;
export const BOARD_Y = 84;
export const PANEL_X = 838;
export const PANEL_W = 424;
export const MAX_ROUNDS = 14;

// Terrain letters: . plain, F forest, H hill, W river, B bridge, R ruins.
export const MAP_ROWS = [
  '..FF..W.H.F.',
  '.F....W...H.',
  '..H.R.W.F...',
  '....FFB..F..',
  '.F....B.RH..',
  '...R..W...F.',
  '.H....W.F...',
  '..F.H.W..FF.',
];

export const TERRAIN = {
  '.': { name: 'Plain', moveCost: 1, cover: 0, passable: true, blurb: 'open ground' },
  F: { name: 'Forest', moveCost: 2, cover: 20, passable: true, blurb: '-20% to be hit' },
  H: { name: 'Hill', moveCost: 2, cover: 0, passable: true, blurb: '+10% hit, +1 range from here' },
  W: { name: 'River', moveCost: 99, cover: 0, passable: false, blurb: 'impassable — use the bridge' },
  B: { name: 'Bridge', moveCost: 1, cover: 0, passable: true, blurb: 'the only river crossing' },
  R: { name: 'Ruins', moveCost: 2, cover: 15, passable: true, blurb: '-15% to be hit, blocks shots' },
};

// move = tiles per move action, range = attack reach in tiles (Manhattan),
// minRange keeps archers honest, speed decides the turn order.
export const CLASSES = {
  knight:   { label: 'Knight',   hp: 36, move: 4, range: 1, minRange: 1, dmg: 10, speed: 6, ranged: false,
              ability: 'Shield Wall', abilityText: 'Guard: -4 damage taken until your next turn. Adjacent allies share it.' },
  archer:   { label: 'Archer',   hp: 23, move: 4, range: 4, minRange: 2, dmg: 7,  speed: 8, ranged: true,
              ability: 'Piercing Shot', abilityText: 'A shot that ignores forest and ruin cover.' },
  mage:     { label: 'Mage',     hp: 21, move: 3, range: 3, minRange: 1, dmg: 8,  speed: 7, ranged: true,
              ability: 'Ember Nova', abilityText: 'Blast a 3x3 area at range 3 for 6 damage to every enemy inside.' },
  cleric:   { label: 'Cleric',   hp: 25, move: 4, range: 2, minRange: 1, dmg: 5,  speed: 5, ranged: true,
              ability: 'Mend', abilityText: 'Restore 11 HP to an ally within range 3 (or yourself).' },
  rogue:    { label: 'Rogue',    hp: 24, move: 6, range: 1, minRange: 1, dmg: 6,  speed: 9, ranged: false,
              ability: 'Venom Strike', abilityText: 'A melee strike that also poisons: 3 damage at the start of their next 2 turns.' },
  brute:    { label: 'Brute',    hp: 24, move: 4, range: 1, minRange: 1, dmg: 8,  speed: 4, ranged: false,
              ability: 'Shield Wall', abilityText: 'Guard: -4 damage taken.' },
  spearman: { label: 'Spearman', hp: 19, move: 4, range: 2, minRange: 1, dmg: 7,  speed: 6, ranged: false,
              ability: 'Shield Wall', abilityText: 'Guard: -4 damage taken.' },
  crossbow: { label: 'Crossbow', hp: 15, move: 4, range: 4, minRange: 2, dmg: 7,  speed: 7, ranged: true,
              ability: 'Piercing Shot', abilityText: 'A shot that ignores cover.' },
  hexer:    { label: 'Hexer',    hp: 14, move: 3, range: 3, minRange: 1, dmg: 8,  speed: 5, ranged: true,
              ability: 'Ember Nova', abilityText: 'Blast a 3x3 area for 6 damage.' },
  wolf:     { label: 'War Wolf', hp: 13, move: 6, range: 1, minRange: 1, dmg: 6,  speed: 9, ranged: false,
              ability: 'Venom Strike', abilityText: 'A biting strike that poisons.' },
  captain:  { label: 'Captain',  hp: 29, move: 4, range: 1, minRange: 1, dmg: 9,  speed: 6, ranged: false,
              ability: 'Shield Wall', abilityText: 'Guard: -4 damage taken.' },
};

// The two forces. Heroes hold the west bank; the Ashen Company holds the east.
export const ROSTER = [
  { name: 'Ser Branna', cls: 'knight',   side: 'player', x: 2,  y: 3 },
  { name: 'Wren',       cls: 'archer',   side: 'player', x: 1,  y: 1 },
  { name: 'Old Tam',    cls: 'mage',     side: 'player', x: 1,  y: 5 },
  { name: 'Sister Lio', cls: 'cleric',   side: 'player', x: 0,  y: 4 },
  { name: 'Pip',        cls: 'rogue',    side: 'player', x: 2,  y: 4 },
  { name: 'Captain Voss', cls: 'captain', side: 'enemy', x: 10, y: 3 },
  { name: 'Ghor',       cls: 'brute',    side: 'enemy', x: 9,  y: 2 },
  { name: 'Sella',      cls: 'spearman', side: 'enemy', x: 9,  y: 5 },
  { name: 'Rook',       cls: 'crossbow', side: 'enemy', x: 10, y: 1 },
  { name: 'Mother Ash', cls: 'hexer',    side: 'enemy', x: 10, y: 6 },
  { name: 'Fang',       cls: 'wolf',     side: 'enemy', x: 9,  y: 4 },
];

export const SIDE_COLORS = {
  player: { main: '#3f8cff', dark: '#1d4e89', light: '#bcd9ff', name: 'Banner' },
  enemy:  { main: '#e5484d', dark: '#7c2226', light: '#ffc9c9', name: 'Ashen Company' },
};
