// The 40 relics of MAUSOLEUM OF WEIGHT. A relic is a passive: the run and combat code
// ask `hasRelic(id)` at the few moments a relic changes, and `relics` lists them all for
// the codex. Rarities: starter, common, uncommon, rare, boss.

export const RELICS = [
  { id: 'plumb-bob', name: 'Plumb Bob', rarity: 'starter', text: 'At the start of combat, shed 2 Burden.', flavor: 'A brass weight on a waxed thread. It always points down, even when you do not.' },
  { id: 'iron-thimble', name: 'Iron Thimble', rarity: 'common', text: 'Gain 4 Block at the start of combat.', flavor: 'Worn by every hand that ever stitched a shroud.' },
  { id: 'cracked-lens', name: 'Cracked Lens', rarity: 'common', text: 'Start each combat with 1 Resolve.', flavor: 'Through it, the stars look doubled and honest.' },
  { id: 'grave-candle', name: 'Grave Candle', rarity: 'common', text: 'Heal 3 HP after each combat.', flavor: 'It burns without consuming itself. The mausoleum does not approve.' },
  { id: 'bone-dice', name: 'Bone Dice', rarity: 'common', text: 'Gain 15 gold after each combat.', flavor: 'Faces: six, six, six, skull.' },
  { id: 'sallow-coin', name: 'Sallow Coin', rarity: 'common', text: 'Shop prices are 15% lower.', flavor: 'Stamped with a king whose face was never finished.' },
  { id: 'marble-heart', name: 'Marble Heart', rarity: 'common', text: 'Raise max HP by 8 when picked up.', flavor: 'It does not beat. It settles.' },
  { id: 'ash-bag', name: 'Ash Bag', rarity: 'common', text: 'At the start of combat, apply 1 Mire to all enemies.', flavor: 'A pouch of the polite dead.' },
  { id: 'tally-string', name: 'Tally String', rarity: 'common', text: 'Gain 1 extra Energy on the first turn of each combat.', flavor: 'Knotted once for every debt still open.' },
  { id: 'pale-mirror', name: 'Pale Mirror', rarity: 'common', text: 'Gain 5 Block at the start of combat.', flavor: 'It reflects the room, not you.' },
  { id: 'lead-weight', name: 'Lead Weight', rarity: 'uncommon', text: 'Your Burden caps at 15 instead of 12.', flavor: 'A small kindness from something heavy.' },
  { id: 'gilded-rib', name: 'Gilded Rib', rarity: 'uncommon', text: 'Card rewards offer 4 choices.', flavor: 'Riches have a skeleton too.' },
  { id: 'weeping-statue', name: 'Weeping Statue', rarity: 'uncommon', text: 'Heal 2 HP at the start of each combat.', flavor: 'Its tears are warm. Do not drink them.' },
  { id: 'ossuary-key', name: 'Ossuary Key', rarity: 'uncommon', text: 'Elites drop one extra reward.', flavor: 'Opens the door to the room you are already in.' },
  { id: 'black-rosary', name: 'Black Rosary', rarity: 'uncommon', text: 'Start each combat with 1 Ballast.', flavor: 'Fifty beads, fifty debts.' },
  { id: 'star-spindle', name: 'Star Spindle', rarity: 'uncommon', text: 'Draw 1 extra card on the first turn of each combat.', flavor: 'It spins thread from light.' },
  { id: 'penitent-band', name: 'Penitent Band', rarity: 'uncommon', text: 'The first attack you play each combat deals 4 more damage.', flavor: 'Iron, worn thin by kneeling.' },
  { id: 'grave-wax-seal', name: 'Grave Wax Seal', rarity: 'uncommon', text: 'Curses in your deck deal no damage to you.', flavor: 'Everything is official here.' },
  { id: 'hollow-tooth', name: 'Hollow Tooth', rarity: 'uncommon', text: 'At the start of combat, gain 2 Thorns.', flavor: 'Pulled from something that smiled.' },
  { id: 'moon-coin', name: 'Moon Coin', rarity: 'uncommon', text: 'Gain 1 extra Energy every third turn.', flavor: 'Spends itself only at night.' },
  { id: 'stone-ledger', name: 'Stone Ledger', rarity: 'uncommon', text: 'Rest sites heal 35% of max HP instead of 25%.', flavor: 'Every sin recorded, every margin blank.' },
  { id: 'charnel-bell', name: 'Charnel Bell', rarity: 'uncommon', text: 'When an enemy dies in combat, heal 3 HP.', flavor: 'It rings only for the ones who were already late.' },
  { id: 'astronomers-eye', name: "Astronomer's Eye", rarity: 'uncommon', text: 'Scry: the map shows the room type of the next floor up.', flavor: 'Glass, ground by patience.' },
  { id: 'pillar-stump', name: 'Pillar Stump', rarity: 'uncommon', text: 'Gain 8 gold whenever you shed Burden in combat.', flavor: 'The rest of the pillar is somewhere above you.' },
  { id: 'votive-wick', name: 'Votive Wick', rarity: 'uncommon', text: 'Your first card each combat costs 1 less.', flavor: 'A small flame with a large opinion of itself.' },
  { id: 'ossified-heart', name: 'Ossified Heart', rarity: 'uncommon', text: 'Raise max HP by 12 when picked up.', flavor: 'Stone is patient. Stone wins.' },
  { id: 'gravedigger-gloves', name: 'Gravedigger Gloves', rarity: 'uncommon', text: 'At the start of combat, draw 1 card.', flavor: 'Still smelling of the last occupant.' },
  { id: 'the-hearse', name: 'The Hearse', rarity: 'rare', text: 'Gain 1 Energy on every turn after the first.', flavor: 'It arrives before you do.' },
  { id: 'crown-of-dust', name: 'Crown of Dust', rarity: 'rare', text: 'Gain 2 Resolve at the start of each combat.', flavor: 'Passed down through kings who were mostly air.' },
  { id: 'the-great-plumb', name: 'The Great Plumb', rarity: 'rare', text: 'At the start of combat, shed 4 Burden.', flavor: 'It hangs from the roof of the world.' },
  { id: 'sanguine-psalter', name: 'Sanguine Psalter', rarity: 'rare', text: 'Whenever you heal, heal 2 more.', flavor: 'Written in a hand that bled on purpose.' },
  { id: 'null-lantern', name: 'Null Lantern', rarity: 'rare', text: 'Enemies start combat with 1 Wither.', flavor: 'It casts darkness in a neat cone.' },
  { id: 'iron-toe', name: 'Iron Toe', rarity: 'rare', text: 'Gain 1 Ballast at the start of each combat.', flavor: 'A relic of a relic.' },
  { id: 'the-long-thread', name: 'The Long Thread', rarity: 'rare', text: 'Start each combat with 8 Block.', flavor: 'It is still unspooling.' },
  { id: 'mourning-veil', name: 'Mourning Veil', rarity: 'rare', text: 'The first time you would drop below 1 HP each combat, set HP to 1.', flavor: 'Worn by someone who did not stay dead.' },
  { id: 'starfall-shard', name: 'Starfall Shard', rarity: 'rare', text: 'At the start of combat, deal 6 damage to all enemies.', flavor: 'Cold enough to burn.' },
  { id: 'the-ossuary-crown', name: 'The Ossuary Crown', rarity: 'rare', text: 'Card rewards always include one rare.', flavor: 'Made of lessons.' },
  { id: 'burden-bell', name: 'Burden Bell', rarity: 'rare', text: 'Whenever you gain Burden in combat, gain 2 Block.', flavor: 'Heavy sounds so light.' },
  { id: 'marble-mantle', name: 'Marble Mantle', rarity: 'common', text: 'Gain 3 Block at the start of combat.', flavor: 'Cut for a body that never arrived.' },
  { id: 'widows-coin', name: "Widow's Coin", rarity: 'common', text: 'Gain 5 gold whenever an enemy dies in combat.', flavor: 'Paid out at every funeral, collected at every grave.' },
  { id: 'moth-cloak', name: 'Moth Cloak', rarity: 'common', text: 'Gain 2 Block at the start of each turn.', flavor: 'Holes where the wings were.' },
  { id: 'bone-pendulum', name: 'Bone Pendulum', rarity: 'common', text: 'Gain 1 Resolve at the start of each turn.', flavor: 'It swings between two ribs and never stops.' },
  { id: 'hollow-choir-seat', name: 'Hollow Choir Seat', rarity: 'common', text: 'Heal 2 HP after each combat.', flavor: 'Reserved. The reservation is old.' },
  { id: 'saint-of-salt', name: 'Saint of Salt', rarity: 'uncommon', text: 'Gain 1 Regen at the start of each turn.', flavor: 'Preserved, not saved.' },
  { id: 'cinder-goblet', name: 'Cinder Goblet', rarity: 'uncommon', text: 'Enemies gain 1 Mire at the start of your turn.', flavor: 'It holds the ash of a very small fire.' },
  { id: 'packed-earth', name: 'Packed Earth', rarity: 'uncommon', text: 'Start each combat with 1 Burden.', flavor: 'Someone was buried in a hurry.' },
  { id: 'reaper-ring', name: 'Reaper Ring', rarity: 'uncommon', text: 'Gain 1 Resolve whenever an enemy dies.', flavor: 'Fits a finger that is not yours.' },
  { id: 'angels-pin', name: "Angel's Pin", rarity: 'uncommon', text: 'Start each combat with 2 Resolve.', flavor: 'It holds something together that should not be.' },
  { id: 'widows-veil', name: "Widow's Veil", rarity: 'uncommon', text: 'Gain 1 Regen at the start of each combat.', flavor: 'Black lace, never lifted.' },
  { id: 'stone-mask', name: 'Stone Mask', rarity: 'uncommon', text: 'Enemies start combat with 1 Exposed.', flavor: 'It has your face. That is the trouble.' },
  { id: 'grave-conductor', name: 'Grave Conductor', rarity: 'rare', text: 'Enemies gain 1 Mire at the start of each turn.', flavor: 'He keeps time for a very long piece.' },
  { id: 'chorus-of-jaws', name: 'Chorus of Jaws', rarity: 'rare', text: 'Gain 1 Energy every fourth turn.', flavor: 'A hundred teeth, all singing the same note.' },
  { id: 'ashen-crown', name: 'Ashen Crown', rarity: 'rare', text: 'While your Burden is at CRUSH or more, gain 1 extra Energy.', flavor: 'It weighs nothing. That is the joke.' },
  { id: 'burning-glass', name: 'Burning Glass', rarity: 'rare', text: 'Gain 1 Resolve every third turn.', flavor: 'It concentrates the dark.' },
  { id: 'blood-ledger', name: 'Blood Ledger', rarity: 'rare', text: 'Whenever you take unblocked damage, gain 2 Block.', flavor: 'Every entry is written in the red margin.' },
  { id: 'wedding-band', name: 'Wedding Band', rarity: 'rare', text: 'The first time you take unblocked damage each combat, gain 2 Resolve.', flavor: 'Two names, worn to one.' },
  { id: 'cracked-hourglass', name: 'Cracked Hourglass', rarity: 'rare', text: 'Draw 1 extra card every fifth turn.', flavor: 'The sand is going the wrong way.' },
  { id: 'grave-iron', name: 'Grave Iron', rarity: 'common', text: 'Start each combat with 2 Thorns.', flavor: 'A fence rail that remembers being a sword.' },
  { id: 'map-of-graves', name: 'Map of Graves', rarity: 'common', text: 'Gain 10 gold when you enter a shop.', flavor: 'Every grave is drawn to scale. None are to scale.' },
  { id: 'last-rites', name: 'Last Rites', rarity: 'common', text: 'Heal 5 HP when you enter a rest site.', flavor: 'Said quickly, by someone late.' },
  { id: 'tallow-heart', name: 'Tallow Heart', rarity: 'uncommon', text: 'Raise max HP by 6 when picked up.', flavor: 'It burns low and slow.' },
  { id: 'ossuary-hymn', name: 'Ossuary Hymn', rarity: 'uncommon', text: 'Enemies start combat with 1 Weak.', flavor: 'They come in singing and leave quieter.' },
  { id: 'saint-of-lost-things', name: 'Saint of Lost Things', rarity: 'uncommon', text: 'Whenever you take a card reward, heal 3 HP.', flavor: 'She keeps a drawer of everything you dropped.' },
  { id: 'grave-tax', name: 'Grave Tax', rarity: 'uncommon', text: 'Shop prices are 10% lower.', flavor: 'Collected at the door, receipt optional.' },
  { id: 'silent-bell', name: 'Silent Bell', rarity: 'rare', text: 'Gain 4 Block whenever you shed Burden with a card.', flavor: 'It rang once and decided against it.' },
  { id: 'the-undertaker', name: 'The Undertaker', rarity: 'rare', text: 'Gain 4 gold each floor you climb.', flavor: 'Paid per stair.' },
  { id: 'the-weight-bearer', name: 'The Weight Bearer', rarity: 'boss', text: 'Gain 1 extra Energy every turn. Your Burden caps at 16.', flavor: 'It was carried before you. It will be carried after.' },
  { id: 'the-empty-throne', name: 'The Empty Throne', rarity: 'boss', text: 'Gain 2 Energy on the first turn of every combat. Draw 2 extra cards on the first turn.', flavor: 'Someone should sit. No one does.' },
];

export const RELIC_BY_ID = new Map(RELICS.map((relic) => [relic.id, relic]));

export function relicById(id) {
  return RELIC_BY_ID.get(id);
}

/** Relics a reward, shop or elite may offer: anything not already owned and not a boss relic. */
export function relicPool(ownedIds) {
  return RELICS.filter((relic) => relic.rarity !== 'starter' && relic.rarity !== 'boss' && !ownedIds.includes(relic.id));
}
