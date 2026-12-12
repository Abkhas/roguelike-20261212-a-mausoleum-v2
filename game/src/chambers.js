// The 32 chambers: named rooms that hold the map's events, shops, rests and encounters.
// Each chamber is a small scene with choices; a choice returns an effect list the run
// engine applies (gold, hp, card, relic, curse, combat). Chambers are drawn from by type.

export const CHAMBERS = [
  // ---- events (12)
  {
    id: 'the-weighing-floor', name: 'The Weighing Floor', kind: 'event',
    text: 'A scale the size of a door stands in the dark. One pan holds a stone. The other holds your shadow, and it is heavier than it looks.',
    choices: [
      { label: 'Step onto the pan', result: 'The scale sinks. Something in the wall exhales.', effects: [{ type: 'burden', value: 2 }, { type: 'heal', value: 10 }] },
      { label: 'Take the stone instead', result: 'The stone is warm. Your shadow stays where it was.', effects: [{ type: 'relic' }, { type: 'burden', value: 1 }] },
      { label: 'Walk away', result: 'The scale tips behind you, politely.', effects: [{ type: 'gold', value: 15 }] },
    ],
  },
  {
    id: 'the-open-ledger', name: 'The Open Ledger', kind: 'event',
    text: 'A ledger lies open on a lectern. Every page has your name on it, in a hand you almost recognise. A quill waits, still wet.',
    choices: [
      { label: 'Strike a line out', result: 'The ink resists, then gives. You feel lighter, and older.', effects: [{ type: 'cardRemove' }, { type: 'hp', value: -4 }] },
      { label: 'Write a new entry', result: 'You add one word: MORE. The ledger closes on your fingers.', effects: [{ type: 'cardUpgrade' }] },
      { label: 'Close it', result: 'Dust rises. Nothing follows you.', effects: [{ type: 'gold', value: 25 }] },
    ],
  },
  {
    id: 'the-bone-choir', name: 'The Bone Choir', kind: 'event',
    text: 'A hundred jawbones hang on wires. When the air moves they sing, and the song has a chorus you know from somewhere.',
    choices: [
      { label: 'Sing along', result: 'Your throat aches. The choir accepts you.', effects: [{ type: 'card', value: 'random', gold: 0 }, { type: 'hp', value: -6 }] },
      { label: 'Cut the wires', result: 'The jaws fall. One of them was yours.', effects: [{ type: 'curse' }, { type: 'gold', value: 40 }] },
      { label: 'Listen only', result: 'You leave humming. The tune will not stop.', effects: [{ type: 'heal', value: 6 }] },
    ],
  },
  {
    id: 'the-pale-well', name: 'The Pale Well', kind: 'event',
    text: 'A well with no rim. You hear nothing when you drop a coin, and the coin does not come back.',
    choices: [
      { label: 'Drop another', result: 'Still nothing. The dark feels fuller.', effects: [{ type: 'gold', value: -20 }, { type: 'relic' }] },
      { label: 'Climb down', result: 'The wall is warm. Something in the bottom is breathing in time with you.', effects: [{ type: 'hp', value: -10 }, { type: 'card' }] },
      { label: 'Drink', result: 'The water tastes of iron and rain.', effects: [{ type: 'heal', value: 15 }, { type: 'burden', value: 1 }] },
    ],
  },
  {
    id: 'the-gilded-gap', name: 'The Gilded Gap', kind: 'event',
    text: 'A crack in the wall, lined with gold leaf. Something behind it is counting, very slowly, and it does not like to be interrupted.',
    choices: [
      { label: 'Reach in', result: 'Your hand comes back holding more than it left with.', effects: [{ type: 'gold', value: 60 }, { type: 'hp', value: -8 }] },
      { label: 'Fill the crack', result: 'You press a card into the gap. The counting stops.', effects: [{ type: 'cardRemove' }, { type: 'gold', value: 20 }] },
      { label: 'Leave it', result: 'The counting continues behind you, unimpressed.', effects: [] },
    ],
  },
  {
    id: 'the-candle-market', name: 'The Candle Market', kind: 'event',
    text: 'A market with no merchants. Stalls of candles, each one burning, each one priced in something other than coin.',
    choices: [
      { label: 'Buy a long one', result: 'It burns brighter than the others. So do you, briefly.', effects: [{ type: 'hp', value: -5 }, { type: 'cardUpgrade' }] },
      { label: 'Blow them all out', result: 'The dark applauds.', effects: [{ type: 'burden', value: 2 }, { type: 'gold', value: 35 }] },
      { label: 'Take a stub', result: 'It fits in your hand like it was made there.', effects: [{ type: 'relic' }] },
    ],
  },
  {
    id: 'the-stone-garden', name: 'The Stone Garden', kind: 'event',
    text: 'A garden where everything is stone except one flower, and the flower is watching you.',
    choices: [
      { label: 'Pick it', result: 'It comes up easily. The root is longer than you expected.', effects: [{ type: 'heal', value: 20 }, { type: 'burden', value: 2 }] },
      { label: 'Water it', result: 'You have nothing to water it with. You use what you have.', effects: [{ type: 'hp', value: -6 }, { type: 'card' }] },
      { label: 'Sit with it', result: 'You sit a long time. The stone is patient. You are learning.', effects: [{ type: 'heal', value: 8 }, { type: 'gold', value: 10 }] },
    ],
  },
  {
    id: 'the-mirror-ward', name: 'The Mirror Ward', kind: 'event',
    text: 'A ward of mirrors, each showing you a little further along the descent. In the last one, you are already turning around.',
    choices: [
      { label: 'Break the last mirror', result: 'Glass everywhere. The you in it is gone, and something of it stays.', effects: [{ type: 'hp', value: -12 }, { type: 'relic' }] },
      { label: 'Follow the reflections', result: 'You take the long way. It is shorter.', effects: [{ type: 'gold', value: 20 }, { type: 'heal', value: 5 }] },
      { label: 'Look away', result: 'You pass through. The mirrors turn to follow.', effects: [] },
    ],
  },
  {
    id: 'the-chained-door', name: 'The Chained Door', kind: 'event',
    text: 'A door bound in chain. Behind it, someone is whispering numbers, and the numbers are getting smaller.',
    choices: [
      { label: 'Break the chain', result: 'The door gives. The whispering stops, disappointed.', effects: [{ type: 'combat', value: 'elite' }] },
      { label: 'Listen', result: 'You learn the sequence. It will be useful.', effects: [{ type: 'cardUpgrade' }, { type: 'burden', value: 1 }] },
      { label: 'Knock politely', result: 'The whispering pauses, then resumes, slightly annoyed.', effects: [{ type: 'gold', value: 30 }] },
    ],
  },
  {
    id: 'the-ossuary-fair', name: 'The Ossuary Fair', kind: 'event',
    text: 'Stalls of bones arranged by size, by age, by the sound they make when struck. A sign reads: ALL SALES FINAL, ALL STOCK FINAL.',
    choices: [
      { label: 'Trade a card', result: 'You put one down. You pick one up. Neither of you look at it.', effects: [{ type: 'cardSwap' }] },
      { label: 'Sell a bone', result: 'You did not know you had a spare.', effects: [{ type: 'gold', value: 45 }, { type: 'hp', value: -3 }] },
      { label: 'Buy the sign', result: 'It is heavier than it looks. Everything here is.', effects: [{ type: 'gold', value: -15 }, { type: 'relic' }] },
    ],
  },
  {
    id: 'the-last-confession', name: 'The Last Confession', kind: 'event',
    text: 'A confessional with no priest and no door. The grille is warm. Someone is waiting on the other side, and has been for a while.',
    choices: [
      { label: 'Confess', result: 'You say it all. Something on the other side says: I know.', effects: [{ type: 'hp', value: 15 }, { type: 'burden', value: -2 }] },
      { label: 'Ask for absolution', result: 'The grille goes cold. You are absolved of something you have not done yet.', effects: [{ type: 'cardRemove' }, { type: 'curse' }] },
      { label: 'Say nothing', result: 'You sit in silence. It is the longest sentence you have ever spoken.', effects: [{ type: 'gold', value: 25 }, { type: 'heal', value: 5 }] },
    ],
  },
  {
    id: 'the-drowned-stair', name: 'The Drowned Stair', kind: 'event',
    text: 'A stair going down into black water. Bubbles rise from it in a rhythm too regular to be air.',
    choices: [
      { label: 'Descend', result: 'The water is cold and then it is not. You come up somewhere else.', effects: [{ type: 'hp', value: -15 }, { type: 'card' }, { type: 'gold', value: 30 }] },
      { label: 'Skim the surface', result: 'Your hand closes on something that closes back.', effects: [{ type: 'relic' }, { type: 'hp', value: -5 }] },
      { label: 'Turn back', result: 'The bubbles follow you for a while.', effects: [] },
    ],
  },

  // ---- shops (4)
  {
    id: 'the-reliquary', name: 'The Reliquary', kind: 'shop',
    text: 'A counter of velvet, a keeper with no face, and a scale where the coin goes. Everything here is priced in weight.',
    choices: [],
  },
  {
    id: 'the-wax-vendor', name: 'The Wax Vendor', kind: 'shop',
    text: 'Candles in the shape of everything you have lost. The vendor smiles with the wrong half of her mouth.',
    choices: [],
  },
  {
    id: 'the-bone-broker', name: 'The Bone Broker', kind: 'shop',
    text: 'He deals in what is left after the mausoleum is done with a person. He has excellent stock today.',
    choices: [],
  },
  {
    id: 'the-coin-counter', name: 'The Coin Counter', kind: 'shop',
    text: 'A long table, a small man, and an abacus with beads made of knuckles. He does not look up.',
    choices: [],
  },

  // ---- rests (4)
  {
    id: 'the-weighing-rest', name: 'The Weighing Rest', kind: 'rest',
    text: 'A bench under a hanging stone. It is the only warm place in the mausoleum.',
    choices: [],
  },
  {
    id: 'the-warm-niche', name: 'The Warm Niche', kind: 'rest',
    text: 'A niche just your size. The wall behind it has been shaped by something that knew you were coming.',
    choices: [],
  },
  {
    id: 'the-quiet-ledge', name: 'The Quiet Ledge', kind: 'rest',
    text: 'A ledge over nothing. The nothing is warm, and hums.',
    choices: [],
  },
  {
    id: 'the-last-candle', name: 'The Last Candle', kind: 'rest',
    text: 'One candle, almost done. You could sleep here. You could also do something else.',
    choices: [],
  },

  // ---- encounters (6) -- the named halls that open combat
  {
    id: 'the-vigil-hall', name: 'The Vigil Hall', kind: 'battle',
    text: 'Hooded shapes keep watch over an empty tomb. They turn when you enter.',
    choices: [],
  },
  {
    id: 'the-weighted-chapel', name: 'The Weighted Chapel', kind: 'battle',
    text: 'Something large is praying at the altar, and its prayer is your name.',
    choices: [],
  },
  {
    id: 'the-ossuary-stacks', name: 'The Ossuary Stacks', kind: 'battle',
    text: 'Shelves of the sorted dead, and one shelf that is not sorted yet.',
    choices: [],
  },
  {
    id: 'the-clock-room', name: 'The Clock Room', kind: 'battle',
    text: 'A hundred clocks, all wrong, all ticking in the direction of the floor above.',
    choices: [],
  },
  {
    id: 'the-salt-cell', name: 'The Salt Cell', kind: 'battle',
    text: 'Salt is piled to the ceiling. Something underneath it is still moving.',
    choices: [],
  },
  {
    id: 'the-bell-loft', name: 'The Bell Loft', kind: 'battle',
    text: 'The bell has no rope and the loft has no floor. Neither has noticed you yet.',
    choices: [],
  },

  // ---- more rests (2)
  {
    id: 'the-cracked-font', name: 'The Cracked Font', kind: 'rest',
    text: 'A font of black water, cracked down one side. The water is warm and does not ripple.',
    choices: [],
  },
  {
    id: 'the-mourners-bench', name: "The Mourners' Bench", kind: 'rest',
    text: 'A long bench worn smooth by people who sat and did not leave.',
    choices: [],
  },

  // ---- more events (4)
  {
    id: 'the-price-list', name: 'The Price List', kind: 'event',
    text: 'A chalkboard lists what things cost: a name, 20 gold. A memory, 40. A year, 90. The chalk is still warm.',
    choices: [
      { label: 'Sell a memory', result: 'You cannot remember which one. Your purse is heavier.', effects: [{ type: 'gold', value: 40 }, { type: 'hp', value: -3 }] },
      { label: 'Sell a year', result: 'Something behind your eyes gets quieter.', effects: [{ type: 'gold', value: 90 }, { type: 'burden', value: 2 }] },
      { label: 'Wipe the board', result: 'The chalk dust settles on your hands like snow.', effects: [{ type: 'gold', value: 10 }] },
    ],
  },
  {
    id: 'the-bone-garden', name: 'The Bone Garden', kind: 'event',
    text: 'Long bones stand in rows like reeds, each one tied with a ribbon. A gardener waters them with something dark.',
    choices: [
      { label: 'Take a cutting', result: 'It roots in your deck before you can put it down.', effects: [{ type: 'card', value: 'random' }] },
      { label: 'Help water', result: 'The gardener nods. You feel the weight of the watering can long after you set it down.', effects: [{ type: 'burden', value: 1 }, { type: 'relic' }] },
      { label: 'Tie a ribbon', result: 'You leave something of yours behind, neatly.', effects: [{ type: 'hp', value: 8 }] },
    ],
  },
  {
    id: 'the-mirror-queue', name: 'The Mirror Queue', kind: 'event',
    text: 'A line of people waits at a tall mirror. Each one steps forward, looks, and is not there afterward. The line is short.',
    choices: [
      { label: 'Join the line', result: 'The mirror shows you carrying something you did not have before.', effects: [{ type: 'relic' }, { type: 'hp', value: -6 }] },
      { label: 'Skip the queue', result: 'You take a shortcut through the mirror. It takes a shortcut through you.', effects: [{ type: 'gold', value: 35 }, { type: 'burden', value: 1 }] },
      { label: 'Leave', result: 'The line shuffles forward without you.', effects: [{ type: 'heal', value: 5 }] },
    ],
  },
  {
    id: 'the-open-grave', name: 'The Open Grave', kind: 'event',
    text: 'A grave stands open, neatly dug, with a small table beside it: a cup, a comb, a folded card. A card that is already yours.',
    choices: [
      { label: 'Climb in', result: 'The soil is warm. When you climb out, something is lighter.', effects: [{ type: 'burden', value: -2 }, { type: 'heal', value: 8 }] },
      { label: 'Take the card', result: 'It is one of yours, improved by being buried.', effects: [{ type: 'cardUpgrade' }] },
      { label: 'Fill it in', result: 'You spend a while with the shovel. Nobody thanks you.', effects: [{ type: 'gold', value: 30 }] },
    ],
  },
];

export const CHAMBER_BY_ID = new Map(CHAMBERS.map((chamber) => [chamber.id, chamber]));

export function chambersByKind(kind) {
  return CHAMBERS.filter((chamber) => chamber.kind === kind);
}

export function chamberById(id) {
  return CHAMBER_BY_ID.get(id);
}
