// A run: the player's persistent state across the mausoleum (HP, gold, deck, relics,
// potions), the map, where they are on it, and the transitions between screens. Combat is
// built from the run; rewards, shops, rests and chamber events edit the run and return to
// the map. The run ends at the boss or when HP reaches 0.

import { RUN, MAP, COMBAT } from './config.js';
import { createRandom } from './rng.js';
import { makeCard, cardPool, rewardRarity } from './cards.js';
import { RELICS, relicById, relicPool } from './relics.js';
import { enemiesByTier, enemyById } from './enemies.js';
import { chambersByKind } from './chambers.js';
import { generateMap } from './mapgen.js';
import { createCombat, startPlayerTurn } from './combat.js';

let uidCounter = 0;
const nextUid = (id) => `${id}#${(uidCounter += 1)}`;

export function createRun(seed) {
  const random = createRandom(seed);
  const map = generateMap(random);
  const run = {
    seed,
    random,
    floor: 0,
    currentNodeId: null,
    reachable: map.floors[0].map((node) => node.id),
    sealed: [],
    map,
    hp: RUN.maxHp,
    maxHp: RUN.maxHp,
    gold: RUN.gold,
    startGold: RUN.gold,
    deck: RUN.startingDeck.map((id) => makeCard(id, false, nextUid(id))),
    relics: [RUN.startingRelic],
    potions: [],
    ascension: 0,
    stats: { kills: 0, elites: 0, bosses: 0, cardsPlayed: 0, floors: 0, damageDealt: 0, goldEarned: 0, goldSpent: 0, hpHealed: 0, hpLost: 0 },
    pending: [],
    reward: null,
    shop: null,
    event: null,
    rest: null,
    combat: null,
    chamber: null,
    over: false,
    won: false,
    log: [],
  };
  return run;
}

// ---------------------------------------------------------------- helpers

export function hasRelic(run, id) {
  return run.relics.includes(id);
}

export function addRelic(run, id) {
  if (!id) return null;
  if (run.relics.includes(id)) return null;
  run.relics.push(id);
  const relic = relicById(id);
  if (relic && relic.id === 'marble-heart') {
    run.maxHp += 8;
    run.hp += 8;
  }
  if (relic && relic.id === 'ossified-heart') {
    run.maxHp += 12;
    run.hp += 12;
  }
  if (relic && relic.id === 'tallow-heart') {
    run.maxHp += 6;
    run.hp += 6;
  }
  return relic;
}

export function addCard(run, card) {
  run.deck.push(card);
}

export function removeCard(run, uid) {
  const index = run.deck.findIndex((card) => card.uid === uid);
  if (index < 0) return null;
  const [card] = run.deck.splice(index, 1);
  return card;
}

export function upgradeCard(run, uid) {
  const card = run.deck.find((entry) => entry.uid === uid);
  if (!card || card.upgraded) return null;
  const upgraded = makeCard(card.id, true, card.uid);
  Object.assign(card, upgraded);
  return card;
}

function healRaw(run, amount) {
  const before = run.hp;
  run.hp = Math.min(run.maxHp, run.hp + amount);
  run.stats.hpHealed += run.hp - before;
}

export function heal(run, amount) {
  healRaw(run, amount + (hasRelic(run, 'sanguine-psalter') ? 2 : 0));
}

/** The exact HP a Mend restores right now: relics and the HP cap included. */
export function mendAmount(run) {
  const pct = hasRelic(run, 'stone-ledger') ? 0.35 : 0.25;
  const amount = Math.round(run.maxHp * pct) + (hasRelic(run, 'sanguine-psalter') ? 2 : 0);
  return Math.min(amount, run.maxHp - run.hp);
}

export function randomCard(run, filter) {
  const pool = run.deck.filter(filter);
  return pool.length ? run.random.pick(pool) : null;
}

// ---------------------------------------------------------------- rewards

function cardReward(run, rarity) {
  const owned = new Set(run.deck.map((card) => card.id));
  const orders = run.relics.includes('gilded-rib') ? 4 : 3;
  const choices = [];
  const rarities = [rarity || rewardRarity(run.random)];
  if (hasRelic(run, 'the-ossuary-crown')) rarities.push('rare');
  while (rarities.length < orders) rarities.push(rewardRarity(run.random));
  for (const r of rarities) {
    let candidates = [];
    for (const order of ['penitent', 'astronomer', 'hollow', 'neutral']) {
      for (const card of cardPool(order, r)) {
        if (!owned.has(card.id) && !choices.find((entry) => entry.id === card.id)) candidates.push(card);
      }
    }
    if (candidates.length === 0) {
      for (const order of ['penitent', 'astronomer', 'hollow', 'neutral']) {
        for (const card of cardPool(order, 'common')) {
          if (!owned.has(card.id) && !choices.find((entry) => entry.id === card.id)) candidates.push(card);
        }
      }
    }
    if (candidates.length === 0) continue;
    const picked = run.random.pick(candidates);
    choices.push(makeCard(picked.id, false, nextUid(picked.id)));
  }
  return choices;
}

function relicReward(run) {
  const pool = relicPool(run.relics);
  if (!pool.length) return null;
  const rarity = run.random.weighted([
    { value: 'common', weight: 55 },
    { value: 'uncommon', weight: 35 },
    { value: 'rare', weight: 10 },
  ]);
  const matching = pool.filter((relic) => relic.rarity === rarity);
  const choice = (matching.length ? matching : pool)[run.random.int(0, (matching.length ? matching : pool).length - 1)];
  return choice;
}

/** The exact purse a won fight can pay, as bounds: the fork prints them before you choose. */
export function rewardGoldRange(run, kind) {
  let lo = 0;
  let hi = 0;
  if (kind === 'battle') {
    lo = 12 + run.floor;
    hi = 22 + run.floor;
  } else if (kind === 'elite') {
    lo = 28 + run.floor;
    hi = 40 + run.floor;
    if (hasRelic(run, 'ossuary-key')) {
      lo += 20;
      hi += 20;
    }
  } else if (kind === 'boss') {
    lo = 100;
    hi = 100;
  }
  return [lo, hi];
}

export function buildRewards(run, kind) {
  const reward = { gold: 0, cards: [], relics: [], potion: null, curse: null, taken: { gold: false, card: false, relic: false, potion: false } };
  const [goldLo, goldHi] = rewardGoldRange(run, kind);
  // only a fight with a purse draws: an empty range must not consume the stream
  if (goldHi > 0) reward.gold = kind === 'boss' ? goldHi : run.random.int(goldLo, goldHi);
  if (kind === 'battle') {
    reward.cards = cardReward(run);
    if (run.random.chance(0.25)) reward.relics.push(relicReward(run));
    if (run.random.chance(0.12)) reward.potion = run.random.pick(['tonic', 'salve', 'oil']);
  } else if (kind === 'elite') {
    reward.cards = cardReward(run);
    reward.relics.push(relicReward(run));
    if (run.random.chance(0.3)) reward.potion = run.random.pick(['tonic', 'salve', 'oil']);
  } else if (kind === 'boss') {
    reward.cards = cardReward(run, 'rare');
    reward.relics.push(run.relics.includes('the-weight-bearer') ? 'the-empty-throne' : 'the-weight-bearer');
    reward.potion = run.random.pick(['tonic', 'salve', 'oil']);
  }
  reward.cards = reward.cards.filter(Boolean);
  reward.relics = reward.relics.filter(Boolean);
  return reward;
}

export function takeReward(run, reward, choice) {
  if (choice === 'gold' && !reward.taken.gold) {
    reward.taken.gold = true;
    run.gold += reward.gold;
    run.stats.goldEarned += reward.gold;
  }
  if (choice === 'card' && !reward.taken.card && reward.cards.length) {
    reward.taken.card = true;
    run.deck.push(reward.cards[0]);
    reward.cards = [];
    if (hasRelic(run, 'saint-of-lost-things')) heal(run, 3);
  }
  if (choice === 'relic' && !reward.taken.relic && reward.relics.length) {
    reward.taken.relic = true;
    addRelic(run, reward.relics[0]);
    reward.relics = [];
  }
  if (choice === 'potion' && !reward.taken.potion && reward.potion && run.potions.length < RUN.potionSlots) {
    reward.taken.potion = true;
    run.potions.push(reward.potion);
    reward.potion = null;
  }
  if (typeof choice === 'object' && choice.card) {
    reward.taken.card = true;
    run.deck.push(choice.card);
    reward.cards = [];
    if (hasRelic(run, 'saint-of-lost-things')) heal(run, 3);
  }
  if (typeof choice === 'object' && choice.curse) {
    run.deck.push(makeCard(choice.curse, false, nextUid(choice.curse)));
  }
}

// ---------------------------------------------------------------- encounters

const ELITE_FLOORS = new Set([8, 12, 17, 20]);
const BOSS_ENCOUNTERS = ['the-weighing-man', 'the-bone-organ', 'marble-colossus', 'hedgewright', 'kilnbound', 'skypost'];

export function encounterFor(run, node) {
  if (node.type === 'boss') return ['the-weight'];
  if (node.type === 'elite') return [enemyById(BOSS_ENCOUNTERS[(node.floor + run.seed) % BOSS_ENCOUNTERS.length]).id];
  const normals = enemiesByTier('normal');
  const count = node.floor < 4 ? 1 : node.floor < 10 ? run.random.int(1, 2) : run.random.int(2, 3);
  const picked = [];
  for (let i = 0; i < count; i += 1) {
    picked.push(run.random.pick(normals).id);
  }
  return picked;
}

export function startCombat(run, enemyIds, kind) {
  const burdenCap = hasRelic(run, 'lead-weight') ? 15 : hasRelic(run, 'the-weight-bearer') ? 16 : COMBAT.burdenMax;
  const playerStatuses = {};
  const combat = createCombat({
    deck: run.deck.map((card) => ({ ...card })),
    enemyIds,
    relics: run.relics,
    random: run.random,
    maxHp: run.maxHp,
    hp: run.hp,
    burdenCap,
    playerStatuses,
  });
  // Burden promised by a chamber event lands on the next combat.
  if (run.pendingBurden) {
    combat.player.burden = Math.max(0, Math.min(combat.player.burdenCap, combat.player.burden + run.pendingBurden));
    run.pendingBurden = 0;
  }
  // Relics that act at the start of combat.
  if (hasRelic(run, 'plumb-bob')) combat.player.burden = Math.max(0, combat.player.burden - 2);
  if (hasRelic(run, 'the-great-plumb')) combat.player.burden = Math.max(0, combat.player.burden - 4);
  if (hasRelic(run, 'iron-thimble')) combat.player.block += 4;
  if (hasRelic(run, 'pale-mirror')) combat.player.block += 5;
  if (hasRelic(run, 'the-long-thread')) combat.player.block += 8;
  if (hasRelic(run, 'cracked-lens')) combat.player.statuses.resolve += 1;
  if (hasRelic(run, 'black-rosary')) combat.player.statuses.ballast += 1;
  if (hasRelic(run, 'iron-toe')) combat.player.statuses.ballast += 1;
  if (hasRelic(run, 'crown-of-dust')) combat.player.statuses.resolve += 2;
  if (hasRelic(run, 'hollow-tooth')) combat.player.statuses.thorns += 2;
  if (hasRelic(run, 'ash-bag')) for (const enemy of combat.enemies) enemy.statuses.mire += 1;
  if (hasRelic(run, 'null-lantern')) for (const enemy of combat.enemies) enemy.statuses.wither += 1;
  if (hasRelic(run, 'weeping-statue')) combat.player.hp = Math.min(combat.player.maxHp, combat.player.hp + 2);
  if (hasRelic(run, 'marble-mantle')) combat.player.statuses.resolve += 3;
  if (hasRelic(run, 'nails-of-office')) combat.player.statuses.resolve += 2;
  if (hasRelic(run, 'widows-candle')) combat.player.block += 5;
  if (hasRelic(run, 'salt-line')) {
    combat.player.block += 2;
    for (const enemy of combat.enemies) enemy.statuses.mire += 1;
  }
  if (hasRelic(run, 'iron-vow')) combat.player.statuses.resolve += 3;
  if (hasRelic(run, 'angels-pin')) combat.player.statuses.resolve += 2;
  if (hasRelic(run, 'packed-earth')) combat.player.burden = Math.min(combat.player.burdenCap, combat.player.burden + 1);
  if (hasRelic(run, 'widows-veil')) combat.player.statuses.regen += 1;
  if (hasRelic(run, 'cinder-goblet')) combat.player.powers.mireAura += 1;
  if (hasRelic(run, 'stone-mask')) for (const enemy of combat.enemies) enemy.statuses.exposed += 1;
  if (hasRelic(run, 'grave-iron')) combat.player.statuses.thorns += 2;
  if (hasRelic(run, 'ossuary-hymn')) for (const enemy of combat.enemies) enemy.statuses.weak += 1;
  if (hasRelic(run, 'starfall-shard')) {
    for (const enemy of combat.enemies) {
      // the shard never kills: it deals at most 6, and never takes an enemy below 1
      const dealt = Math.min(6, Math.max(0, enemy.hp - 1));
      enemy.hp -= dealt;
      combat.damageDealt += dealt;
    }
  }
  combat.kind = kind;
  run.combatStartHp = run.hp;
  run.combat = combat;
  startPlayerTurn(combat);
  // The start-of-combat Block survives the first turn's reset, so those relics keep their promise.
  if (hasRelic(run, 'iron-thimble')) combat.player.block += 4;
  if (hasRelic(run, 'pale-mirror')) combat.player.block += 5;
  if (hasRelic(run, 'the-long-thread')) combat.player.block += 8;
  if (hasRelic(run, 'widows-candle')) combat.player.block += 5;
  if (hasRelic(run, 'salt-line')) combat.player.block += 2;
  return combat;
}

/** Fold the fight's HP back into the run: the same ledger entry whether you won or lost. */
export function settleCombatHp(run) {
  const combat = run.combat;
  if (!combat) return;
  run.hp = combat.player.hp;
  const hpDelta = run.hp - (run.combatStartHp ?? run.hp);
  if (hpDelta < 0) run.stats.hpLost -= hpDelta;
  else run.stats.hpHealed += hpDelta;
}

/** Called after a won combat: fold the result back into the run and queue rewards. */
export function finishCombat(run) {
  const combat = run.combat;
  if (!combat) return null;
  settleCombatHp(run);
  run.stats.kills += combat.enemies.filter((enemy) => enemy.dead).length;
  run.stats.cardsPlayed += combat.cardsPlayed;
  run.stats.damageDealt += combat.damageDealt;
  if (combat.kind === 'elite') run.stats.elites += 1;
  if (combat.kind === 'boss') run.stats.bosses += 1;
  if (combat.goldBonus) { run.gold += combat.goldBonus; run.stats.goldEarned += combat.goldBonus; }
  if (hasRelic(run, 'grave-candle')) heal(run, 3);
  if (hasRelic(run, 'bone-dice')) { run.gold += 15; run.stats.goldEarned += 15; }
  if (hasRelic(run, 'hollow-choir-seat')) heal(run, 2);
  const reward = buildRewards(run, combat.kind || 'battle');
  run.reward = reward;
  run.combat = null;
  run.lastCombatKind = combat.kind;
  return reward;
}

// ---------------------------------------------------------------- map movement

export function enterNode(run, nodeId) {
  const node = run.map.nodes.get(nodeId);
  if (!node) return null;
  // leaving a fork seals every road not taken: the other branch is struck from the map
  // (the entry row counts as a fork when it offers more than one way in)
  const leaving = run.currentNodeId ? run.map.nodes.get(run.currentNodeId) : null;
  if ((leaving && leaving.edges.length > 1) || (!leaving && run.reachable.length > 1)) {
    run.sealed = run.sealed || [];
    for (const id of run.reachable) if (id !== nodeId && !run.sealed.includes(id)) run.sealed.push(id);
  }
  run.currentNodeId = nodeId;
  run.floor = node.floor;
  run.stats.floors = Math.max(run.stats.floors, node.floor);
  run.reachable = node.edges.slice();
  if (hasRelic(run, 'the-undertaker')) { run.gold += 4; run.stats.goldEarned += 4; }
  node.visited = true;
  run.chamber = null;
  switch (node.type) {
    case 'battle':
    case 'elite':
      run.chamber = run.random.pick(chambersByKind('battle'));
      startCombat(run, encounterFor(run, node), node.type);
      return { screen: 'combat', node };
    case 'boss':
      startCombat(run, encounterFor(run, node), 'boss');
      return { screen: 'combat', node };
    case 'shop':
      run.chamber = run.random.pick(chambersByKind('shop'));
      if (hasRelic(run, 'map-of-graves')) { run.gold += 10; run.stats.goldEarned += 10; }
      run.shop = buildShop(run);
      return { screen: 'shop', node };
    case 'rest':
      run.chamber = run.random.pick(chambersByKind('rest'));
      if (hasRelic(run, 'last-rites')) heal(run, 5);
      run.rest = { used: false, options: ['heal', 'upgrade', 'remove'] };
      return { screen: 'rest', node };
    case 'event':
      run.chamber = run.random.pick(chambersByKind('event'));
      run.event = { chamber: run.chamber, resolved: false, result: null };
      return { screen: 'event', node };
    default:
      run.chamber = run.random.pick(chambersByKind('battle'));
      startCombat(run, encounterFor(run, node), 'battle');
      return { screen: 'combat', node };
  }
}

export function nextReachable(run) {
  return run.reachable.map((id) => run.map.nodes.get(id)).filter(Boolean);
}

// ---------------------------------------------------------------- shop

const POTION_PRICES = { tonic: 45, salve: 55, oil: 65 };

export function buildShop(run) {
  const discount = (hasRelic(run, 'sallow-coin') ? 0.85 : 1) * (hasRelic(run, 'grave-tax') ? 0.9 : 1);
  const cards = [];
  for (let i = 0; i < 4; i += 1) {
    const rarity = run.random.weighted([{ value: 'common', weight: 55 }, { value: 'uncommon', weight: 35 }, { value: 'rare', weight: 10 }]);
    const order = run.random.pick(['penitent', 'astronomer', 'hollow', 'neutral']);
    const pool = cardPool(order, rarity);
    if (!pool.length) continue;
    const base = rarity === 'rare' ? 145 : rarity === 'uncommon' ? 105 : 65;
    const card = makeCard(run.random.pick(pool).id, false, nextUid('shop'));
    cards.push({ card, price: Math.round(base * discount), sold: false });
  }
  const relics = [];
  for (let i = 0; i < 2; i += 1) {
    const relic = relicReward(run);
    if (!relic) continue;
    const base = relic.rarity === 'rare' ? 220 : relic.rarity === 'uncommon' ? 165 : 120;
    relics.push({ relic, price: Math.round(base * discount), sold: false });
  }
  const potions = [];
  for (let i = 0; i < 2; i += 1) {
    const id = run.random.pick(['tonic', 'salve', 'oil']);
    potions.push({ id, price: Math.round(POTION_PRICES[id] * discount), sold: false });
  }
  const removal = run.removalUsed ? null : { price: Math.round(75 * discount), sold: false };
  return { cards, relics, potions, removal };
}

export function buy(run, kind, index) {
  const shop = run.shop;
  if (!shop) return false;
  const list = kind === 'card' ? shop.cards : kind === 'relic' ? shop.relics : shop.potions;
  const entry = list ? list[index] : null;
  if (!entry || entry.sold || run.gold < entry.price) return false;
  // no sale when the belt is full: nothing is charged for a potion you cannot carry
  if (kind === 'potion' && run.potions.length >= RUN.potionSlots) return false;
  run.gold -= entry.price;
  run.stats.goldSpent += entry.price;
  entry.sold = true;
  if (kind === 'card') run.deck.push(entry.card);
  if (kind === 'relic') addRelic(run, entry.relic.id);
  if (kind === 'potion') run.potions.push(entry.id);
  return true;
}

/** Buy the shop's card removal: the purse and the ledger move by the price. */
export function buyRemoval(run, uid) {
  const shop = run.shop;
  if (!shop || !shop.removal || shop.removal.sold || run.gold < shop.removal.price) return false;
  const index = run.deck.findIndex((card) => card.uid === uid);
  if (index < 0 || run.deck.length <= 1) return false;
  run.gold -= shop.removal.price;
  run.stats.goldSpent += shop.removal.price;
  shop.removal.sold = true;
  run.removalUsed = true;
  run.deck.splice(index, 1);
  return true;
}

// ---------------------------------------------------------------- rest

export function restAction(run, action) {
  if (!run.rest || run.rest.used) return false;
  if (action === 'heal') {
    healRaw(run, mendAmount(run));
  } else if (action === 'upgrade') {
    const target = run.deck.find((card) => !card.upgraded && card.type !== 'curse');
    if (!target) return false;
    upgradeCard(run, target.uid);
  } else if (action === 'remove') {
    const target = run.deck.length > 1 ? run.deck.find((card) => card.type !== 'curse' || card.id !== 'curse-pale-chain') : null;
    if (!target) return false;
    removeCard(run, target.uid);
  } else {
    return false;
  }
  run.rest.used = true;
  return true;
}

// ---------------------------------------------------------------- event

export function resolveEvent(run, choiceIndex) {
  const chamber = run.event && run.event.chamber;
  if (!chamber) return null;
  const choice = chamber.choices[choiceIndex];
  if (!choice) return null;
  run.event.resolved = true;
  run.event.result = choice.result;
  const summary = [];
  for (const effect of choice.effects) {
    switch (effect.type) {
      case 'gold': {
        // the summary and the ledger count what actually moved, not the nominal value
        const before = run.gold;
        run.gold = Math.max(0, run.gold + effect.value);
        const delta = run.gold - before;
        if (delta >= 0) run.stats.goldEarned += delta;
        else run.stats.goldSpent -= delta;
        summary.push(`${delta >= 0 ? '+' : ''}${delta} gold`);
        break;
      }
      case 'hp':
        if (effect.value > 0) {
          const before = run.hp;
          heal(run, effect.value);
          summary.push(`+${run.hp - before} HP`);
        } else {
          const before = run.hp;
          run.hp = Math.max(0, run.hp + effect.value);
          run.stats.hpLost += before - run.hp;
          summary.push(`${run.hp - before} HP`);
        }
        break;
      case 'heal': {
        const before = run.hp;
        heal(run, effect.value);
        summary.push(`+${run.hp - before} HP`);
        break;
      }
      case 'burden':
        summary.push(`${effect.value >= 0 ? '+' : ''}${effect.value} Burden next combat`);
        run.pendingBurden = (run.pendingBurden || 0) + effect.value;
        break;
      case 'relic': {
        const relic = relicReward(run);
        if (relic) {
          addRelic(run, relic.id);
          summary.push(`relic: ${relic.name}`);
        }
        break;
      }
      case 'card': {
        const options = cardReward(run);
        if (options.length) {
          run.deck.push(options[0]);
          summary.push(`card: ${options[0].name}`);
        }
        break;
      }
      case 'curse':
        run.deck.push(makeCard('curse-leaden-soul', false, nextUid('curse')));
        summary.push('curse: Leaden Soul');
        break;
      case 'cardRemove': {
        // the last card is never removed: a run must always have a deck to draw from
        const target = run.deck.length > 1 ? run.deck.find((card) => card.type !== 'curse') || run.deck[0] : null;
        if (target) {
          removeCard(run, target.uid);
          summary.push(`removed ${target.name}`);
        }
        break;
      }
      case 'cardUpgrade': {
        const target = run.deck.find((card) => !card.upgraded && card.type !== 'curse');
        if (target) {
          upgradeCard(run, target.uid);
          summary.push(`upgraded ${target.name}`);
        }
        break;
      }
      case 'cardSwap': {
        const out = run.deck.find((card) => card.type !== 'curse');
        if (out) removeCard(run, out.uid);
        const options = cardReward(run, 'uncommon');
        if (options.length) {
          run.deck.push(options[0]);
          summary.push(`swapped ${out ? out.name : 'a card'} for ${options[0].name}`);
        }
        break;
      }
      case 'combat':
        startCombat(run, encounterFor(run, { type: 'elite', floor: run.floor }), 'elite');
        summary.push('combat');
        run.event.combatStarted = true;
        break;
      default:
        break;
    }
  }
  if (run.hp <= 0) {
    run.over = true;
    run.won = false;
  }
  run.event.summary = summary.length ? summary.join(', ') : 'nothing changes';
  return run.event.summary;
}

// ---------------------------------------------------------------- potions

export const POTIONS = {
  tonic: { id: 'tonic', name: 'Tonic', text: 'Heal 15 HP.' },
  salve: { id: 'salve', name: 'Salve', text: 'Gain 12 Block.' },
  oil: { id: 'oil', name: 'Grave Oil', text: 'Shed 3 Burden and deal 10 damage.' },
};

export function usePotion(run, index, target) {
  const id = run.potions[index];
  if (!id || !run.combat) return false;
  const combat = run.combat;
  run.potions.splice(index, 1);
  if (id === 'tonic') combat.player.hp = Math.min(combat.player.maxHp, combat.player.hp + 15);
  if (id === 'salve') combat.player.block += 12;
  if (id === 'oil') {
    combat.player.burden = Math.max(0, combat.player.burden - 3);
    const enemy = target && !target.dead ? target : combat.enemies.find((entry) => !entry.dead);
    if (enemy) {
      enemy.hp -= 10;
      if (enemy.hp <= 0) {
        enemy.hp = 0;
        enemy.dead = true;
      }
    }
  }
  return true;
}

/** The run ends when the boss falls or HP reaches zero. */
export function checkRunEnd(run) {
  if (run.won) return 'victory';
  if (run.over) return 'gameover';
  if (run.hp <= 0) {
    run.over = true;
    return 'gameover';
  }
  return null;
}

export function runSummary(run) {
  return {
    seed: run.seed,
    floor: run.floor,
    hp: run.hp,
    maxHp: run.maxHp,
    gold: run.gold,
    deck: run.deck.length,
    relics: run.relics.length,
    kills: run.stats.kills,
    won: run.won,
  };
}

export function bossFloorNode(run) {
  return run.map.floors[MAP.bossFloor - 1][0];
}
