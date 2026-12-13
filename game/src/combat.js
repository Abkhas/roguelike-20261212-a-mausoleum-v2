// The combat engine: a player and up to three enemies, a hand, energy, a draw pile and
// a discard pile. Cards run their `fx` through `runEffects`; enemies pick a move, show
// its intent, then act. Burden is the mausoleum's pressure: it rises from heavy cards and
// enemy rituals, and at CRUSH it starts costing you. Everything here is deterministic
// given the combat's random source, so a seed replays the same fight.

import { COMBAT } from './config.js';
import { cardById, makeCard } from './cards.js';
import { enemyById } from './enemies.js';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/** A fresh combat. `deck` is a list of card ids (or card objects); `enemyIds` are enemy ids. */
export function createCombat({ deck, enemyIds, relics = [], random, maxHp, hp, burdenCap = COMBAT.burdenMax, playerStatuses = {} }) {
  const combat = {
    random,
    relics,
    player: {
      hp,
      maxHp,
      block: 0,
      burden: 0,
      burdenCap,
      energy: COMBAT.energy,
      maxEnergy: COMBAT.energy,
      turnEnergy: COMBAT.energy,
      energyGained: 0,
      crushPenalty: 0,
      pendingCrush: 0,
      statuses: { resolve: 0, ballast: 0, regen: 0, thorns: 0, ...playerStatuses },
      powers: { extraEnergy: 0, extraDraw: 0, mireAura: 0 },
    },
    enemies: enemyIds.map((id, index) => makeEnemy(enemyById(id), index, random)),
    hand: [],
    drawPile: random.shuffle(deck.map((entry, index) => (typeof entry === 'string' ? makeCard(entry, false, `${entry}-${index}`) : entry))),
    discardPile: [],
    exhaustPile: [],
    turn: 0,
    over: false,
    won: false,
    log: [],
    events: [],
    firstAttackPlayed: false,
    firstCardPlayed: false,
    cardsPlayed: 0,
    chain: 0,
    damageDealt: 0,
    blockGainedThisTurn: 0,
    echoGate: 0,
    echoOpen: false,
    echoes: 0,
  };
  random.shuffle(combat.drawPile);
  return combat;
}

function makeEnemy(def, index, random) {
  const hp = Math.round((def.hp[0] + def.hp[1]) / 2);
  const enemy = {
    random,
    def,
    id: def.id,
    name: def.name,
    slot: index,
    hp,
    maxHp: hp,
    block: 0,
    statuses: { mire: 0, wither: 0, exposed: 0, splintered: 0, strength: 0, weak: 0 },
    move: null,
    moveCount: 0,
    lastMoves: [],
    dead: false,
    phase: 0,
  };
  enemy.move = chooseMove(enemy);
  return enemy;
}

function aliveEnemies(combat) {
  return combat.enemies.filter((enemy) => !enemy.dead);
}

export function firstAlive(combat) {
  return aliveEnemies(combat)[0] || null;
}

// ---------------------------------------------------------------- intents

function chooseMove(enemy) {
  const def = enemy.def;
  let pool = def.moves;
  if (enemy.phase === 1 && def.phaseTwo) pool = def.moves.concat(def.phaseTwo.moves);
  const usable = pool.filter((move) => {
    const weight = move.weight === undefined ? 1 : move.weight;
    if (weight <= 0) return false;
    const last = enemy.lastMoves;
    return !(last.length >= 2 && last[last.length - 1] === move.name && last[last.length - 2] === move.name);
  });
  const entries = (usable.length ? usable : pool).map((move) => ({ value: move, weight: move.weight === undefined ? 1 : move.weight }));
  let total = entries.reduce((sum, entry) => sum + entry.weight, 0);
  let roll = enemy.random ? enemy.random() * total : Math.random() * total;
  for (const entry of entries) {
    roll -= entry.weight;
    if (roll <= 0) {
      enemy.moveCount += 1;
      enemy.lastMoves.push(entry.value.name);
      if (enemy.lastMoves.length > 4) enemy.lastMoves.shift();
      return entry.value;
    }
  }
  return entries[entries.length - 1].value;
}

/** The intent shown in the HUD before an enemy acts. */
export function intentOf(enemy, combat) {
  const move = enemy.move;
  if (!move) return { kind: 'unknown', label: '...', detail: '' };
  if (move.intent === 'attack') {
    const hits = move.hits || 1;
    let dmg = Math.max(0, move.dmg + enemy.statuses.strength - (enemy.statuses.weak > 0 ? 2 : 0));
    // the same modifiers damagePlayer will apply, so the chip shows what you actually take
    if (combat.player.statuses.vulnerable > 0) dmg = Math.round(dmg * 1.5);
    if (combat.player.statuses.weaken > 0) dmg = Math.max(0, dmg - 2);
    const total = dmg * hits;
    // the exact HP the hits take after Block and Resolve, in damagePlayer's order
    let block = combat.player.block;
    let resolve = combat.player.statuses.resolve || 0;
    const resolvePower = combat.relics.includes('marble-mantle') ? 2 : 1;
    let net = 0;
    let blocked = 0;
    let soaked = 0;
    for (let i = 0; i < hits; i += 1) {
      let hit = dmg;
      const absorbed = Math.min(block, hit);
      block -= absorbed;
      blocked += absorbed;
      hit -= absorbed;
      const soak = Math.min(resolve * resolvePower, hit);
      resolve -= Math.ceil(soak / resolvePower);
      soaked += soak;
      net += hit - soak;
    }
    // total = block + resolve + HP, in damagePlayer's exact order
    return { kind: 'attack', label: hits > 1 ? `${dmg}x${hits}=${total}` : `${dmg}`, detail: move.name, total, net, blocked, soaked };
  }
  if (move.intent === 'defend') return { kind: 'defend', label: 'BLOCK', detail: `${move.name} +${move.block || 0}` };
  if (move.intent === 'buff') return { kind: 'buff', label: 'RISE', detail: move.name };
  if (move.intent === 'debuff') return { kind: 'debuff', label: 'HEX', detail: move.name };
  return { kind: 'unknown', label: '...', detail: move.name };
}

// ---------------------------------------------------------------- effect runner

function damageEnemy(combat, enemy, amount, source) {
  if (enemy.dead) return 0;
  let dmg = amount;
  if (enemy.statuses.exposed > 0) dmg = Math.round(dmg * 1.25);
  if (enemy.statuses.splintered > 0) dmg = Math.round(dmg * 1.15);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  const actual = dmg - blocked;
  enemy.hp -= actual;
  combat.damageDealt += actual;
  combat.events.push({ type: 'damage', target: 'enemy', slot: enemy.slot, amount: actual, blocked, source });
  if (enemy.hp <= 0) {
    enemy.hp = 0;
    enemy.dead = true;
    combat.events.push({ type: 'death', slot: enemy.slot, name: enemy.name });
    if (combat.relics.includes('charnel-bell')) {
      combat.player.hp = Math.min(combat.player.maxHp, combat.player.hp + 3);
    }
    if (combat.relics.includes('widows-coin')) combat.goldBonus = (combat.goldBonus || 0) + 5;
    if (combat.relics.includes('reaper-ring')) combat.player.statuses.resolve += 1;
    if (combat.relics.includes('the-hollow-bell')) combat.player.statuses.resolve += 1;
  }
  return actual;
}

function damagePlayer(combat, amount, source) {
  let dmg = amount;
  if (combat.player.statuses.vulnerable > 0) dmg = Math.round(dmg * 1.5);
  if (combat.player.statuses.weaken > 0) dmg = Math.max(0, dmg - 2);
  const blocked = Math.min(combat.player.block, dmg);
  combat.player.block -= blocked;
  dmg -= blocked;
  // Resolve soaks what Block could not, and is spent doing it. The Marble Mantle doubles it.
  const resolvePower = combat.relics.includes('marble-mantle') ? 2 : 1;
  const soaked = Math.min((combat.player.statuses.resolve || 0) * resolvePower, dmg);
  if (soaked > 0) {
    combat.player.statuses.resolve -= Math.ceil(soaked / resolvePower);
    dmg -= soaked;
    combat.events.push({ type: 'resolve', amount: soaked });
  }
  const actual = dmg;
  combat.player.hp -= actual;
  combat.events.push({ type: 'damage', target: 'player', amount: actual, blocked, source });
  if (actual > 0 && combat.relics.includes('blood-ledger')) combat.player.block += 2;
  if (actual > 0 && combat.relics.includes('grave-mirror') && !combat.mirrorUsed && combat.player.hp <= combat.player.maxHp / 2) {
    combat.mirrorUsed = true;
    combat.player.block += 8;
  }
  if (actual > 0 && combat.relics.includes('wedding-band') && !combat.bandUsed) {
    combat.bandUsed = true;
    combat.player.statuses.resolve += 2;
  }
  const thorns = combat.player.statuses.thorns || 0;
  if (thorns > 0 && source && !source.dead && actual > 0) {
    source.hp -= thorns;
    combat.events.push({ type: 'damage', target: 'enemy', slot: source.slot, amount: thorns, blocked: 0, source: 'thorns' });
    if (source.hp <= 0) {
      source.hp = 0;
      source.dead = true;
      combat.events.push({ type: 'death', slot: source.slot, name: source.name });
    }
  }
  if (combat.player.hp <= 0) {
    if (combat.relics.includes('mourning-veil') && !combat.veilUsed) {
      combat.veilUsed = true;
      combat.player.hp = 1;
    } else {
      combat.player.hp = 0;
      combat.over = true;
      combat.won = false;
    }
  }
}

function applyBurden(combat, amount) {
  if (amount === 0) return;
  combat.player.burden = clamp(combat.player.burden + amount, 0, combat.player.burdenCap);
  if (amount > 0 && combat.relics.includes('burden-bell')) combat.player.block += 2;
  combat.events.push({ type: 'burden', amount });
}

export function runEffects(combat, effects, target) {
  for (const effect of effects) {
    const [op, a, b] = effect;
    switch (op) {
      case 'dmg': {
        const targets = a === 'all' || b === 'all' ? aliveEnemies(combat) : target && !target.dead ? [target] : firstAlive(combat) ? [firstAlive(combat)] : [];
        for (const enemy of targets) damageEnemy(combat, enemy, effect[1], 'card');
        break;
      }
      case 'hit': {
        const times = a === undefined ? 1 : effect[2] || 1;
        for (let i = 0; i < times; i += 1) {
          const enemy = target && !target.dead ? target : firstAlive(combat);
          if (enemy) damageEnemy(combat, enemy, effect[1], 'card');
        }
        break;
      }
      case 'dmgPerBurden': {
        const enemy = target && !target.dead ? target : firstAlive(combat);
        if (enemy) damageEnemy(combat, enemy, combat.player.burden * effect[1], 'card');
        break;
      }
      case 'dmgPerCard': {
        const enemy = target && !target.dead ? target : firstAlive(combat);
        if (enemy) damageEnemy(combat, enemy, combat.hand.length * effect[1], 'card');
        break;
      }
      case 'block': {
        const gain = effect[1] + (combat.player.statuses.ballast || 0) * 2;
        combat.player.block += gain;
        combat.blockGainedThisTurn += gain;
        combat.events.push({ type: 'block', amount: gain });
        break;
      }
      case 'dmgPerStatus': {
        const enemy = target && !target.dead ? target : firstAlive(combat);
        if (enemy) damageEnemy(combat, enemy, (enemy.statuses[effect[1]] || 0) * effect[2], 'card');
        break;
      }
      case 'shedDmg': {
        const before = combat.player.burden;
        applyBurden(combat, -effect[1]);
        const shed = before - combat.player.burden;
        const enemy = target && !target.dead ? target : firstAlive(combat);
        if (enemy && shed > 0) damageEnemy(combat, enemy, shed * effect[2], 'card');
        if (shed > 0 && combat.relics.includes('pillar-stump')) combat.goldBonus = (combat.goldBonus || 0) + shed * 2;
        break;
      }
      case 'healPerShed': {
        const before = combat.player.burden;
        applyBurden(combat, -effect[1]);
        const shed = before - combat.player.burden;
        if (shed > 0) {
          const amount = shed * effect[2] + (combat.relics.includes('sanguine-psalter') ? 2 : 0);
          combat.player.hp = Math.min(combat.player.maxHp, combat.player.hp + amount);
          combat.events.push({ type: 'heal', amount });
        }
        break;
      }
      case 'blockPerBurden': {
        const gain = combat.player.burden * effect[1];
        combat.player.block += gain;
        combat.events.push({ type: 'block', amount: gain });
        break;
      }
      case 'doubleBlock': {
        const gain = combat.player.block;
        combat.player.block += gain;
        combat.events.push({ type: 'block', amount: gain });
        break;
      }
      case 'draw':
        drawCards(combat, effect[1]);
        break;
      case 'energy':
        combat.player.energy += effect[1];
        if (effect[1] > 0) combat.player.energyGained += effect[1];
        break;
      case 'burden':
        applyBurden(combat, effect[1]);
        break;
      case 'shed': {
        const before = combat.player.burden;
        applyBurden(combat, -effect[1]);
        const shed = before - combat.player.burden;
        if (shed > 0 && combat.relics.includes('pillar-stump')) combat.goldBonus = (combat.goldBonus || 0) + shed * 2;
        if (shed > 0 && combat.relics.includes('silent-bell')) combat.player.block += 4;
        break;
      }
      case 'heal': {
        const amount = effect[1] + (combat.relics.includes('sanguine-psalter') ? 2 : 0);
        combat.player.hp = Math.min(combat.player.maxHp, combat.player.hp + amount);
        combat.events.push({ type: 'heal', amount });
        break;
      }
      case 'loseHp':
        combat.player.hp -= effect[1];
        combat.events.push({ type: 'damage', target: 'player', amount: effect[1], blocked: 0, source: 'self' });
        if (combat.player.hp <= 0) {
          combat.player.hp = 0;
          combat.over = true;
          combat.won = false;
        }
        break;
      case 'status': {
        const targets = aliveEnemies(combat);
        for (const enemy of targets) {
          enemy.statuses[effect[1]] = (enemy.statuses[effect[1]] || 0) + effect[2];
        }
        break;
      }
      case 'selfStatus':
        combat.player.statuses[effect[1]] = (combat.player.statuses[effect[1]] || 0) + effect[2];
        break;
      case 'power':
        combat.player.powers[effect[1]] = (combat.player.powers[effect[1]] || 0) + effect[2];
        break;
      case 'exhaustRandom':
        for (let i = 0; i < effect[1] && combat.hand.length; i += 1) {
          const index = Math.floor(combat.random() * combat.hand.length);
          const [card] = combat.hand.splice(index, 1);
          combat.exhaustPile.push(card);
        }
        break;
      case 'discardRandom': {
        for (let i = 0; i < effect[1] && combat.hand.length; i += 1) {
          const index = Math.floor(combat.random() * combat.hand.length);
          const [card] = combat.hand.splice(index, 1);
          combat.discardPile.push(card);
        }
        break;
      }
      case 'if': {
        const check = effect[1];
        const enemy = target && !target.dead ? target : firstAlive(combat);
        let passes = false;
        if (check === 'burdenAtLeast') passes = combat.player.burden >= effect[2];
        else if (check === 'hpBelowHalf') passes = combat.player.hp <= combat.player.maxHp / 2;
        else if (check === 'enemyBelowHalf') passes = !!enemy && enemy.hp <= enemy.maxHp / 2;
        else if (check === 'handAtLeast') passes = combat.hand.length >= effect[2];
        else if (check === 'turnAtLeast') passes = combat.turn >= effect[2];
        else if (check === 'mireAtLeast') passes = !!enemy && enemy.statuses.mire >= effect[2];
        if (passes) runEffects(combat, effect[3], target);
        break;
      }
      default:
        break;
    }
  }
}

// ---------------------------------------------------------------- piles

export function drawCards(combat, count) {
  for (let i = 0; i < count; i += 1) {
    if (combat.drawPile.length === 0) {
      if (combat.discardPile.length === 0) break;
      combat.drawPile = combat.random.shuffle(combat.discardPile);
      combat.discardPile = [];
    }
    combat.hand.push(combat.drawPile.pop());
  }
  if (combat.hand.length > 10) {
    const overflow = combat.hand.splice(10);
    combat.discardPile.push(...overflow);
  }
}

/** The exact energy a card costs right now, after first-card relics. */
export function cardCost(combat, card) {
  const cheapFirst = (combat.relics.includes('votive-wick') || combat.relics.includes('moth-wing')) && !combat.firstCardPlayed;
  return combat.relics.includes('moth-wing') && !combat.firstCardPlayed ? 0 : Math.max(0, card.cost - (cheapFirst ? 1 : 0));
}

/**
 * Run a card's effects on a throwaway copy of the combat and report the exact
 * deltas, so the hand can show the same math the engine will apply. Random
 * exhaust/discard uses a stub, so the real run's sequence is untouched.
 */
export function previewCard(combat, card, target) {
  const out = { dmg: 0, block: 0, burden: 0, hp: 0, draw: 0, energy: 0, chain: 0, perEnemy: [] };
  if (!card || card.type === 'curse') return out;
  const enemies = combat.enemies.map((e) => ({ ...e, statuses: { ...e.statuses } }));
  const player = { ...combat.player, statuses: { ...combat.player.statuses }, powers: { ...combat.player.powers } };
  const stub = () => 0.5;
  stub.shuffle = (list) => list.slice();
  const sim = {
    ...combat,
    player,
    enemies,
    hand: combat.hand.filter((c) => c !== card),
    drawPile: combat.drawPile.slice(),
    discardPile: combat.discardPile.slice(),
    exhaustPile: combat.exhaustPile.slice(),
    log: [],
    events: [],
    random: stub,
  };
  const simTarget = target ? enemies[combat.enemies.indexOf(target)] : null;
  if (combat.relics.includes('penitent-band') && card.type === 'attack' && !combat.firstAttackPlayed) {
    runEffects(sim, [['dmg', 4]], simTarget);
  }
  runEffects(sim, card.fx || [], simTarget);
  // an open Echo Gate runs the effects a second time: the preview runs them on the same copy
  if (combat.echoOpen) runEffects(sim, card.fx || [], simTarget);
  sim.enemies.forEach((e, i) => {
    const before = combat.enemies[i];
    const dealt = Math.max(0, before.hp + before.block - (e.hp + e.block));
    // separate the HP taken from the damage the enemy's Block ate
    const hp = Math.max(0, before.hp - e.hp);
    const blocked = Math.max(0, dealt - hp);
    if (dealt > 0) out.perEnemy.push({ slot: before.slot, dmg: dealt, hp, blocked });
    out.dmg += dealt;
  });
  out.block = Math.max(0, sim.player.block - combat.player.block);
  out.burden = sim.player.burden - combat.player.burden;
  out.hp = sim.player.hp - combat.player.hp;
  out.draw = sim.hand.length - (combat.hand.length - 1);
  out.energy = sim.player.energy - combat.player.energy;
  // the play completes the chain: every third card in a turn refunds 1 Energy
  out.chain = (combat.chain + 1) % 3 === 0 ? 1 : 0;
  // an open gate doubles this play, so the preview says so before the click
  out.echo = !!combat.echoOpen;
  return out;
}

/** Play one card from the hand at `index` against `target`. */
export function playCard(combat, index, target) {
  if (combat.over) return false;
  const card = combat.hand[index];
  if (!card) return false;
  const cost = cardCost(combat, card);
  if (cost > combat.player.energy) return false;
  if (card.type === 'curse') return false;
  combat.player.energy -= cost;
  combat.hand.splice(index, 1);
  if (combat.relics.includes('penitent-band') && card.type === 'attack' && !combat.firstAttackPlayed) {
    combat.firstAttackPlayed = true;
    runEffects(combat, [['dmg', 4]], target);
  }
  if (card.type === 'attack') combat.firstAttackPlayed = true;
  const echo = combat.echoOpen;
  runEffects(combat, card.fx || [], target);
  // The Echo Gate: every third card played opens it, and the next card's effects run a
  // second time for free. An echo never feeds the gate, so it can never echo itself.
  if (echo) {
    combat.echoOpen = false;
    combat.echoes += 1;
    runEffects(combat, card.fx || [], target);
    pushLog(combat, `ECHO: ${card.name} answers itself.`);
  }
  // a card that opened the gate does not also fill it: the meter starts again at 0
  if (!combat.echoOpen) {
    combat.echoGate = (combat.echoGate || 0) + 1;
    if (combat.echoGate >= COMBAT.echoGate) {
      combat.echoGate = 0;
      combat.echoOpen = true;
      combat.events.push({ type: 'echoGate' });
      pushLog(combat, 'ECHO GATE OPEN: the next card echoes.');
    }
  }
  combat.cardsPlayed += 1;
  combat.firstCardPlayed = true;
  // the chain: every third card in one turn pays 1 Energy back
  combat.chain += 1;
  if (combat.chain % 3 === 0) {
    combat.player.energy += 1;
    combat.player.energyGained += 1;
    combat.events.push({ type: 'chain', chain: combat.chain });
    pushLog(combat, `CHAIN ${combat.chain}: +1 Energy.`);
  }
  if (card.exhaust || card.type === 'power') combat.exhaustPile.push(card);
  else combat.discardPile.push(card);
  if (combat.enemies.every((enemy) => enemy.dead)) {
    combat.over = true;
    combat.won = true;
  }
  return true;
}

// ---------------------------------------------------------------- turns

export function startPlayerTurn(combat) {
  combat.turn += 1;
  combat.player.block = 0;
  combat.blockGainedThisTurn = 0;
  combat.chain = 0;
  const extraEnergy = combat.player.powers.extraEnergy || 0;
  let energy = COMBAT.energy + extraEnergy;
  if (combat.turn === 1) {
    if (combat.relics.includes('tally-string')) energy += 1;
    if (combat.relics.includes('the-empty-throne')) energy += 2;
  }
  if (combat.relics.includes('the-hearse') && combat.turn > 1) energy += 1;
  if (combat.relics.includes('moon-coin') && combat.turn % 3 === 0) energy += 1;
  if (combat.relics.includes('chorus-of-jaws') && combat.turn % 4 === 0) energy += 1;
  if (combat.relics.includes('ashen-crown') && combat.player.burden >= COMBAT.crushAt) energy += 1;
  // a crush last turn is charged against this turn's grant, and shown in the orb
  combat.player.crushPenalty = combat.player.pendingCrush || 0;
  combat.player.pendingCrush = 0;
  energy = Math.max(0, energy - combat.player.crushPenalty);
  combat.player.energy = energy;
  combat.player.turnEnergy = energy;
  combat.player.energyGained = 0;
  let draw = COMBAT.drawPerTurn + (combat.player.powers.extraDraw || 0);
  if (combat.turn === 1) {
    if (combat.relics.includes('star-spindle')) draw += 1;
    if (combat.relics.includes('gravedigger-gloves')) draw += 1;
    if (combat.relics.includes('the-empty-throne')) draw += 2;
  }
  if (combat.relics.includes('cracked-hourglass') && combat.turn % 5 === 0) draw += 1;
  if (combat.relics.includes('bone-flute')) draw += 1;
  drawCards(combat, draw);
  if (combat.player.powers.mireAura) {
    for (const enemy of aliveEnemies(combat)) enemy.statuses.mire += combat.player.powers.mireAura;
  }
  if (combat.player.statuses.regen > 0) {
    combat.player.hp = Math.min(combat.player.maxHp, combat.player.hp + combat.player.statuses.regen);
    combat.player.statuses.regen -= 1;
  }
  if (combat.relics.includes('moth-cloak')) combat.player.block += 2;
  if (combat.relics.includes('bone-pendulum')) combat.player.statuses.resolve += 1;
  if (combat.relics.includes('burning-glass') && combat.turn % 3 === 0) combat.player.statuses.resolve += 1;
  if (combat.relics.includes('saint-of-salt')) combat.player.statuses.regen += 1;
  if (combat.relics.includes('grave-conductor')) for (const enemy of aliveEnemies(combat)) enemy.statuses.mire += 1;
  for (const enemy of combat.enemies) {
    if (!enemy.dead) enemy.move = chooseMove(enemy);
  }
}

/** End the player's turn: discard the hand, enemy turns, then the next player turn. */
export function endPlayerTurn(combat) {
  if (combat.over) return;
  combat.discardPile.push(...combat.hand);
  combat.hand = [];
  const sealed = combat.relics.includes('grave-wax-seal');
  for (const card of combat.discardPile.slice()) {
    if (card.order === 'curse') {
      if (card.id === 'curse-leaden-soul') applyBurden(combat, 1);
      if (card.id === 'curse-grave-debt') applyBurden(combat, 2);
      if (card.id === 'curse-tomb-dust' && !sealed) {
        combat.player.hp -= 1;
        if (combat.player.hp <= 0) {
          combat.player.hp = 0;
          combat.over = true;
          combat.won = false;
        }
      }
    }
  }
  for (const enemy of combat.enemies) {
    if (enemy.dead || combat.over) continue;
    enemyTurn(combat, enemy);
    if (enemy.def.boss && enemy.phase === 0 && enemy.hp <= enemy.maxHp * (enemy.def.phaseTwo.at || 0.5)) {
      enemy.phase = 1;
      enemy.block += 10;
      combat.events.push({ type: 'bossPhase', name: enemy.name, text: enemy.def.phaseTwo.text });
    }
  }
  if (!combat.over) {
    if (combat.player.statuses.weak > 0) combat.player.statuses.weak -= 1;
    if (combat.player.statuses.frail > 0) combat.player.statuses.frail -= 1;
    if (combat.player.statuses.vulnerable > 0) combat.player.statuses.vulnerable -= 1;
    for (const enemy of combat.enemies) {
      if (enemy.dead) continue;
      if (enemy.statuses.exposed > 0) enemy.statuses.exposed -= 1;
      if (enemy.statuses.splintered > 0) enemy.statuses.splintered -= 1;
      if (enemy.statuses.wither > 0) {
        const before = enemy.hp;
        enemy.hp -= enemy.statuses.wither;
        combat.damageDealt += before - Math.max(0, enemy.hp);
        if (enemy.hp <= 0) {
          enemy.hp = 0;
          enemy.dead = true;
          combat.events.push({ type: 'death', slot: enemy.slot, name: enemy.name });
        }
      }
      if (enemy.statuses.mire > 0) {
        const before = enemy.hp;
        enemy.hp -= 1;
        combat.damageDealt += before - Math.max(0, enemy.hp);
        if (enemy.hp <= 0) {
          enemy.hp = 0;
          enemy.dead = true;
          combat.events.push({ type: 'death', slot: enemy.slot, name: enemy.name });
        }
      }
    }
    if (combat.enemies.every((enemy) => enemy.dead)) {
      combat.over = true;
      combat.won = true;
      return;
    }
    if (combat.player.burden >= COMBAT.crushAt) {
      // energy is reset by the next turn, so the loss is charged to that grant instead
      combat.player.pendingCrush = COMBAT.crushEnergyLoss;
      damagePlayer(combat, COMBAT.crushDamage, null);
      combat.events.push({ type: 'crush' });
      if (combat.over) return;
    }
    if (combat.player.burden > 0) applyBurden(combat, -Math.min(COMBAT.shedPerTurn, combat.player.burden));
    startPlayerTurn(combat);
  }
}

function enemyTurn(combat, enemy) {
  const move = enemy.move;
  if (!move) return;
  combat.events.push({ type: 'enemyAct', slot: enemy.slot, name: move.name });
  if (move.block) enemy.block += move.block;
  if (move.buff) {
    for (const [key, value] of Object.entries(move.buff)) {
      if (key === 'strength') enemy.statuses.strength += value;
      else enemy.statuses[key] = (enemy.statuses[key] || 0) + value;
    }
  }
  if (move.debuff) {
    for (const [key, value] of Object.entries(move.debuff)) {
      if (key === 'burden') applyBurden(combat, value);
      else combat.player.statuses[key] = (combat.player.statuses[key] || 0) + value;
    }
  }
  if (move.dmg) {
    const hits = move.hits || 1;
    for (let i = 0; i < hits && !combat.over; i += 1) {
      const raw = Math.max(0, move.dmg + enemy.statuses.strength - (enemy.statuses.weak > 0 ? 2 : 0));
      damagePlayer(combat, raw, enemy);
    }
  }
  enemy.block = Math.max(0, enemy.block);
}

/** Short line for the combat log. */
export function pushLog(combat, line) {
  combat.log.push(line);
  if (combat.log.length > 60) combat.log.shift();
}

export function cardText(card) {
  return card.text;
}

export function cardByIdSafe(id) {
  try {
    return cardById(id);
  } catch {
    return null;
  }
}
