// The HUD: every number the player needs, laid out densely around the playfield.
// Top bar: HP, gold, floor, seed, deck size, relics, potions. Combat adds energy, Burden
// with its crush threshold, block, the hand count, draw/discard counts, enemy intents and
// the log. The HUD draws in fixed slots so nothing overlaps at any size.

import { PALETTE, FONT, FIELD, MAP, TITLE, COMBAT, ORDER_COLORS } from './config.js';
import { RELIC_BY_ID } from './relics.js';
import { intentOf } from './combat.js';

function text(ctx, value, x, y, { size = 14, color = PALETTE.bone, font = FONT.body, align = 'left', weight = '400', baseline = 'alphabetic', maxWidth } = {}) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillText(value, x, y, maxWidth);
}

function bar(ctx, x, y, w, h, value, max, fill, back = PALETTE.stone) {
  ctx.fillStyle = back;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, value / max)) * w, h);
  ctx.strokeStyle = PALETTE.stoneEdge;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

function pill(ctx, x, y, w, h, color, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fill();
  ctx.restore();
}

/** Top status bar, shared by every screen. */
export function drawTopBar(ctx, run, screen) {
  ctx.fillStyle = '#100d18';
  ctx.fillRect(0, 0, FIELD.width, 52);
  ctx.fillStyle = PALETTE.stoneEdge;
  ctx.fillRect(0, 52, FIELD.width, 1);

  // HP: the live combat pool while a fight is open, so the bar never lags the fight
  const hp = run.combat ? run.combat.player.hp : run.hp;
  const maxHp = run.combat ? run.combat.player.maxHp : run.maxHp;
  text(ctx, 'HP', 18, 22, { size: 10, color: PALETTE.boneDim, font: FONT.mono });
  bar(ctx, 18, 28, 148, 12, hp, maxHp, PALETTE.hpBright);
  text(ctx, `${hp}/${maxHp}`, 172, 39, { size: 13, color: PALETTE.bone, weight: '600', font: FONT.mono });

  // Gold
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(250, 33, 7, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, `${run.gold}`, 262, 39, { size: 13, color: PALETTE.goldBright, weight: '600', font: FONT.mono });
  text(ctx, 'GOLD', 250, 18, { size: 10, color: PALETTE.boneDim, font: FONT.mono });

  // Floor
  text(ctx, 'FLOOR', 340, 18, { size: 10, color: PALETTE.boneDim, font: FONT.mono });
  text(ctx, `${Math.max(1, run.floor)}/${MAP.floors}`, 340, 39, { size: 13, color: PALETTE.bone, weight: '600', font: FONT.mono });

  // Seed
  text(ctx, 'SEED', 430, 18, { size: 10, color: PALETTE.boneDim, font: FONT.mono });
  text(ctx, `${run.seed}`, 430, 39, { size: 13, color: PALETTE.bone, font: FONT.mono });

  // Deck
  text(ctx, 'DECK', 540, 18, { size: 10, color: PALETTE.boneDim, font: FONT.mono });
  text(ctx, `${run.deck.length}`, 540, 39, { size: 13, color: PALETTE.bone, weight: '600', font: FONT.mono });

  // Relics
  text(ctx, 'RELICS', 620, 18, { size: 10, color: PALETTE.boneDim, font: FONT.mono });
  const relicStart = 618;
  const maxRelics = 12;
  run.relics.slice(0, maxRelics).forEach((id, index) => {
    const relic = RELIC_BY_ID.get(id);
    const x = relicStart + index * 26;
    ctx.fillStyle = relic && relic.rarity === 'boss' ? PALETTE.gold : PALETTE.stoneLight;
    ctx.beginPath();
    ctx.roundRect(x, 26, 22, 20, 4);
    ctx.fill();
    ctx.strokeStyle = relic && relic.rarity === 'boss' ? PALETTE.goldBright : PALETTE.stoneEdge;
    ctx.stroke();
    text(ctx, (relic ? relic.name : id).slice(0, 1), x + 11, 41, { size: 11, color: PALETTE.bone, align: 'center', weight: '700' });
  });
  if (run.relics.length > maxRelics) text(ctx, `+${run.relics.length - maxRelics}`, relicStart + maxRelics * 26, 41, { size: 11, color: PALETTE.boneDim, font: FONT.mono });

  // Potions
  const potionX = 1000;
  text(ctx, 'POTIONS', potionX, 18, { size: 10, color: PALETTE.boneDim, font: FONT.mono });
  for (let i = 0; i < 3; i += 1) {
    const id = run.potions[i];
    const x = potionX + i * 30;
    ctx.beginPath();
    ctx.roundRect(x, 26, 24, 20, 6);
    ctx.fillStyle = id ? PALETTE.violetBright : PALETTE.stone;
    ctx.globalAlpha = id ? 0.9 : 0.5;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = PALETTE.stoneEdge;
    ctx.stroke();
  }

  // Title mark, right
  text(ctx, 'MAUSOLEUM', FIELD.width - 18, 24, { size: 13, color: PALETTE.gold, align: 'right', font: FONT.display, weight: '700' });
  text(ctx, 'OF WEIGHT', FIELD.width - 18, 40, { size: 10, color: PALETTE.boneDim, align: 'right', font: FONT.mono });
}


/** Combat HUD: energy, Burden, block, piles, and the enemy intents. */
export function drawCombatHud(ctx, combat, run) {
  const p = combat.player;
  // Left: player status
  const x = 18;
  const y = 100;
  ctx.fillStyle = 'rgba(16,13,24,0.86)';
  ctx.beginPath();
  ctx.roundRect(x - 6, y - 26, 332, 100, 6);
  ctx.fill();
  ctx.strokeStyle = PALETTE.stoneEdge;
  ctx.stroke();

  // Energy orb
  ctx.fillStyle = PALETTE.energy;
  ctx.beginPath();
  ctx.arc(x + 16, y + 2, 15, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, `${p.energy}`, x + 16, y + 7, { size: 15, color: '#1a1206', align: 'center', weight: '700', font: FONT.mono });
  // the exact energy grant, and every gain on top of it (chain, cards), never a stale maximum
  text(ctx, p.energyGained > 0 ? `${p.turnEnergy}+${p.energyGained}` : `OF ${p.turnEnergy}`, x + 16, y + 26, { size: 8, color: p.energyGained > 0 ? PALETTE.tealBright : PALETTE.boneDim, align: 'center', font: FONT.mono });

  // Block
  ctx.fillStyle = PALETTE.block;
  ctx.beginPath();
  ctx.moveTo(x + 62, y - 14);
  ctx.lineTo(x + 78, y - 8);
  ctx.lineTo(x + 78, y + 8);
  ctx.lineTo(x + 62, y + 16);
  ctx.lineTo(x + 46, y + 8);
  ctx.lineTo(x + 46, y - 8);
  ctx.closePath();
  ctx.fill();
  text(ctx, `${p.block}`, x + 62, y + 5, { size: 13, color: '#0d1420', align: 'center', weight: '700', font: FONT.mono });

  // Burden gauge: the segment width shrinks so the gauge and its exact count always fit the panel
  text(ctx, 'BURDEN', x + 96, y - 8, { size: 9, color: PALETTE.boneDim, font: FONT.mono });
  const segments = p.burdenCap;
  const segW = Math.min(12, Math.max(7, Math.floor(150 / segments)));
  for (let i = 0; i < segments; i += 1) {
    const filled = i < p.burden;
    const crush = i >= COMBAT.crushAt;
    ctx.fillStyle = filled ? (crush ? PALETTE.burdenHot : PALETTE.burden) : PALETTE.stoneLight;
    ctx.fillRect(x + 96 + i * segW, y - 1, segW - 3, 12);
    if (crush) {
      ctx.strokeStyle = filled ? PALETTE.bloodBright : PALETTE.blood;
      ctx.strokeRect(x + 96.5 + i * segW, y - 0.5, segW - 4, 11);
    }
  }
  text(ctx, `${p.burden}/${p.burdenCap}`, x + 96 + segments * segW + 6, y + 9, { size: 11, color: p.burden >= COMBAT.crushAt ? PALETTE.bloodBright : PALETTE.bone, font: FONT.mono });
  // the exact crush line, marked on the gauge and spelled out under it
  ctx.fillStyle = PALETTE.bloodBright;
  ctx.fillRect(x + 96 + COMBAT.crushAt * segW - 2, y - 5, 1.5, 20);
  const crushCost = p.crushPenalty > 0 ? `THIS TURN -${p.crushPenalty} ENERGY` : `-${COMBAT.crushEnergyLoss} ENERGY -${COMBAT.crushDamage} HP`;
  text(ctx, p.burden >= COMBAT.crushAt || p.crushPenalty > 0 ? `CRUSH AT ${COMBAT.crushAt} · ${crushCost}` : `CRUSH AT ${COMBAT.crushAt}`, x + 96, y + 22, { size: 9, color: p.burden >= COMBAT.crushAt || p.crushPenalty > 0 ? PALETTE.bloodBright : PALETTE.boneDim, font: FONT.mono, weight: '700' });

  // Statuses
  const STATUS_NAMES = { resolve: 'RESOLVE', ballast: 'BALLAST', regen: 'REGEN', thorns: 'THORNS', vulnerable: 'VULN', weak: 'WEAK', frail: 'FRAIL' };
  const statuses = Object.entries(p.statuses).filter(([, value]) => value > 0);
  let sx = x;
  for (const [key, value] of statuses) {
    pill(ctx, sx, y + 36, 62, 14, key === 'resolve' ? 'rgba(79,158,154,0.35)' : PALETTE.stoneLight);
    text(ctx, `${STATUS_NAMES[key] || key.toUpperCase()} ${value}`, sx + 31, y + 46, { size: 8, color: key === 'resolve' ? PALETTE.teal : PALETTE.bone, align: 'center', font: FONT.mono });
    sx += 66;
  }

  // Right: piles
  const px = FIELD.width - 18;
  text(ctx, `DRAW ${combat.drawPile.length}`, px, y - 8, { size: 11, color: PALETTE.boneDim, align: 'right', font: FONT.mono });
  text(ctx, `DISCARD ${combat.discardPile.length}`, px, y + 8, { size: 11, color: PALETTE.boneDim, align: 'right', font: FONT.mono });
  text(ctx, `HAND ${combat.hand.length}`, px, y + 24, { size: 11, color: PALETTE.boneDim, align: 'right', font: FONT.mono });
  text(ctx, `EXHAUST ${combat.exhaustPile.length}`, px, y + 40, { size: 11, color: PALETTE.boneDim, align: 'right', font: FONT.mono });
  // the piles always add up to the deck, and the next reshuffle is counted exactly
  const total = combat.drawPile.length + combat.discardPile.length + combat.hand.length + combat.exhaustPile.length;
  const left = Math.max(0, combat.drawPile.length);
  text(ctx, `= ${total} CARDS`, px, y + 56, { size: 10, color: PALETTE.bone, align: 'right', font: FONT.mono });
  if (combat.discardPile.length > 0) text(ctx, left > 0 ? `RESHUFFLE IN ${left}` : 'RESHUFFLE NEXT DRAW', px, y + 70, { size: 10, color: left > 0 ? PALETTE.boneDim : PALETTE.tealBright, align: 'right', font: FONT.mono });
  text(ctx, `TURN ${combat.turn}`, px, y - 24, { size: 11, color: PALETTE.gold, align: 'right', font: FONT.mono });
  // the chain: cards played this turn, and exactly when the next payoff lands
  const nextPayoff = Math.ceil((combat.chain + 1) / 3) * 3;
  text(ctx, `CHAIN ${combat.chain}`, x, y + 68, { size: 11, color: combat.chain > 0 ? PALETTE.tealBright : PALETTE.boneDim, font: FONT.mono, weight: '700' });
  text(ctx, `· +1 ENERGY AT ${nextPayoff}`, x + 58, y + 68, { size: 10, color: PALETTE.boneDim, font: FONT.mono });
}

/** The Echo Gate: a real meter of the fight. Every third card opens it; the next card runs twice. */
export function drawEchoGate(ctx, combat, x, y, w) {
  const open = !!combat.echoOpen;
  const filled = open ? COMBAT.echoGate : (combat.echoGate || 0);
  ctx.fillStyle = open ? 'rgba(40,26,18,0.92)' : 'rgba(16,13,24,0.86)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, 46, 5);
  ctx.fill();
  ctx.strokeStyle = open ? PALETTE.goldBright : PALETTE.stoneEdge;
  ctx.lineWidth = open ? 1.6 : 1;
  ctx.stroke();
  text(ctx, 'ECHO GATE', x + 8, y + 13, { size: 9, color: open ? PALETTE.goldBright : PALETTE.boneDim, font: FONT.mono, weight: '700' });
  // the pips: one per card, lit as the meter fills, all lit while the gate is open
  const pipW = 14;
  for (let i = 0; i < COMBAT.echoGate; i += 1) {
    const px = x + 8 + i * (pipW + 4);
    const lit = i < filled;
    ctx.fillStyle = lit ? (open ? PALETTE.goldBright : PALETTE.tealBright) : PALETTE.stoneLight;
    ctx.fillRect(px, y + 20, pipW, 8);
    if (lit) {
      ctx.strokeStyle = open ? PALETTE.gold : PALETTE.teal;
      ctx.strokeRect(px + 0.5, y + 20.5, pipW - 1, 7);
    }
  }
  text(ctx, open ? `${COMBAT.echoGate}/${COMBAT.echoGate} · NEXT CARD RUNS TWICE` : `${combat.echoGate || 0}/${COMBAT.echoGate} · +1 PER CARD`, x + 8, y + 41, { size: 8.5, color: open ? PALETTE.goldBright : PALETTE.bone, font: FONT.mono, weight: open ? '700' : '400' });
  if (combat.echoes > 0) text(ctx, `ECHOED ${combat.echoes}`, x + w - 8, y + 13, { size: 8.5, color: PALETTE.tealBright, align: 'right', font: FONT.mono });
}

/** Enemy intent chips, drawn above each enemy by the renderer. */
export function drawIntent(ctx, enemy, combat, x, y) {
  const intent = intentOf(enemy, combat);
  const color = intent.kind === 'attack' ? PALETTE.intentAttack : intent.kind === 'defend' ? PALETTE.intentDefend : intent.kind === 'buff' ? PALETTE.intentBuff : intent.kind === 'debuff' ? PALETTE.intentDebuff : PALETTE.intentUnknown;
  // the chip is measured from its own text, so a name or a number is never cut off
  const label = intent.label;
  ctx.font = `700 13px ${FONT.mono}`;
  const labelW = ctx.measureText(label).width;
  ctx.font = `9px ${FONT.mono}`;
  const detailW = ctx.measureText(intent.detail).width;
  const w = Math.max(84, Math.ceil(Math.max(labelW + 26, detailW + 14)));
  ctx.fillStyle = 'rgba(10,8,16,0.9)';
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - 23, w, 46, 5);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // intent glyph
  ctx.fillStyle = color;
  const gx = x - w / 2 + 14;
  if (intent.kind === 'attack') {
    ctx.beginPath();
    ctx.moveTo(gx - 5, y - 4);
    ctx.lineTo(gx + 5, y - 12);
    ctx.lineTo(gx + 5, y + 4);
    ctx.closePath();
    ctx.fill();
  } else if (intent.kind === 'defend') {
    ctx.fillRect(gx - 4, y - 10, 9, 12);
  } else {
    ctx.beginPath();
    ctx.arc(gx + 1, y - 4, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  text(ctx, label, x + 8, y - 5, { size: 13, color, align: 'center', weight: '700', font: FONT.mono });
  const detail = intent.kind === 'attack' && intent.net < intent.total ? `${intent.detail} · → ${intent.net} HP` : intent.detail;
  text(ctx, detail, x, y + 12, { size: 9, color: PALETTE.bone, align: 'center', font: FONT.mono, maxWidth: w - 10 });
}

/** The exact plan for the enemies' turn: incoming = Block + Resolve + HP, in that order. */
export function drawPlan(ctx, combat, x, y, w) {
  const p = combat.player;
  let total = 0;
  let blocked = 0;
  let soaked = 0;
  let hp = 0;
  for (const enemy of combat.enemies) {
    if (enemy.dead) continue;
    const intent = intentOf(enemy, combat);
    if (intent.kind !== 'attack') continue;
    total += intent.total;
    blocked += intent.blocked;
    soaked += intent.soaked;
    hp += intent.net;
  }
  ctx.fillStyle = 'rgba(16,13,24,0.86)';
  ctx.beginPath();
  ctx.roundRect(x, y - 12, w, 20, 4);
  ctx.fill();
  ctx.strokeStyle = total > 0 ? PALETTE.blood : PALETTE.stoneEdge;
  ctx.lineWidth = 1;
  ctx.stroke();
  text(ctx, 'PLAN', x + 7, y + 2, { size: 9, color: PALETTE.boneDim, font: FONT.mono, weight: '700' });
  if (total === 0) {
    text(ctx, 'NO INCOMING ATTACK THIS TURN', x + 42, y + 2, { size: 9, color: PALETTE.tealBright, font: FONT.mono });
    return;
  }
  text(ctx, `INCOMING ${total} = BLOCK ${blocked} + ${soaked > 0 ? `RESOLVE ${soaked} + ` : ''}HP ${hp}`, x + 42, y + 2, { size: 9, color: hp > 0 ? PALETTE.bloodBright : PALETTE.tealBright, font: FONT.mono, weight: '700' });
  text(ctx, `${p.hp} → ${Math.max(0, p.hp - hp)} HP`, x + w - 7, y + 2, { size: 9, color: hp > 0 ? PALETTE.bloodBright : PALETTE.tealBright, align: 'right', font: FONT.mono });
}

/** The combat log, in the left column under the status panel and the chain, clear of the hand. */
export function drawLog(ctx, lines, y0 = 238) {
  const shown = lines.slice(-5);
  text(ctx, 'LOG', 18, y0, { size: 9, color: PALETTE.boneDim, font: FONT.mono });
  let y = y0 + 16;
  for (const line of shown) {
    text(ctx, line.length > 50 ? `${line.slice(0, 49)}\u2026` : line, 18, y, { size: 9, color: PALETTE.boneDim, font: FONT.mono });
    y += 12;
  }
}

/** The named relic tray: every relic that is working for you, by name, in the free right column. */
export function drawRelicTray(ctx, run, x, y) {
  const shown = run.relics.slice(0, 12);
  text(ctx, `RELIC TRAY  ·  ${run.relics.length}`, x, y, { size: 10, color: PALETTE.boneDim, font: FONT.mono });
  let ry = y + 18;
  for (const id of shown) {
    const relic = RELIC_BY_ID.get(id);
    const color = relic && relic.rarity === 'boss' ? PALETTE.goldBright : relic && relic.rarity === 'rare' ? PALETTE.violetBright : PALETTE.bone;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x + 5, ry - 7);
    ctx.lineTo(x + 10, ry - 2);
    ctx.lineTo(x + 5, ry + 3);
    ctx.lineTo(x, ry - 2);
    ctx.closePath();
    ctx.fill();
    text(ctx, (relic ? relic.name : id).toUpperCase(), x + 16, ry, { size: 10, color, font: FONT.mono });
    ry += 16;
  }
  if (run.relics.length > shown.length) text(ctx, `+${run.relics.length - shown.length} MORE`, x + 16, ry, { size: 9, color: PALETTE.boneDim, font: FONT.mono });
}

/** A thin progress ribbon of the whole descent across the bottom of the map screen. */
export function drawDescentRibbon(ctx, run) {
  const y = FIELD.height - 34;
  const w = FIELD.width - 80;
  const x = 40;
  ctx.fillStyle = PALETTE.stone;
  ctx.fillRect(x, y, w, 6);
  for (let floor = 1; floor <= MAP.floors; floor += 1) {
    const fx = x + ((floor - 1) / (MAP.floors - 1)) * w;
    const reached = floor <= Math.max(1, run.floor);
    ctx.fillStyle = floor === MAP.bossFloor ? PALETTE.gold : reached ? PALETTE.bone : PALETTE.stoneEdge;
    ctx.beginPath();
    ctx.arc(fx, y + 3, floor === MAP.bossFloor ? 5 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  const left = Math.max(0, MAP.bossFloor - Math.max(1, run.floor));
  // the road, named under the bar: what it is, where it starts and ends, and how far is left
  text(ctx, 'ENTRY', x, y + 22, { size: 9, color: PALETTE.boneDim, font: FONT.mono });
  text(ctx, 'THE WEIGHT', x + w, y + 22, { size: 9, color: PALETTE.gold, align: 'right', font: FONT.mono });
  text(ctx, `THE ROAD  ·  FLOOR ${Math.max(1, run.floor)}/${MAP.floors}  ·  ${left} TO THE WEIGHT`, x + w / 2, y + 22, { size: 9, color: left === 0 ? PALETTE.goldBright : PALETTE.bone, align: 'center', font: FONT.mono, weight: '600' });
}
