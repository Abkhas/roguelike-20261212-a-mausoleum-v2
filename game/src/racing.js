// The priced fork and the rival ghost.
//
// A fork is any room with more than one road up. Both branches are priced with the
// real code: the branch is entered on a copy of the run (same seed, same random
// stream, same relics) and the numbers printed are what that copy reports -- the
// exact encounter, the exact incoming line (damage = Block + Resolve + HP), the
// exact purse range. Choosing one branch seals the other: its node is struck on the
// map and its road is never entered.
//
// The rival is a named shade replaying the same mausoleum from the same seed with a
// greedy pilot, one room per room you have entered. It is a second run advanced by
// the same enterNode/settle code, so its floor and HP are real outcomes, not a
// scripted number.

import { createRun, enterNode, finishCombat, takeReward, resolveEvent, restAction, rewardGoldRange, mendAmount } from './run.js';
import { intentOf, cardCost, previewCard, playCard, endPlayerTurn, firstAlive } from './combat.js';
import { ROOM, MAP } from './config.js';

const RIVAL_NAMES = ['THE NINTH WIDOW', 'CANTOR OF ASH', 'THE QUIET BEGGAR', 'MOTHER OF ROPES', 'THE GRAVE CLERK'];

/** The rival's name, fixed by the seed so the same run always races the same shade. */
export function rivalName(run) {
  return RIVAL_NAMES[Math.abs(run.seed) % RIVAL_NAMES.length];
}

/** A run copy that shares nothing mutable: map, deck, relics, potions, purse and the stream. */
export function cloneRun(run) {
  const nodes = new Map();
  for (const [id, node] of run.map.nodes) nodes.set(id, { ...node, edges: node.edges.slice() });
  const copy = {
    ...run,
    random: run.random.clone(),
    map: { ...run.map, nodes, floors: run.map.floors.map((row) => row.map((node) => nodes.get(node.id))) },
    deck: run.deck.map((card) => ({ ...card })),
    relics: run.relics.slice(),
    potions: run.potions.slice(),
    reachable: run.reachable.slice(),
    stats: { ...run.stats },
    pending: (run.pending || []).slice(),
    sealed: (run.sealed || []).slice(),
    combat: null,
    reward: null,
    event: null,
    shop: null,
    rest: null,
    chamber: null,
  };
  return copy;
}

/**
 * Price one branch exactly: enter it on a copy and report what changed.
 * `incoming` is the exact first-turn line for the upcoming enemies.
 */
export function priceNode(run, node) {
  const clone = cloneRun(run);
  const before = { hp: clone.hp, gold: clone.gold, deck: clone.deck.length, relics: clone.relics.length };
  const result = enterNode(clone, node.id);
  const room = ROOM[node.type] || { name: node.type, short: node.type };
  const price = {
    id: node.id,
    floor: node.floor,
    type: node.type,
    room: room.name,
    short: room.short,
    screen: result ? result.screen : 'map',
    hp: clone.hp - before.hp,
    gold: clone.gold - before.gold,
    deckBefore: before.deck,
    deckAfter: clone.deck.length,
    relicsAfter: clone.relics.length,
    encounter: '',
    enemyHp: 0,
    incoming: null,
    spoils: null,
    note: '',
    mend: 0,
  };
  if (clone.combat) {
    const combat = clone.combat;
    price.encounter = combat.enemies.map((enemy) => `${enemy.name.toUpperCase()} ${enemy.hp}`).join(' · ');
    price.enemyHp = combat.enemies.reduce((sum, enemy) => sum + enemy.hp, 0);
    const incoming = { total: 0, net: 0, blocked: 0, soaked: 0, hp: combat.player.hp };
    for (const enemy of combat.enemies) {
      const intent = intentOf(enemy, combat);
      if (intent.kind !== 'attack') continue;
      incoming.total += intent.total;
      incoming.net += intent.net;
      incoming.blocked += intent.blocked;
      incoming.soaked += intent.soaked;
    }
    price.incoming = incoming;
    const kind = node.type === 'elite' ? 'elite' : node.type === 'boss' ? 'boss' : 'battle';
    const [goldLo, goldHi] = rewardGoldRange(clone, kind);
    price.spoils = { goldLo, goldHi, cards: kind === 'boss' ? 1 : 3, kind };
  } else if (result && result.screen === 'rest') {
    price.mend = mendAmount(clone);
    price.note = `MEND UP TO ${price.mend} HP · OR UPGRADE / REMOVE`;
  } else if (result && result.screen === 'shop') {
    const shop = clone.shop || { cards: [], relics: [], potions: [], removal: null };
    const wares = shop.cards.length + shop.relics.length + shop.potions.length + (shop.removal ? 1 : 0);
    price.note = `SHOP · ${wares} WARES · YOU CARRY ${clone.gold}G`;
  } else if (result && result.screen === 'event') {
    const choices = clone.event && clone.event.chamber ? clone.event.chamber.choices.length : 0;
    price.note = `UNKNOWN RITE · ${choices} CHOICES · NO PRICE UNTIL ONE IS CHOSEN`;
  }
  if (price.hp !== 0) price.note = `${price.hp > 0 ? '+' : ''}${price.hp} HP ON ENTRY${price.note ? ` · ${price.note}` : ''}`;
  return price;
}

/** Count of rooms entered so far: the number of moves the ghost has to match. */
export function movesMade(run) {
  let moves = 0;
  for (const node of run.map.nodes.values()) if (node.visited) moves += 1;
  return moves;
}

function chooseRoute(ghost, options) {
  const hurt = ghost.hp < ghost.maxHp * 0.65;
  if (hurt) {
    const rest = options.find((node) => node.type === 'rest');
    if (rest) return rest;
  }
  const battle = options.find((node) => node.type === 'battle');
  if (battle && ghost.hp > ghost.maxHp * 0.35) return battle;
  const event = options.find((node) => node.type === 'event');
  if (event) return event;
  const shop = options.find((node) => node.type === 'shop');
  if (shop) return shop;
  return options[0];
}

/** Play the open fight with a greedy pilot. Returns true when the fight is won. */
function pilotFight(run) {
  const combat = run.combat;
  let turns = 0;
  while (!combat.over && turns < 30) {
    let guard = 0;
    while (!combat.over && guard < 16) {
      guard += 1;
      let best = -1;
      let bestScore = -Infinity;
      for (let index = 0; index < combat.hand.length; index += 1) {
        const card = combat.hand[index];
        if (card.type === 'curse' || cardCost(combat, card) > combat.player.energy) continue;
        const target = firstAlive(combat);
        const preview = previewCard(combat, card, target);
        const score = preview.dmg * 2 + preview.block * 1.2 + preview.draw * 3 + preview.energy * 4 + preview.hp * 2 - Math.max(0, preview.burden) * 1.5;
        if (score > bestScore) {
          bestScore = score;
          best = index;
        }
      }
      if (best < 0) break;
      playCard(combat, best, firstAlive(combat));
    }
    if (combat.over) break;
    endPlayerTurn(combat);
    turns += 1;
  }
  if (combat.won) {
    finishCombat(run);
    // the ghost takes the same spoils a player would: gold, the first card, the relic
    const reward = run.reward;
    if (reward) {
      takeReward(run, reward, 'gold');
      if (reward.cards.length) takeReward(run, reward, { card: reward.cards[0] });
      if (reward.relics.length) takeReward(run, reward, 'relic');
      run.reward = null;
    }
    return true;
  }
  return false;
}

function computeGhost(run) {
  const moves = movesMade(run);
  const ghost = createRun(run.seed);
  let floor = 0;
  let dead = false;
  let won = false;
  for (let i = 0; i < moves; i += 1) {
    const options = ghost.reachable.map((id) => ghost.map.nodes.get(id)).filter(Boolean);
    if (!options.length) break;
    const pick = chooseRoute(ghost, options);
    const result = enterNode(ghost, pick.id);
    floor = pick.floor;
    if (result && result.screen === 'combat') {
      if (!pilotFight(ghost)) {
        dead = true;
        break;
      }
    } else if (result && result.screen === 'rest') {
      restAction(ghost, ghost.hp < ghost.maxHp * 0.7 ? 'heal' : 'upgrade');
    } else if (result && result.screen === 'event' && ghost.event) {
      const choices = ghost.event.chamber.choices;
      let index = choices.findIndex((choice) => !choice.effects.some((effect) => effect.type === 'combat'));
      if (index < 0) index = 0;
      resolveEvent(ghost, index);
      if (ghost.combat) pilotFight(ghost);
      if (ghost.hp <= 0) {
        dead = true;
        break;
      }
    }
    if (ghost.won) {
      won = true;
      break;
    }
  }
  return { name: rivalName(run), moves, floor, hp: Math.max(0, ghost.hp), maxHp: ghost.maxHp, deck: ghost.deck.length, relics: ghost.relics.length, dead, won };
}

/** The rival's exact position, cached per number of moves so the map never recomputes a fight per frame. */
export function rivalGhost(run) {
  const key = `${movesMade(run)}:${run.sealed ? run.sealed.length : 0}`;
  if (!run._ghost || run._ghost.key !== key) run._ghost = { key, ...computeGhost(run) };
  return run._ghost;
}

/** The fork's two priced branches for the map screen, cached per map state. */
export function forkPrices(run) {
  const ids = run.reachable.slice(0, 2);
  const key = `${run.floor}|${ids.join(',')}|${run.hp}|${run.gold}|${run.deck.length}|${run.relics.length}|${run.sealed ? run.sealed.length : 0}`;
  if (!run._fork || run._fork.key !== key) {
    run._fork = { key, prices: ids.map((id) => run.map.nodes.get(id)).filter(Boolean).map((node) => priceNode(run, node)) };
  }
  return run._fork.prices;
}

/** One short line per branch for the band header: the name, then the exact price. */
export function priceLine(price, side) {
  const head = `${side} · ${price.short} · F${price.floor}`;
  if (price.incoming) {
    const incoming = price.incoming.total > 0 ? `IN ${price.incoming.total} = BLK ${price.incoming.blocked}${price.incoming.soaked > 0 ? ` + RES ${price.incoming.soaked}` : ''} + HP ${price.incoming.net} · ${price.incoming.hp} → ${Math.max(0, price.incoming.hp - price.incoming.net)} HP` : 'NO INCOMING ATTACK';
    return `${head} · ${price.encounter} · ${incoming}`;
  }
  return `${head} · ${price.note}`;
}
