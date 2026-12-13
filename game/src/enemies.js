// The 43 enemies of MAUSOLEUM OF WEIGHT: 24 hall-dwellers, 18 chapels' worth of elites,
// and THE WEIGHT at the top. Each enemy is a data record; `moves` are its turns, each with
// an intent the HUD shows before it acts. `pattern: 'cycle'` walks the list in order,
// otherwise the engine picks by weight and avoids the same move three times in a row.

const M = (move) => move;

const A = (name, dmg, extra = {}) => M({ name, intent: 'attack', dmg, ...extra });
const D = (name, block, extra = {}) => M({ name, intent: 'defend', block, ...extra });
const B = (name, buff, extra = {}) => M({ name, intent: 'buff', buff, ...extra });
const X = (name, debuff, extra = {}) => M({ name, intent: 'debuff', debuff, ...extra });

export const ENEMIES = [
  // ------------------------------------------------------------------ hall-dwellers
  {
    id: 'pallid-acolyte', name: 'Pallid Acolyte', tier: 'normal', hp: [18, 22], sigil: 'hand', hue: '#8a7f68',
    moves: [
      A('Wax Slap', 5),
      X('Heavy Prayer', { burden: 1 }),
      D('Shroud', 6),
    ],
  },
  {
    id: 'grave-moth', name: 'Grave Moth', tier: 'normal', hp: [14, 18], sigil: 'moth', hue: '#a99f8b',
    moves: [
      A('Dust Wing', 4, { hits: 2 }),
      X('Powder', { weaken: 1 }),
    ],
  },
  {
    id: 'bone-picker', name: 'Bone Picker', tier: 'normal', hp: [20, 24], sigil: 'skull', hue: '#e8e1cf',
    moves: [
      A('Pick', 6),
      D('Sort', 5),
      A('Loose Tooth', 8),
    ],
  },
  {
    id: 'ossuary-worm', name: 'Ossuary Worm', tier: 'normal', hp: [22, 26], sigil: 'worm', hue: '#5d7a4a',
    moves: [
      A('Gnaw', 5),
      X('Mire Spit', { frail: 1 }),
      A('Coil', 7, { weight: 2 }),
    ],
  },
  {
    id: 'candle-wraith', name: 'Candle Wraith', tier: 'normal', hp: [16, 20], sigil: 'flame', hue: '#d8a84f',
    moves: [
      A('Wick Snap', 4),
      X('Smoke', { vulnerable: 1 }),
      A('Guttering', 9),
    ],
  },
  {
    id: 'marble-sentinel', name: 'Marble Sentinel', tier: 'normal', hp: [28, 32], sigil: 'pillar', hue: '#a99f8b',
    moves: [
      D('Stand', 8),
      A('Stone Fist', 9),
      B('Set', { strength: 2 }),
    ],
  },
  {
    id: 'ledger-imp', name: 'Ledger Imp', tier: 'normal', hp: [15, 19], sigil: 'ledger', hue: '#7a5ea8',
    moves: [
      X('Fine Print', { burden: 2 }),
      A('Paper Cut', 4, { hits: 2 }),
      D('File', 4),
    ],
  },
  {
    id: 'tomb-rat', name: 'Tomb Rat', tier: 'normal', hp: [12, 16], sigil: 'rat', hue: '#6f6a7d',
    moves: [
      A('Bite', 3, { hits: 2 }),
      A('Gnash', 6),
    ],
  },
  {
    id: 'shrouded-penitent', name: 'Shrouded Penitent', tier: 'normal', hp: [24, 28], sigil: 'hand', hue: '#a3453c',
    moves: [
      A('Flagellate', 6),
      X('Confess', { vulnerable: 1, burden: 1 }),
      D('Kneel', 7),
    ],
  },
  {
    id: 'hollow-choirboy', name: 'Hollow Chorister', tier: 'normal', hp: [18, 22], sigil: 'bell', hue: '#5d7a4a',
    moves: [
      A('Hymn', 4, { hits: 2 }),
      X('Discord', { weaken: 1 }),
      B('Crescendo', { strength: 2 }),
    ],
  },
  {
    id: 'waxen-seraph', name: 'Waxen Seraph', tier: 'normal', hp: [26, 30], sigil: 'wing', hue: '#d8a84f',
    moves: [
      A('Wax Wing', 6),
      D('Melt', 9),
      A('Drip', 4, { hits: 3 }),
    ],
  },
  {
    id: 'iron-verger', name: 'Iron Verger', tier: 'normal', hp: [30, 34], sigil: 'staff', hue: '#6f8fb8',
    moves: [
      A('Iron Rod', 8),
      D('Bar', 10),
      X('Silence', { frail: 1 }),
    ],
  },
  {
    id: 'ash-hound', name: 'Ash Hound', tier: 'normal', hp: [20, 24], sigil: 'hound', hue: '#c0743a',
    moves: [
      A('Bite', 5),
      A('Bay', 3, { hits: 3 }),
      B('Snarl', { strength: 2 }),
    ],
  },
  {
    id: 'plumb-spider', name: 'Plumb Spider', tier: 'normal', hp: [17, 21], sigil: 'spider', hue: '#6f6a7d',
    moves: [
      A('Drop', 7),
      X('Web', { frail: 1, weaken: 1 }),
      A('Bite', 4, { hits: 2 }),
    ],
  },
  {
    id: 'bone-wheel', name: 'Bone Wheel', tier: 'normal', hp: [34, 38], sigil: 'wheel', hue: '#e8e1cf',
    moves: [
      A('Roll', 6, { hits: 2 }),
      D('Spoke', 6),
      A('Crush', 12),
    ],
  },
  {
    id: 'sepulchre-owl', name: 'Sepulchre Owl', tier: 'normal', hp: [19, 23], sigil: 'owl', hue: '#a99f8b',
    moves: [
      A('Talon', 5),
      X('Stare', { vulnerable: 1 }),
      A('Swoop', 8),
    ],
  },
  {
    id: 'mire-toad', name: 'Mire Toad', tier: 'normal', hp: [25, 29], sigil: 'toad', hue: '#5d7a4a',
    moves: [
      A('Tongue', 6),
      X('Croak', { burden: 1, weaken: 1 }),
      D('Puff', 8),
    ],
  },
  {
    id: 'gilded-corpse', name: 'Gilded Corpse', tier: 'normal', hp: [32, 36], sigil: 'skull', hue: '#d8a84f',
    moves: [
      A('Ring Finger', 7),
      B('Adorn', { strength: 3 }),
      A('Heavy Hand', 10),
    ],
  },
  {
    id: 'starved-astronomer', name: 'Starved Astronomer', tier: 'normal', hp: [22, 26], sigil: 'eye', hue: '#45619e',
    moves: [
      A('Comet', 6),
      X('Measure', { burden: 2 }),
      D('Parallax', 7),
    ],
  },
  {
    id: 'bell-toll', name: 'Bell Toll', tier: 'normal', hp: [28, 32], sigil: 'bell', hue: '#8a7f68',
    moves: [
      A('Peal', 4, { hits: 2 }),
      D('Ring', 8),
      X('Dirge', { frail: 1, vulnerable: 1 }),
    ],
  },
  {
    id: 'crypt-stalker', name: 'Crypt Stalker', tier: 'normal', hp: [21, 25], sigil: 'hound', hue: '#7a3f6e',
    moves: [
      A('Pounce', 9),
      D('Lurk', 5),
      B('Shadow', { strength: 2 }),
    ],
  },
  {
    id: 'wax-golem', name: 'Wax Golem', tier: 'normal', hp: [36, 40], sigil: 'pillar', hue: '#d8a84f',
    moves: [
      A('Fist', 8),
      D('Harden', 10),
      A('Render', 12, { weight: 0.5 }),
    ],
  },
  {
    id: 'hollow-scribe', name: 'Hollow Scribe', tier: 'normal', hp: [18, 22], sigil: 'ledger', hue: '#a99f8b',
    moves: [
      X('Rewrite', { burden: 1, vulnerable: 1 }),
      A('Quill', 5, { hits: 2 }),
      D('Blot', 6),
    ],
  },
  {
    id: 'grave-lantern', name: 'Grave Lantern', tier: 'normal', hp: [16, 20], sigil: 'flame', hue: '#7fd4cc',
    moves: [
      A('Flare', 6),
      X('Dim', { weaken: 1 }),
      B('Feed', { strength: 2 }),
    ],
  },

  // ------------------------------------------------------------------ chapels (elites)
  {
    id: 'the-weighing-man', name: 'The Weighing Man', tier: 'elite', hp: [70, 78], sigil: 'scales', hue: '#d8a84f',
    moves: [
      A('Weigh', 10),
      X('Assess', { burden: 3 }),
      D('Balance', 12),
      A('Overbalance', 16, { weight: 0.6 }),
    ],
  },
  {
    id: 'choir-of-teeth', name: 'Choir of Teeth', tier: 'elite', hp: [64, 72], sigil: 'bell', hue: '#a3453c',
    moves: [
      A('Chant', 5, { hits: 3 }),
      B('Harmonize', { strength: 3 }),
      X('Shriek', { frail: 1, vulnerable: 1, weaken: 1 }),
    ],
  },
  {
    id: 'marble-colossus', name: 'Marble Colossus', tier: 'elite', hp: [96, 104], sigil: 'pillar', hue: '#e8e1cf',
    moves: [
      A('Slam', 14),
      D('Brace', 16),
      A('Quake', 8, { hits: 2 }),
      B('Weight', { strength: 3 }),
    ],
  },
  {
    id: 'the-ledger-keeper', name: 'The Ledger Keeper', tier: 'elite', hp: [72, 80], sigil: 'ledger', hue: '#7a5ea8',
    moves: [
      X('Entry', { burden: 2, frail: 1 }),
      A('Stamp', 10),
      D('Archive', 14),
      B('Audit', { strength: 3 }),
    ],
  },
  {
    id: 'worm-priest', name: 'Worm Priest', tier: 'elite', hp: [78, 86], sigil: 'worm', hue: '#5d7a4a',
    moves: [
      A('Rot', 8),
      X('Communion', { weaken: 2 }),
      D('Shroud', 14),
      A('Devour', 14, { weight: 0.6 }),
    ],
  },
  {
    id: 'eclipse-knight', name: 'Eclipse Knight', tier: 'elite', hp: [82, 90], sigil: 'wing', hue: '#45619e',
    moves: [
      A('Lance', 12),
      D('Guard', 12),
      A('Dark Star', 7, { hits: 2 }),
      X('Eclipse', { vulnerable: 2 }),
    ],
  },
  {
    id: 'the-bone-organ', name: 'The Bone Organ', tier: 'elite', hp: [88, 96], sigil: 'bell', hue: '#e8e1cf',
    moves: [
      A('Chord', 6, { hits: 3 }),
      B('Pedal', { strength: 4 }),
      D('Bellows', 18),
      A('Diapason', 20, { weight: 0.5 }),
    ],
  },
  {
    id: 'penitent-abbot', name: 'Penitent Abbot', tier: 'elite', hp: [74, 82], sigil: 'hand', hue: '#a3453c',
    moves: [
      A('Scourge', 9),
      X('Absolution', { burden: 2, vulnerable: 1 }),
      D('Vow', 15),
      B('Zeal', { strength: 3 }),
    ],
  },
  {
    id: 'the-sallow-abbess', name: 'The Sallow Abbess', tier: 'elite', hp: [76, 84], sigil: 'owl', hue: '#d8a84f',
    moves: [
      A('Talon', 10),
      X('Benediction', { weaken: 1, frail: 1 }),
      D('Veil', 16),
      A('Swoop', 15, { weight: 0.6 }),
    ],
  },
  {
    id: 'star-iron-gallows', name: 'Star-Iron Gallows', tier: 'elite', hp: [90, 98], sigil: 'staff', hue: '#6f8fb8',
    moves: [
      A('Hang', 13),
      D('Iron', 18),
      X('Sentence', { burden: 2, weaken: 1 }),
      A('Drop', 22, { weight: 0.5 }),
    ],
  },
  {
    id: 'the-tolling-bell', name: 'The Tolling Bell', tier: 'elite', hp: [80, 88], sigil: 'bell', hue: '#8a7f68',
    moves: [
      A('Toll', 7, { hits: 2 }),
      D('Ring', 16),
      X('Knell', { vulnerable: 2, burden: 1 }),
      A('Death Bell', 18, { weight: 0.5 }),
    ],
  },
  {
    id: 'grave-mason', name: 'Grave Mason', tier: 'elite', hp: [86, 94], sigil: 'pillar', hue: '#a99f8b',
    moves: [
      A('Chisel', 11),
      D('Mortar', 17),
      B('Level', { strength: 3 }),
      A('Set Stone', 16, { weight: 0.6 }),
    ],
  },
  {
    id: 'the-ossuary-choir', name: 'The Ossuary Choir', tier: 'elite', hp: [70, 78], sigil: 'wing', hue: '#7a5ea8',
    moves: [
      A('Hymn', 4, { hits: 4 }),
      X('Lament', { weaken: 2 }),
      D('Harmony', 14),
      B('Crescendo', { strength: 4 }),
    ],
  },
  {
    id: 'iron-widow', name: 'Iron Widow', tier: 'elite', hp: [84, 92], sigil: 'spider', hue: '#6f6a7d',
    moves: [
      A('Bite', 9),
      X('Weave', { frail: 2, burden: 1 }),
      D('Cocoon', 20),
      A('Venom', 6, { hits: 3 }),
    ],
  },
  {
    id: 'the-long-walker', name: 'The Long Walker', tier: 'elite', hp: [92, 100], sigil: 'hound', hue: '#262130',
    moves: [
      A('Stride', 8),
      A('Trample', 13),
      D('Stand Still', 15),
      B('Approach', { strength: 4 }),
    ],
  },
  {
    id: 'the-charnel-priest', name: 'The Charnel Priest', tier: 'normal', hp: [26, 30], sigil: 'candle', hue: '#d8a84f',
    moves: [
      X('Blessing', { burden: 2 }),
      A('Censer', 7),
      D('Vestment', 8),
    ],
  },
  {
    id: 'moth-saint', name: 'Moth Saint', tier: 'normal', hp: [19, 23], sigil: 'moth', hue: '#a99f8b',
    moves: [
      A('Wing Beat', 3, { hits: 3 }),
      X('Dust Chant', { weaken: 1, burden: 1 }),
    ],
  },
  {
    id: 'the-bell-ringer', name: 'The Bell Ringer', tier: 'normal', hp: [24, 28], sigil: 'bell', hue: '#4f9e9a',
    moves: [
      B('Toll', { strength: 2 }),
      A('Clapper', 9),
      X('Peal', { frail: 2 }),
    ],
  },
  {
    id: 'sable-widow', name: 'Sable Widow', tier: 'normal', hp: [21, 25], sigil: 'spider', hue: '#7a5ea8',
    moves: [
      A('Bite', 6),
      X('Weave', { vulnerable: 2 }),
      A('Wrap', 4, { hits: 2 }),
    ],
  },
  {
    id: 'the-plummet', name: 'The Plummet', tier: 'elite', hp: [88, 96], sigil: 'scales', hue: '#b395e0',
    moves: [
      A('Fall', 12),
      X('Drag', { burden: 4 }),
      A('Impact', 7, { hits: 3 }),
      D('Terminal Velocity', 14, { buff: { strength: 2 } }),
    ],
  },

  {
    id: 'hedgewright', name: 'HEDGEWRIGHT', tier: 'elite', hp: [84, 92], sigil: 'staff', hue: '#5d7a4a',
    moves: [
      A('Prune', 12),
      D('Bramble', 16),
      X('Thorns', { burden: 2, frail: 1 }),
      B('Trellis', { strength: 3 }),
      A('Scythe Sweep', 8, { hits: 2 }),
    ],
  },
  {
    id: 'kilnbound', name: 'KILNBOUND', tier: 'elite', hp: [92, 100], sigil: 'flame', hue: '#a3453c',
    moves: [
      A('Stoke', 9, { hits: 2 }),
      D('Firebrick', 18),
      X('Slag', { vulnerable: 2 }),
      A('Kiln Blast', 20, { weight: 0.5 }),
      B('Bellows', { strength: 4 }),
    ],
  },
  {
    id: 'skypost', name: 'SKYPOST', tier: 'elite', hp: [78, 86], sigil: 'wing', hue: '#6f8fb8',
    moves: [
      A('Signal Flare', 7, { hits: 3 }),
      D('Watch', 15),
      X('Beacon', { weaken: 2, burden: 1 }),
      B('Relay', { strength: 3 }),
      A('Long Fall', 18, { weight: 0.5 }),
    ],
  },

  // ------------------------------------------------------------------ the boss
  {
    id: 'the-weight', name: 'THE WEIGHT', tier: 'boss', hp: [300, 300], sigil: 'crown', hue: '#d8a84f',
    boss: true,
    moves: [
      M({ name: 'Weigh the Soul', intent: 'attack', dmg: 10, debuff: { burden: 2 } }),
      M({ name: 'Crushing Gravity', intent: 'attack', dmg: 6, hits: 2 }),
      M({ name: 'Anchor', intent: 'defend', block: 20, buff: { strength: 2 } }),
      M({ name: 'The Ledger Closes', intent: 'debuff', debuff: { vulnerable: 2, frail: 2 } }),
      M({ name: 'Unbearable', intent: 'attack', dmg: 22 }),
      M({ name: 'A Million Stones', intent: 'attack', dmg: 4, hits: 5 }),
    ],
    phaseTwo: {
      at: 0.5,
      moves: [
        M({ name: 'All of It', intent: 'attack', dmg: 8, hits: 4, debuff: { burden: 2 } }),
        M({ name: 'The Final Measure', intent: 'attack', dmg: 30 }),
        M({ name: 'Set Down', intent: 'buff', buff: { strength: 4 }, block: 20 }),
      ],
      text: 'THE WEIGHT speaks: “You carried me here. Now set me down.”',
    },
  },
];

export const ENEMY_BY_ID = new Map(ENEMIES.map((enemy) => [enemy.id, enemy]));

export function enemyById(id) {
  return ENEMY_BY_ID.get(id);
}

export function enemiesByTier(tier) {
  return ENEMIES.filter((enemy) => enemy.tier === tier);
}
