// Staged scenes for the screenshots: `?shot=map`, `combat`, `boss`, `end`. Each one builds
// a real run (same code as play), advances it to the wanted moment and returns the screen
// state. The scenes are deterministic for a given seed so a screenshot can be repeated.

import { createRun, enterNode, startCombat, finishCombat, buildRewards, addRelic, addCard, encounterFor } from './run.js';
import { makeCard } from './cards.js';
import { pushLog, playCard, firstAlive } from './combat.js';
import { forkPrices } from './racing.js';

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
    combat.echoGate = 2;
    combat.echoes = 1;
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
  if (name === 'fork' || name === 'cover') {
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
    if (name === 'cover') {
      // the cover leads with the live turn: price the fork with the real code, take one branch,
      // then stage the hand and energy the fight opened on. The priced fork rides along as a
      // secondary strip, so one frame holds the choice and the fight it became.
      for (const id of ['marble-heart', 'star-spindle', 'penitent-band', 'plumb-bob']) addRelic(run, id);
      run.potions = ['salve', 'oil'];
      const prices = forkPrices(run);
      const options = run.reachable.map((id) => run.map.nodes.get(id)).filter(Boolean);
      const taken = options.find((node) => node.type === 'battle') || options.find((node) => node.type === 'hall') || options.find((node) => node.type === 'elite') || options[0];
      enterNode(run, taken.id);
      if (!run.combat) startCombat(run, encounterFor(run, taken), 'battle');
      const combat = run.combat;
      combat.hand = [
        makeCard('graveblow', true, 'cover-1'),
        makeCard('comet-tail', true, 'cover-2'),
        makeCard('bone-lattice', false, 'cover-3'),
        makeCard('flagellant', false, 'cover-4'),
        makeCard('star-chart', false, 'cover-5'),
        makeCard('plumb-line', true, 'cover-6'),
        makeCard('ichor', false, 'cover-7'),
      ];
      combat.player.energy = 4;
      combat.player.block = 6;
      combat.player.burden = 2;
      combat.player.statuses.resolve = 1;
      // the live turn: three real plays through the engine, so the chain, the Echo Gate
      // and the energy left are the fight's own numbers, not staged ones
      for (let i = 0; i < 3 && !combat.over; i += 1) playCard(combat, 0, firstAlive(combat));
      return {
        screen: 'combat',
        run,
        light: 0.34,
        selectedCard: 0,
        forkStrip: prices.length === 2 ? { prices, sealed: (run.sealed || []).length } : null,
      };
    }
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
