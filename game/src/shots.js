// Staged scenes for the screenshots: `?shot=map`, `combat`, `boss`, `end`. Each one builds
// a real run (same code as play), advances it to the wanted moment and returns the screen
// state. The scenes are deterministic for a given seed so a screenshot can be repeated.

import { createRun, enterNode, startCombat, finishCombat, buildRewards, addRelic, addCard } from './run.js';
import { makeCard } from './cards.js';
import { pushLog } from './combat.js';

function advanceToFloor(run, floor) {
  let guard = 0;
  while (run.floor < floor && guard < 400) {
    guard += 1;
    const options = run.reachable.map((id) => run.map.nodes.get(id)).filter(Boolean);
    if (!options.length) break;
    const next = options.find((node) => node.type === 'rest') || options.find((node) => node.type !== 'elite') || options[0];
    const result = enterNode(run, next.id);
    if (result.screen === 'combat') {
      // resolve the fight instantly: the player wins with a few points of damage taken
      const combat = run.combat;
      for (const enemy of combat.enemies) {
        enemy.hp = 0;
        enemy.dead = true;
      }
      combat.over = true;
      combat.won = true;
      run.hp = Math.max(12, run.hp - 6);
      finishCombat(run);
      run.reward = null;
    }
    run.floor = Math.max(run.floor, next.floor);
  }
}

function giveStarterDeck(run) {
  for (const id of ['graveblow', 'flagellant', 'star-chart', 'comet-tail', 'bone-lattice', 'ichor', 'plumb-line', 'martyrdom']) {
    addCard(run, makeCard(id, false, `shot-${id}`));
  }
  for (const id of ['cracked-lens', 'grave-candle', 'black-rosary']) addRelic(run, id);
}

export function buildShot(name, seed = 42) {
  const run = createRun(seed);
  if (name === 'map') {
    advanceToFloor(run, 10);
    giveStarterDeck(run);
    run.floorsVisited = 10;
    return { screen: 'map', run };
  }
  if (name === 'combat') {
    advanceToFloor(run, 5);
    giveStarterDeck(run);
    const node = run.reachable.map((id) => run.map.nodes.get(id)).find((entry) => entry && entry.type === 'battle') || { id: 'combat', type: 'battle', floor: 5 };
    startCombat(run, ['bone-picker', 'grave-moth', 'ledger-imp'], 'battle');
    run.floor = 5;
    run.currentNodeId = node.id;
    return { screen: 'combat', run };
  }
  if (name === 'cover') {
    // the cover: a real, bright, dense mid-fight, staged with the same code the game runs
    advanceToFloor(run, 12);
    giveStarterDeck(run);
    for (const id of ['marble-heart', 'star-spindle', 'penitent-band', 'cracked-lens', 'grave-candle', 'black-rosary', 'plumb-bob']) addRelic(run, id);
    run.floor = 12;
    startCombat(run, ['bone-picker', 'grave-moth', 'ledger-imp'], 'battle');
    const combat = run.combat;
    combat.hand = [
      makeCard('graveblow', true, 'cover-1'),
      makeCard('flagellant', true, 'cover-2'),
      makeCard('comet-tail', false, 'cover-3'),
      makeCard('bone-lattice', false, 'cover-4'),
      makeCard('ichor', true, 'cover-5'),
      makeCard('plumb-line', false, 'cover-6'),
    ];
    combat.player.energy = 2;
    combat.chain = 3;
    combat.player.burden = 4;
    combat.player.block = 18;
    combat.player.statuses.resolve = 2;
    combat.player.hp = Math.max(30, run.maxHp - 14);
    combat.enemies[0].hp = Math.max(4, Math.round(combat.enemies[0].maxHp * 0.45));
    combat.enemies[1].hp = Math.max(4, Math.round(combat.enemies[1].maxHp * 0.7));
    combat.enemies[2].hp = Math.max(4, Math.round(combat.enemies[2].maxHp * 0.35));
    for (const enemy of combat.enemies) enemy.statuses.exposed = 1;
    combat.enemies[0].statuses.mire = 2;
    combat.enemies[1].statuses.weak = 1;
    combat.enemies[2].statuses.vulnerable = 1;
    combat.player.statuses.regen = 2;
    combat.player.powers.extraDraw = 1;
    run.potions = ['salve', 'oil', 'tonic'];
    pushLog(combat, 'CHAIN 3: +1 Energy.');
    pushLog(combat, 'Graveblow strikes for 11.');
    pushLog(combat, 'Bone Lattice grants 8 Block.');
    pushLog(combat, 'Mire settles on the Bone Picker (2).');
    pushLog(combat, 'The Ledger Imp flinches, vulnerable.');
    // a card is held up, so the exact preview line and the per-enemy chips are on the cover too
    return { screen: 'combat', run, light: 0.24, selectedCard: 2 };
  }
  if (name === 'boss') {
    // a live boss fight, staged with the same code the game runs: a full hand, real energy,
    // a chain mid-payoff, Burden under the crush line, and the plan line reading the real intents
    advanceToFloor(run, 23);
    giveStarterDeck(run);
    for (const id of ['cracked-lens', 'grave-candle', 'black-rosary']) addRelic(run, id);
    run.floor = 24;
    startCombat(run, ['the-weight'], 'boss');
    const combat = run.combat;
    combat.enemies[0].hp = 214;
    combat.enemies[0].statuses.mire = 2;
    combat.enemies[0].statuses.exposed = 1;
    combat.hand = [
      makeCard('graveblow', true, 'boss-1'),
      makeCard('comet-tail', true, 'boss-2'),
      makeCard('bone-lattice', false, 'boss-3'),
      makeCard('flagellant', false, 'boss-4'),
      makeCard('plumb-line', true, 'boss-5'),
    ];
    combat.player.energy = 4;
    combat.player.energyGained = 1;
    combat.chain = 2;
    combat.player.burden = 7;
    combat.player.block = 12;
    combat.player.statuses.resolve = 2;
    combat.player.hp = Math.max(20, Math.round(run.maxHp * 0.55));
    run.potions = ['salve', 'oil'];
    run.relics = run.relics.slice(0, 8);
    pushLog(combat, 'THE WEIGHT turns its gaze.');
    pushLog(combat, 'CHAIN 2: the third card pays +1 Energy.');
    pushLog(combat, 'Mire settles on the scale (2).');
    pushLog(combat, 'Bone Lattice grants 8 Block.');
    return { screen: 'combat', run, boss: true, light: 0.2, selectedCard: 1 };
  }
  if (name === 'fork') {
    // a real fork, priced by the same code the map uses: walk half the descent first so
    // earlier forks have already sealed roads, then stop on a room with two roads up
    advanceToFloor(run, 11);
    let guard = 0;
    const distinct = () => {
      const types = run.reachable.map((id) => run.map.nodes.get(id).type);
      return new Set(types).size === types.length;
    };
    while ((run.reachable.length < 2 || !distinct()) && guard < 40) {
      guard += 1;
      const options = run.reachable.map((id) => run.map.nodes.get(id)).filter(Boolean);
      if (!options.length) break;
      const next = options.find((node) => node.type === 'rest') || options[0];
      const result = enterNode(run, next.id);
      if (result.screen === 'combat') {
        const combat = run.combat;
        for (const enemy of combat.enemies) {
          enemy.hp = 0;
          enemy.dead = true;
        }
        combat.over = true;
        combat.won = true;
        run.hp = Math.max(12, run.hp - 4);
        finishCombat(run);
        run.reward = null;
      }
    }
    giveStarterDeck(run);
    return { screen: 'map', run };
  }
  if (name === 'end') {
    advanceToFloor(run, 23);
    giveStarterDeck(run);
    run.won = true;
    run.floor = 24;
    run.hp = 38;
    run.gold = 214;
    run.stats.kills = 31;
    run.stats.elites = 4;
    run.stats.bosses = 1;
    run.stats.cardsPlayed = 214;
    run.stats.damageDealt = 1873;
    run.stats.floors = 24;
    // a ledger that balances: 99 to start, 655 earned, 540 spent, 214 left
    run.stats.goldEarned = 655;
    run.stats.goldSpent = 540;
    run.stats.hpHealed = 96;
    run.stats.hpLost = 128;
    return { screen: 'victory', run };
  }
  return { screen: 'title', run };
}
