// Every tuning number, string and colour of MAUSOLEUM OF WEIGHT in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the window,
// so no rule depends on the screen size.

export const TITLE = 'MAUSOLEUM OF WEIGHT';
export const SUBTITLE = 'a descent that only goes up';

export const FIELD = { width: 1280, height: 720 };

/** The mausoleum's shape: floors of rooms, the last one the boss. */
export const MAP = {
  floors: 24,
  columns: 5,
  bossFloor: 24,
  restFloor: 23,
  firstFloor: 1,
};

/** Combat tuning. */
export const COMBAT = {
  handSize: 5,
  drawPerTurn: 5,
  energy: 3,
  burdenMax: 12,
  crushAt: 8,
  crushEnergyLoss: 1,
  crushDamage: 3,
  shedPerTurn: 1,
  echoGate: 3,
};

/** The player's starting state. */
export const RUN = {
  maxHp: 70,
  gold: 99,
  startingDeck: [
    'strike', 'strike', 'strike', 'strike', 'strike',
    'guard', 'guard', 'guard', 'guard',
    'shed', 'shed',
  ],
  startingRelic: 'plumb-bob',
  cardRewardChoices: 3,
  potionSlots: 3,
};

export const PALETTE = {
  backdrop: '#0a0910',
  void: '#0d0b14',
  stone: '#1a1722',
  stoneLight: '#262130',
  stoneEdge: '#3a3348',
  bone: '#e8e1cf',
  boneDim: '#a99f8b',
  gold: '#d8a84f',
  goldBright: '#f2cc74',
  blood: '#b23a3a',
  bloodBright: '#e05858',
  ash: '#6f6a7d',
  violet: '#7a5ea8',
  violetBright: '#b395e0',
  teal: '#4f9e9a',
  tealBright: '#7fd4cc',
  burden: '#c0743a',
  burdenHot: '#e89a4f',
  block: '#6f8fb8',
  blockBright: '#a8c6e6',
  hp: '#a23a3a',
  hpBright: '#d95757',
  energy: '#d8a84f',
  intentAttack: '#e05858',
  intentDefend: '#7f9fc4',
  intentBuff: '#b395e0',
  intentDebuff: '#9a7a4a',
  intentUnknown: '#8a8496',
  cursed: '#7a3f6e',
};

export const FONT = {
  display: 'Georgia, "Times New Roman", serif',
  body: '"Segoe UI", system-ui, sans-serif',
  mono: 'Consolas, "Courier New", monospace',
};

/** Card frame colours by order (the deck's three disciplines). */
export const ORDER_COLORS = {
  penitent: '#a3453c',
  astronomer: '#45619e',
  hollow: '#5d7a4a',
  neutral: '#8a7f68',
  curse: '#6b3a63',
};

export const ORDER_NAMES = {
  penitent: 'PENITENT',
  astronomer: 'ASTRONOMER',
  hollow: 'HOLLOW',
  neutral: 'NEUTRAL',
  curse: 'CURSE',
};

/** Room types on the map. */
export const ROOM = {
  battle: { name: 'Hall of Vigil', short: 'VIGIL', color: '#8a6a52' },
  elite: { name: 'Weighted Chapel', short: 'CHAPEL', color: '#a3453c' },
  hall: { name: 'Ossuary', short: 'OSSUARY', color: '#8a7f68' },
  rest: { name: 'Weighing Rest', short: 'REST', color: '#5d7a4a' },
  shop: { name: 'Reliquary', short: 'RELICS', color: '#45619e' },
  event: { name: 'Ledger Room', short: 'LEDGER', color: '#7a5ea8' },
  boss: { name: 'The Weight', short: 'BOSS', color: '#d8a84f' },
};

export const SCREEN = {
  title: 'title',
  map: 'map',
  combat: 'combat',
  reward: 'reward',
  shop: 'shop',
  rest: 'rest',
  event: 'event',
  codex: 'codex',
  victory: 'victory',
  gameover: 'gameover',
};
