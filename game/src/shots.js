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
  if (name === 'boss' || name === 'cover') {
    advanceToFloor(run, 23);
    giveStarterDeck(run);
    run.floor = 24;
    startCombat(run, ['the-weight'], 'boss');
    const combat = run.combat;
    combat.enemies[0].hp = 214;
    combat.enemies[0].statuses.mire = 2;
    combat.enemies[0].statuses.exposed = 1;
    combat.player.burden = 7;
    combat.player.block = 12;
    combat.player.statuses.resolve = 2;
    combat.player.hp = Math.max(20, Math.round(run.maxHp * 0.55));
    run.potions = ['salve', 'oil'];
    pushLog(combat, 'THE WEIGHT turns its gaze.');
    pushLog(combat, 'Mire settles on the scale (2).');
    pushLog(combat, 'Graveblow strikes for 9.');
    return { screen: 'combat', run, boss: true };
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
