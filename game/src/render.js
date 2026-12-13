// The renderer: draws every screen onto the 1280x720 field. Each screen is a function;
// `draw(state)` picks one. No screen reads the mouse or keyboard -- input.js does that and
// stores hit regions in `state.regions`, which the renderer fills as it draws.

import { FIELD, PALETTE, FONT, ORDER_COLORS, ORDER_NAMES, ROOM, MAP, TITLE, SUBTITLE, COMBAT, RUN } from './config.js';
import { RELIC_BY_ID } from './relics.js';
import { CARD_BY_ID } from './cards.js';
import { ENEMY_BY_ID } from './enemies.js';
import { CHAMBERS } from './chambers.js';
import { drawTopBar, drawCombatHud, drawIntent, drawLog, drawDescentRibbon, drawRelicTray, drawPlan, drawEchoGate } from './hud.js';
import { intentOf, cardCost, previewCard } from './combat.js';
import { mendAmount } from './run.js';
import { forkPrices, priceLine, incomingLine, spoilLine, rivalGhost } from './racing.js';

const region = (state, id, x, y, w, h, data = {}) => {
  state.regions.push({ id, x, y, w, h, ...data });
};

function text(ctx, value, x, y, { size = 14, color = PALETTE.bone, font = FONT.body, align = 'left', weight = '400', baseline = 'alphabetic', alpha = 1, maxWidth } = {}) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillText(value, x, y, maxWidth);
  ctx.restore();
}

function wrap(ctx, value, x, y, maxWidth, lineHeight, opts = {}) {
  const words = value.split(' ');
  let line = '';
  let cy = y;
  ctx.font = `${opts.weight || '400'} ${opts.size || 14}px ${opts.font || FONT.body}`;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      text(ctx, line, x, cy, opts);
      line = word;
      cy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) text(ctx, line, x, cy, opts);
  return cy + lineHeight;
}

function button(ctx, state, id, label, x, y, w, h, { color = PALETTE.gold, fill = 'rgba(24,20,32,0.9)', size = 15, disabled = false, data = {} } = {}) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 5);
  ctx.fill();
  ctx.strokeStyle = disabled ? PALETTE.stoneEdge : color;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + size * 0.35, { size, color: disabled ? PALETTE.ash : color, align: 'center', weight: '600' });
  if (!disabled) region(state, id, x, y, w, h, data);
}

function panel(ctx, x, y, w, h, { fill = 'rgba(20,17,28,0.92)', edge = PALETTE.stoneEdge } = {}) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = edge;
  ctx.lineWidth = 1;
  ctx.stroke();
}

function background(ctx, t, light = 0.05) {
  const bright = light > 0.1;
  const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  if (bright) {
    // the cover's material: candlelit stone instead of the plain night vault
    g.addColorStop(0, '#171221');
    g.addColorStop(0.5, '#1b1420');
    g.addColorStop(1, '#231826');
  } else {
    g.addColorStop(0, '#0b0a12');
    g.addColorStop(0.55, '#0d0b14');
    g.addColorStop(1, '#120e17');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  if (bright) {
    // stone courses: block seams with a lit top edge, so the wall reads as masonry
    for (let row = 0; row < 7; row += 1) {
      const y = 72 + row * 82;
      ctx.fillStyle = 'rgba(255,226,178,0.05)';
      ctx.fillRect(0, y, FIELD.width, 2);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(0, y + 2, FIELD.width, 3);
      for (let col = 0; col < 9; col += 1) {
        const x = ((row % 2) * 64 + col * 128 + 40) % FIELD.width;
        ctx.fillStyle = 'rgba(0,0,0,0.18)';
        ctx.fillRect(x, y - 3, 2, 82);
      }
    }
    // dust motes drifting in the candlelight, deterministic in time
    for (let i = 0; i < 90; i += 1) {
      const seed = Math.sin(i * 12.9898) * 43758.5453;
      const sx = (seed - Math.floor(seed)) * FIELD.width;
      const sy = ((seed * 7.13 - Math.floor(seed * 7.13)) * FIELD.height + t * (6 + (i % 5))) % FIELD.height;
      const a = 0.05 + 0.09 * ((i % 7) / 7);
      ctx.fillStyle = `rgba(232,206,150,${a})`;
      ctx.fillRect(sx, sy, 1.6, 1.6);
    }
  }
  // faint vault lines
  ctx.strokeStyle = 'rgba(58,51,72,0.28)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 9; i += 1) {
    const x = 120 + i * 130;
    ctx.beginPath();
    ctx.moveTo(x, 60);
    ctx.lineTo(x, FIELD.height);
    ctx.stroke();
  }
  for (let i = 0; i < 6; i += 1) {
    const y = 120 + i * 100;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(FIELD.width, y);
    ctx.stroke();
  }
  // candle glow: a chamber can burn brighter (the cover scene does)
  const glow = ctx.createRadialGradient(640, 300, 40, 640, 300, bright ? 760 : 520);
  glow.addColorStop(0, `rgba(216,168,79,${light})`);
  glow.addColorStop(0.5, `rgba(196,132,64,${light * (bright ? 0.5 : 0.3)})`);
  glow.addColorStop(1, 'rgba(216,168,79,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // vignette: the field sinks into the dark at its edges
  const vig = ctx.createRadialGradient(640, 340, 240, 640, 340, 780);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, `rgba(0,0,0,${bright ? 0.26 : 0.5})`);
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
}

/** The plate's frame: a ruled edge and four corner marks, over every screen. */
function frame(ctx) {
  ctx.save();
  ctx.strokeStyle = 'rgba(216,168,79,0.18)';
  ctx.lineWidth = 1;
  ctx.strokeRect(8.5, 8.5, FIELD.width - 17, FIELD.height - 17);
  ctx.strokeStyle = 'rgba(216,168,79,0.55)';
  ctx.lineWidth = 2;
  const corner = 18;
  const corners = [[8, 8, 1, 1], [FIELD.width - 8, 8, -1, 1], [8, FIELD.height - 8, 1, -1], [FIELD.width - 8, FIELD.height - 8, -1, -1]];
  for (const [cx, cy, sx, sy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx + sx * corner, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + sy * corner);
    ctx.stroke();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- title

function drawTitle(ctx, state) {
  background(ctx, state.time, state.light);
  const cx = FIELD.width / 2;
  text(ctx, 'MAUSOLEUM', cx, 200, { size: 76, color: PALETTE.bone, align: 'center', font: FONT.display, weight: '700' });
  text(ctx, 'OF WEIGHT', cx, 268, { size: 46, color: PALETTE.gold, align: 'center', font: FONT.display, weight: '400' });
  text(ctx, SUBTITLE, cx, 304, { size: 15, color: PALETTE.boneDim, align: 'center', font: FONT.mono });

  // hanging plumb
  const swing = Math.sin(state.time * 0.9) * 0.18;
  const px = cx + 380;
  ctx.strokeStyle = PALETTE.boneDim;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(px, 0);
  ctx.lineTo(px + Math.sin(swing) * 180, 300);
  ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.moveTo(px + Math.sin(swing) * 180 - 12, 300);
  ctx.lineTo(px + Math.sin(swing) * 180 + 12, 300);
  ctx.lineTo(px + Math.sin(swing) * 180, 340);
  ctx.closePath();
  ctx.fill();

  button(ctx, state, 'start', 'BEGIN THE DESCENT', cx - 150, 380, 300, 52, { size: 18 });
  button(ctx, state, 'codex', 'CODEX', cx - 150, 446, 145, 44, { color: PALETTE.boneDim });
  button(ctx, state, 'help', 'HOW TO PLAY', cx + 5, 446, 145, 44, { color: PALETTE.boneDim });

  // the spec: every count read from the data, never a hand-typed number, under a named header
  text(ctx, 'THE SPEC', cx, 524, { size: 10, color: PALETTE.gold, align: 'center', font: FONT.mono, weight: '700' });
  text(ctx, `${CARD_BY_ID.size} CARDS · ${RELIC_BY_ID.size} RELICS · ${ENEMY_BY_ID.size} ENEMIES · ${CHAMBERS.length} CHAMBERS`, cx, 546, { size: 12, color: PALETTE.boneDim, align: 'center', font: FONT.mono });
  text(ctx, `${MAP.floors} FLOORS · ONE BOSS · THE WEIGHT`, cx, 566, { size: 12, color: PALETTE.gold, align: 'center', font: FONT.mono });
  text(ctx, 'the descent only goes up', cx, 650, { size: 11, color: PALETTE.ash, align: 'center', font: FONT.mono });
}

// ---------------------------------------------------------------- map

function drawMap(ctx, state) {
  const run = state.run;
  background(ctx, state.time, state.light);
  drawTopBar(ctx, run, 'map');
  const map = run.map;
  const left = 120;
  const right = FIELD.width - 120;
  const bottom = 512;
  const top = 112;
  const floorGap = (bottom - top) / (MAP.floors - 1);
  const colX = (col) => left + (col / 4) * (right - left);

  const pos = (node) => ({ x: colX(node.col), y: bottom - (node.floor - 1) * floorGap });

  // the plan ledger: exact numbers about the run and the road left, all read from the data
  const deckMath = run.deck.reduce((acc, card) => {
    acc.cost += card.cost || 0;
    acc.weight += card.weight || 0;
    let varies = false;
    for (const [op, a, b] of card.fx || []) {
      if (op === 'dmg') acc.atk += a;
      else if (op === 'hit') acc.atk += a * (b || 1);
      else if (op === 'block') acc.blk += a;
      else if (op === 'if' || op === 'dmgPerBurden' || op === 'dmgPerCard' || op === 'dmgPerStatus' || op === 'shedDmg' || op === 'blockPerBurden') varies = true;
    }
    if (varies) acc.varies += 1;
    return acc;
  }, { cost: 0, weight: 0, atk: 0, blk: 0, varies: 0 });
  const floorsLeft = Math.max(0, MAP.bossFloor - Math.max(1, run.floor));
  const nextCounts = {};
  for (const id of run.reachable) {
    const node = map.nodes.get(id);
    if (node) nextCounts[ROOM[node.type].short] = (nextCounts[ROOM[node.type].short] || 0) + 1;
  }
  const nextLine = Object.entries(nextCounts).map(([name, count]) => `${name} ${count}`).join('  ');
  text(ctx, `PLAN  ·  FLOOR ${Math.max(1, run.floor)}/${MAP.floors}  ·  ${floorsLeft} TO THE WEIGHT  ·  HP ${run.hp}/${run.maxHp}  ·  GOLD ${run.gold}`, FIELD.width / 2, 68, { size: 11, color: PALETTE.bone, align: 'center', font: FONT.mono });
  text(ctx, `DECK ${run.deck.length}  ·  AVG COST ${run.deck.length ? (deckMath.cost / run.deck.length).toFixed(2) : '0.00'}  ·  WEIGHT ${deckMath.weight}  ·  RAW ATK ${deckMath.atk}  ·  RAW BLK ${deckMath.blk}${deckMath.varies ? `  ·  ${deckMath.varies} VARY` : ''}${nextLine ? `  ·  NEXT ${nextLine}` : ''}`, FIELD.width / 2, 83, { size: 10, color: PALETTE.gold, align: 'center', font: FONT.mono });
  const here = run.map.nodes.get(run.currentNodeId);
  if (run.chamber && here) {
    // one line, top right: the room you stand in and the chamber that holds it
    text(ctx, `${run.chamber.name.toUpperCase()}  ·  ${ROOM[here.type].name}`, FIELD.width - 40, 104, { size: 10, color: PALETTE.bone, align: 'right', font: FONT.mono });
  }


  // edges: a sealed road is cut, drawn as a dashed ghost that goes nowhere
  for (const node of map.nodes.values()) {
    const from = pos(node);
    const cut = run.sealed && run.sealed.includes(node.id);
    for (const edgeId of node.edges) {
      const target = map.nodes.get(edgeId);
      const to = pos(target);
      const active = run.reachable.includes(edgeId) && run.currentNodeId === node.id;
      ctx.save();
      if (cut) ctx.setLineDash([3, 6]);
      ctx.strokeStyle = cut ? 'rgba(111,106,125,0.22)' : active ? PALETTE.gold : 'rgba(90,82,106,0.45)';
      ctx.lineWidth = active ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
      ctx.restore();
    }
  }

  // nodes
  for (const node of map.nodes.values()) {
    const { x, y } = pos(node);
    const info = ROOM[node.type];
    const reachable = run.reachable.includes(node.id);
    const here = run.currentNodeId === node.id;
    const visited = node.visited;
    const sealed = run.sealed && run.sealed.includes(node.id);
    const scry = run.relics.includes('astronomers-eye') && node.floor === run.floor + 1;
    const r = (node.type === 'boss' ? 17 : node.type === 'elite' ? 12 : 9) + (scry ? 2 : 0);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = sealed ? '#131019' : visited ? '#2a2434' : reachable ? info.color : '#1d1926';
    ctx.fill();
    ctx.strokeStyle = sealed ? 'rgba(111,106,125,0.4)' : here ? PALETTE.goldBright : reachable ? PALETTE.bone : 'rgba(90,82,106,0.5)';
    ctx.lineWidth = here ? 2.5 : reachable ? 1.6 : 1;
    ctx.stroke();
    if (sealed) {
      // the road not taken, struck: it can never be entered
      ctx.strokeStyle = 'rgba(224,88,88,0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - r * 0.7, y - r * 0.7);
      ctx.lineTo(x + r * 0.7, y + r * 0.7);
      ctx.moveTo(x + r * 0.7, y - r * 0.7);
      ctx.lineTo(x - r * 0.7, y + r * 0.7);
      ctx.stroke();
    }
    if (node.type === 'boss') {
      ctx.fillStyle = PALETTE.gold;
      text(ctx, 'W', x, y + 6, { size: 16, color: '#1a1206', align: 'center', weight: '700', font: FONT.display });
    }
    if (node.type === 'rest') {
      ctx.fillStyle = PALETTE.teal;
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    if (node.type === 'shop') {
      ctx.fillStyle = PALETTE.goldBright;
      ctx.fillRect(x - 3, y - 3, 6, 6);
    }
    if (node.type === 'event') {
      ctx.strokeStyle = PALETTE.violetBright;
      ctx.beginPath();
      ctx.moveTo(x, y - 4);
      ctx.lineTo(x + 4, y);
      ctx.lineTo(x, y + 4);
      ctx.lineTo(x - 4, y);
      ctx.closePath();
      ctx.stroke();
    }
    if (node.type === 'elite') {
      ctx.fillStyle = PALETTE.bloodBright;
      ctx.beginPath();
      ctx.moveTo(x, y - 4);
      ctx.lineTo(x + 4, y + 3);
      ctx.lineTo(x - 4, y + 3);
      ctx.closePath();
      ctx.fill();
    }
    if (scry) {
      text(ctx, ROOM[node.type].short, x, y - r - 5, { size: 8, color: PALETTE.violetBright, align: 'center', font: FONT.mono, weight: '700' });
    }
    if (reachable) {
      const hovered = state.hover && state.hover.id === 'node' && state.hover.nodeId === node.id;
      if (hovered) {
        ctx.strokeStyle = PALETTE.goldBright;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(x, y, r + 6, 0, Math.PI * 2);
        ctx.stroke();
      }
      region(state, 'node', x - 14, y - 14, 28, 28, { nodeId: node.id });
      if (node.edges.length > 1) {
        text(ctx, 'FORK', x, y + r + 13, { size: 8, color: hovered ? PALETTE.goldBright : PALETTE.gold, align: 'center', font: FONT.mono, weight: '700' });
      }
    } else if (!visited && !here && !sealed && node.edges.length > 1 && node.floor > run.floor) {
      // a fork further up the descent: where a path will split
      text(ctx, 'FORK', x, y + r + 11, { size: 7, color: 'rgba(216,168,79,0.45)', align: 'center', font: FONT.mono });
    }
  }

  // floor labels
  for (let floor = 1; floor <= MAP.floors; floor += 4) {
    const y = bottom - (floor - 1) * floorGap;
    text(ctx, `${floor}`, 92, y + 4, { size: 10, color: PALETTE.ash, align: 'right', font: FONT.mono });
  }

  // legend, along the bottom so the top keeps its ledger
  const legend = [['battle', 'VIGIL'], ['elite', 'CHAPEL'], ['event', 'LEDGER'], ['shop', 'RELICS'], ['rest', 'REST'], ['boss', 'THE WEIGHT']];
  let lx = 40;
  for (const [type, label] of legend) {
    ctx.fillStyle = ROOM[type].color;
    ctx.beginPath();
    ctx.arc(lx, 530, 4, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, label, lx + 9, 533, { size: 9, color: PALETTE.boneDim, font: FONT.mono });
    lx += 92;
  }
  text(ctx, `THE SPEC  ·  ${CARD_BY_ID.size} CARDS  ·  ${RELIC_BY_ID.size} RELICS  ·  ${ENEMY_BY_ID.size} ENEMIES  ·  ${CHAMBERS.length} CHAMBERS  ·  CODEX ${CARD_BY_ID.size + RELIC_BY_ID.size + ENEMY_BY_ID.size + CHAMBERS.length}`, FIELD.width - 40, 533, { size: 9, color: PALETTE.ash, align: 'right', font: FONT.mono });

  drawDescentRibbon(ctx, run);

  // the bottom band, one frame for the whole loop: the rival strip on top, then the fork with
  // both branches priced by the real code side by side, then the exact-math ledger under both.
  const prices = run.reachable.length >= 2 ? forkPrices(run) : [];
  const ghost = rivalGhost(run);
  const bandY = 552;
  const x0 = 40;
  const bandW = FIELD.width - 80;

  // the rival ghost: a named shade on the same mausoleum, with exact numbers, racing you
  const ghostLine = ghost.dead ? `FALLEN F${ghost.floor}` : ghost.won ? 'AT THE WEIGHT' : `F${ghost.floor} · HP ${ghost.hp}/${ghost.maxHp}`;
  const floorDelta = ghost.floor - Math.max(1, run.floor);
  const race = floorDelta > 0 ? `${floorDelta} AHEAD OF YOU` : floorDelta < 0 ? `YOU LEAD BY ${-floorDelta}` : 'NECK AND NECK';
  const sealed = run.sealed || [];
  text(ctx, `RIVAL  ·  ${ghost.name}  ·  ${ghostLine}  ·  ${race}  ·  DECK ${ghost.deck} · RELICS ${ghost.relics}  ·  ONE ROOM PER ROOM YOU ENTER, SAME SEED`, x0, bandY, { size: 10.5, color: ghost.dead ? PALETTE.ash : PALETTE.violetBright, font: FONT.mono, weight: '700' });
  text(ctx, `SEALED  ·  ${sealed.length} ROAD${sealed.length === 1 ? '' : 'S'} STRUCK  ·  THE ONE YOU LEAVE IS NEVER ENTERED`, x0 + bandW, bandY, { size: 9.5, color: sealed.length ? PALETTE.bloodBright : PALETTE.ash, align: 'right', font: FONT.mono });

  if (prices.length === 2) {
    const w = (bandW - 12) / 2;
    text(ctx, `A FORK IN THE ROAD  ·  BOTH BRANCHES PRICED BY THE REAL CODE  ·  CLICK ONE TO TAKE IT`, x0 + bandW / 2, bandY + 18, { size: 10.5, color: PALETTE.gold, align: 'center', font: FONT.mono, weight: '700' });
    prices.forEach((price, index) => {
      const x = x0 + index * (w + 12);
      const y = bandY + 24;
      panel(ctx, x, y, w, 56, { fill: 'rgba(18,15,26,0.94)', edge: index === 0 ? PALETTE.bone : PALETTE.gold });
      const side = index === 0 ? 'LEFT' : 'RIGHT';
      text(ctx, priceLine(price, side), x + 10, y + 19, { size: 11.5, color: PALETTE.bone, font: FONT.mono, maxWidth: w - 20 });
      text(ctx, incomingLine(price), x + 10, y + 34, { size: 10.5, color: index === 0 ? PALETTE.boneDim : PALETTE.bone, font: FONT.mono, maxWidth: w - 20 });
      text(ctx, spoilLine(price), x + 10, y + 48, { size: 10, color: index === 0 ? PALETTE.boneDim : PALETTE.goldBright, font: FONT.mono, maxWidth: w - 20 });
      region(state, 'node', x, y, w, 56, { nodeId: price.id });
    });
  } else {
    text(ctx, run.reachable.length ? 'CHOOSE A PATH UP' : 'THE TOP', x0 + bandW / 2, bandY + 40, { size: 13, color: PALETTE.gold, align: 'center', font: FONT.mono });
  }

  // the exact-math ledger: the same identities the end screen proves, under the whole band
  text(ctx, `LEDGER  ·  GOLD ${run.startGold ?? 0} + ${run.stats.goldEarned} EARNED - ${run.stats.goldSpent} SPENT = ${run.gold}${(run.startGold ?? 0) + run.stats.goldEarned - run.stats.goldSpent === run.gold ? '  BALANCED' : ''}  ·  HP ${run.stats.hpHealed} HEALED - ${run.stats.hpLost} LOST = ${run.hp}  ·  PROOF ${runProof(run)}`, x0 + bandW / 2, bandY + 94, { size: 11, color: PALETTE.bone, align: 'center', font: FONT.mono });
}

// ---------------------------------------------------------------- card

function cardFrame(ctx, state, card, x, y, w, h, { playable = true, hover = false, price = null, onClick = null, dim = false, cost = null } = {}) {
  const order = ORDER_COLORS[card.order] || ORDER_COLORS.neutral;
  ctx.save();
  if (dim) ctx.globalAlpha = 0.5;
  ctx.fillStyle = hover ? '#241f2e' : '#191520';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = hover && playable ? PALETTE.goldBright : order;
  ctx.lineWidth = hover ? 2.2 : 1.4;
  ctx.stroke();
  // header strip
  ctx.fillStyle = order;
  ctx.globalAlpha = (dim ? 0.5 : 1) * 0.85;
  ctx.beginPath();
  ctx.roundRect(x + 1, y + 1, w - 2, 26, { tl: 7, tr: 7, bl: 0, br: 0 });
  ctx.fill();
  ctx.globalAlpha = 1;
  text(ctx, card.name, x + 31, y + 18, { size: w < 132 ? 10.5 : w < 156 ? 12.5 : 13, color: '#f2ecdd', weight: '700', maxWidth: w - 38 });
  // cost
  ctx.fillStyle = '#0e0c14';
  ctx.beginPath();
  ctx.arc(x + 16, y + 14, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.stroke();
  const shownCost = cost === null ? card.cost : cost;
  text(ctx, `${shownCost}`, x + 16, y + 19, { size: 13, color: shownCost < card.cost ? PALETTE.tealBright : PALETTE.goldBright, align: 'center', weight: '700', font: FONT.mono });
  if (shownCost < card.cost) {
    text(ctx, `${card.cost}`, x + 29, y + 27, { size: 8, color: PALETTE.boneDim, font: FONT.mono });
    ctx.strokeStyle = PALETTE.boneDim;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 26, y + 24.5);
    ctx.lineTo(x + 33, y + 24.5);
    ctx.stroke();
  }
  // art well: the art takes a quarter of the card, so the sigil reads at a glance
  const artH = Math.round(h * 0.24);
  const artY = y + 32;
  ctx.fillStyle = 'rgba(10,8,16,0.7)';
  ctx.fillRect(x + 8, artY, w - 16, artH);
  ctx.strokeStyle = 'rgba(90,82,106,0.5)';
  ctx.strokeRect(x + 8.5, artY + 0.5, w - 17, artH - 1);
  // sigil
  const cx = x + w / 2;
  const cy = artY + artH / 2;
  const sigil = Math.max(1, Math.min(1.7, artH / 44)) * Math.min(1, w / 150);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(sigil, sigil);
  ctx.translate(-cx, -cy);
  ctx.strokeStyle = order;
  ctx.fillStyle = order;
  ctx.lineWidth = 1.6;
  if (card.type === 'attack') {
    ctx.beginPath();
    ctx.moveTo(cx - 12, cy + 9);
    ctx.lineTo(cx + 12, cy - 9);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + 12, cy - 9);
    ctx.lineTo(cx + 4, cy - 9);
    ctx.lineTo(cx + 12, cy - 1);
    ctx.closePath();
    ctx.fill();
  } else if (card.type === 'skill') {
    ctx.beginPath();
    ctx.arc(cx, cy, 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (card.type === 'power') {
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
      const px = cx + Math.cos(a) * 12;
      const py = cy + Math.sin(a) * 12;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(cx, cy - 11);
    ctx.lineTo(cx + 8, cy);
    ctx.lineTo(cx, cy + 11);
    ctx.lineTo(cx - 8, cy);
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
  // text, clipped to the card so a long card never spills over its footer
  const textTop = artY + artH + 5;
  const textSize = w < 132 ? 11 : w < 156 ? 13 : 14.5;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 4, textTop, w - 8, h - (textTop - y) - 16);
  ctx.clip();
  wrap(ctx, card.text, x + 9, textTop + 10, w - 18, textSize + 2.5, { size: textSize, color: PALETTE.bone, font: FONT.body });
  ctx.restore();
  // footer
  text(ctx, `${ORDER_NAMES[card.order] || ''}`, x + 9, y + h - 8, { size: 8.5, color: PALETTE.boneDim, font: FONT.mono });
  text(ctx, card.upgraded ? 'UPGRADED' : '', x + w - 9, y + h - 8, { size: 8.5, color: PALETTE.gold, align: 'right', font: FONT.mono });
  if (card.weight) {
    ctx.fillStyle = PALETTE.burden;
    for (let i = 0; i < Math.min(card.weight, 3); i += 1) {
      ctx.beginPath();
      ctx.arc(x + w - 12 - i * 7, y + 8, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (price !== null) {
    text(ctx, `${price}g`, x + w / 2, y + h + 14, { size: 11, color: PALETTE.goldBright, align: 'center', font: FONT.mono, weight: '600' });
  }
  ctx.restore();
  if (onClick && playable) region(state, onClick, x, y, w, h);
}

// ---------------------------------------------------------------- combat

function drawEnemy(ctx, state, enemy, x, y, scale = 1) {
  const combat = state.run.combat;
  const hue = enemy.def.hue;
  const size = 54 * scale;
  // body
  ctx.save();
  ctx.translate(x, y);
  if (enemy.dead) {
    ctx.globalAlpha = 0.25;
  }
  const bob = Math.sin(state.time * 2 + enemy.slot) * 3;
  ctx.translate(0, bob);
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(0, size * 0.9, size * 0.7, size * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  // body: the shape says the tier at a glance -- a hood for the common dead,
  // a horned chapel for the elites, an angular crowned monolith for the boss
  ctx.fillStyle = '#141019';
  ctx.beginPath();
  if (enemy.def.boss) {
    ctx.moveTo(-size * 0.5, size * 0.75);
    ctx.lineTo(-size * 0.62, -size * 0.35);
    ctx.lineTo(-size * 0.2, -size * 0.72);
    ctx.lineTo(0, -size * 0.98);
    ctx.lineTo(size * 0.2, -size * 0.72);
    ctx.lineTo(size * 0.62, -size * 0.35);
    ctx.lineTo(size * 0.5, size * 0.75);
  } else if (enemy.def.tier === 'elite') {
    ctx.moveTo(-size * 0.5, size * 0.7);
    ctx.quadraticCurveTo(-size * 0.78, -size * 0.1, -size * 0.34, -size * 0.68);
    ctx.lineTo(-size * 0.1, -size * 0.9);
    ctx.lineTo(size * 0.1, -size * 0.9);
    ctx.lineTo(size * 0.34, -size * 0.68);
    ctx.quadraticCurveTo(size * 0.78, -size * 0.1, size * 0.5, size * 0.7);
  } else {
    ctx.moveTo(-size * 0.45, size * 0.7);
    ctx.quadraticCurveTo(-size * 0.7, -size * 0.2, 0, -size * 0.75);
    ctx.quadraticCurveTo(size * 0.7, -size * 0.2, size * 0.45, size * 0.7);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = hue;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // eyes
  ctx.fillStyle = hue;
  ctx.beginPath();
  ctx.arc(-size * 0.17, -size * 0.18, size * 0.07, 0, Math.PI * 2);
  ctx.arc(size * 0.17, -size * 0.18, size * 0.07, 0, Math.PI * 2);
  ctx.fill();
  // sigil-ish ribs
  ctx.strokeStyle = hue;
  ctx.globalAlpha *= 0.6;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(-size * 0.3 + i * 2, size * 0.1 + i * 9);
    ctx.quadraticCurveTo(0, size * 0.16 + i * 9, size * 0.3 - i * 2, size * 0.1 + i * 9);
    ctx.stroke();
  }
  ctx.restore();

  // the stack above the body, bottom to top: hp bar, hp count, name, intent chip. The
  // intent sits above the name instead of on it, so no chip covers an hp bar.
  const w = enemy.def.boss ? 220 : 96;
  const barY = y - size - 16;
  // the boss chip also clears the boss title above it
  if (!enemy.dead) drawIntent(ctx, enemy, combat, x, barY - (enemy.def.boss ? 92 : 56));
  if (!enemy.def.boss) text(ctx, enemy.name, x, barY - 22, { size: 12, color: enemy.dead ? PALETTE.ash : PALETTE.bone, align: 'center', weight: '600', font: FONT.body });
  // hp bar
  ctx.fillStyle = PALETTE.stone;
  ctx.fillRect(x - w / 2, barY, w, 8);
  ctx.fillStyle = enemy.def.boss ? PALETTE.goldBright : PALETTE.hpBright;
  ctx.fillRect(x - w / 2, barY, w * Math.max(0, enemy.hp / enemy.maxHp), 8);
  ctx.strokeStyle = enemy.def.boss ? PALETTE.gold : PALETTE.stoneEdge;
  ctx.strokeRect(x - w / 2 + 0.5, barY + 0.5, w - 1, 7);
  text(ctx, `${enemy.hp}/${enemy.maxHp}`, x, barY + 13, { size: 9, color: PALETTE.boneDim, align: 'center', font: FONT.mono });
  if (enemy.def.boss) {
    // how big this thing is: its phase, and the exact hp where it turns
    const at = Math.ceil(enemy.maxHp * (enemy.def.phaseTwo.at || 0.5));
    text(ctx, enemy.phase === 1 ? 'PHASE II' : `PHASE I  ·  II AT ${at}`, x, barY - 12, { size: 10, color: enemy.phase === 1 ? PALETTE.bloodBright : PALETTE.gold, align: 'center', font: FONT.mono });
  }
  if (enemy.block > 0) {
    text(ctx, `[${enemy.block}]`, x + w / 2 + 10, barY + 8, { size: 10, color: PALETTE.blockBright, font: FONT.mono });
  }
  if (!enemy.dead) {
    const hovered = state.hover && state.hover.id === 'enemy' && state.hover.slot === enemy.slot;
    if (hovered) {
      ctx.strokeStyle = PALETTE.bone;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(x, y, size * 1.02, 0, Math.PI * 2);
      ctx.stroke();
    }
    region(state, 'enemy', x - size, y - size * 1.2, size * 2, size * 2.2, { slot: enemy.slot });
  }
  // statuses
  const statuses = Object.entries(enemy.statuses).filter(([, v]) => v > 0).slice(0, 4);
  let sx = x - (statuses.length * 26) / 2;
  for (const [key, value] of statuses) {
    ctx.fillStyle = 'rgba(30,26,40,0.9)';
    ctx.beginPath();
    ctx.roundRect(sx, y + size * 0.8, 24, 12, 3);
    ctx.fill();
    text(ctx, `${key.slice(0, 3)}${value}`, sx + 12, y + size * 0.8 + 9, { size: 7, color: PALETTE.bone, align: 'center', font: FONT.mono, maxWidth: 22 });
    sx += 26;
  }
  // what Mire and Wither will take at the end of this turn, exactly: Wither by stack, Mire by 1
  const tick = (enemy.statuses.wither || 0) + (enemy.statuses.mire > 0 ? 1 : 0);
  if (!enemy.dead && tick > 0) text(ctx, `TICK -${Math.min(tick, enemy.hp)}`, x, y + size * 0.8 + 24, { size: 9, color: PALETTE.bloodBright, align: 'center', font: FONT.mono, weight: '700' });
}

// The fork behind this fight, priced by the real code, as a secondary strip under the enemies:
// both branches with exact encounters, incoming and spoils, then the spec counts and the closed
// ledger with its proof. Only a staged cover carries it (state.forkStrip).
function drawForkStrip(ctx, state) {
  const strip = state.forkStrip;
  const run = state.run;
  const x = 18;
  const w = 1044;
  const y = 362;
  text(ctx, `A FORK IN THE ROAD  ·  BOTH BRANCHES PRICED BY THE REAL CODE BEFORE THE CHOICE  ·  ${strip.sealed} ROAD${strip.sealed === 1 ? '' : 'S'} SEALED BEHIND YOU`, x + w / 2, y, { size: 10.5, color: PALETTE.gold, align: 'center', font: FONT.mono, weight: '700' });
  const pw = (w - 12) / 2;
  strip.prices.forEach((price, index) => {
    const px = x + index * (pw + 12);
    const py = y + 6;
    panel(ctx, px, py, pw, 44, { fill: 'rgba(18,15,26,0.94)', edge: index === 0 ? PALETTE.bone : PALETTE.gold });
    text(ctx, priceLine(price, index === 0 ? 'LEFT' : 'RIGHT'), px + 10, py + 13, { size: 9.5, color: PALETTE.bone, font: FONT.mono, maxWidth: pw - 20 });
    text(ctx, incomingLine(price), px + 10, py + 26, { size: 9.5, color: PALETTE.boneDim, font: FONT.mono, maxWidth: pw - 20 });
    text(ctx, spoilLine(price), px + 10, py + 39, { size: 9.5, color: index === 0 ? PALETTE.boneDim : PALETTE.goldBright, font: FONT.mono, maxWidth: pw - 20 });
  });
  const counts = `THE SPEC  ·  ${CARD_BY_ID.size} CARDS  ·  ${RELIC_BY_ID.size} RELICS  ·  ${ENEMY_BY_ID.size} ENEMIES  ·  ${CHAMBERS.length} CHAMBERS  ·  CODEX ${CARD_BY_ID.size + RELIC_BY_ID.size + ENEMY_BY_ID.size + CHAMBERS.length}`;
  text(ctx, counts, x, 426, { size: 9, color: PALETTE.ash, font: FONT.mono });
  const balances = (run.startGold ?? 0) + run.stats.goldEarned - run.stats.goldSpent === run.gold;
  text(ctx, `LEDGER  ·  GOLD ${run.startGold ?? 0} + ${run.stats.goldEarned} - ${run.stats.goldSpent} = ${run.gold}${balances ? '  BALANCED' : ''}  ·  HP ${run.stats.hpHealed} - ${run.stats.hpLost} = ${run.hp}  ·  PROOF ${runProof(run)}`, x + w, 426, { size: 9, color: PALETTE.boneDim, align: 'right', font: FONT.mono });
}

function drawCombat(ctx, state) {
  const run = state.run;
  const combat = run.combat;
  background(ctx, state.time, state.light);
  drawTopBar(ctx, run, 'combat');

  // chamber name
  if (run.chamber) text(ctx, run.chamber.name.toUpperCase(), FIELD.width / 2, 76, { size: 11, color: PALETTE.boneDim, align: 'center', font: FONT.mono });
  if (combat.kind === 'boss') {
    const left = Math.max(0, MAP.bossFloor - Math.max(1, run.floor));
    text(ctx, `THE SUMMIT  ·  THE ROAD ${Math.max(1, run.floor)}/${MAP.floors}  ·  ${left} TO THE WEIGHT`, FIELD.width / 2, 94, { size: 11, color: PALETTE.gold, align: 'center', font: FONT.mono });
    text(ctx, 'THE WEIGHT', FIELD.width / 2, 124, { size: 26, color: PALETTE.bone, align: 'center', font: FONT.display, weight: '700' });
    // the race at the summit: the rival's exact position, from the same replay the map shows
    const ghost = rivalGhost(run);
    const behind = Math.max(1, run.floor) - ghost.floor;
    text(ctx, `RIVAL  ·  ${ghost.name}  ·  F${ghost.floor}${ghost.dead ? '  ·  FALLEN' : `  ·  HP ${ghost.hp}/${ghost.maxHp}${ghost.won ? '  ·  ALSO AT THE WEIGHT' : behind > 0 ? `  ·  ${behind} FLOORS BEHIND YOU` : '  ·  AT YOUR HEEL'}`}`, FIELD.width / 2, 148, { size: 10, color: ghost.dead ? PALETTE.ash : PALETTE.violetBright, align: 'center', font: FONT.mono });
  }
  // the spec strip: every count read from the data, in the free corner above END TURN
  // (a cover carries the full spec with its codex total in the fork strip instead)
  if (!state.forkStrip) text(ctx, `THE SPEC  ·  ${CARD_BY_ID.size} CARDS  ·  ${RELIC_BY_ID.size} RELICS  ·  ${ENEMY_BY_ID.size} ENEMIES  ·  ${CHAMBERS.length} CHAMBERS`, FIELD.width - 18, 400, { size: 10, color: PALETTE.boneDim, align: 'right', font: FONT.mono });

  // enemies, with their positions kept so the target reticle can find them
  const layout = combat.enemies.length;
  const boss = combat.enemies.some((e) => e.def.boss);
  const positions = combat.enemies.map((enemy, index) => {
    let x;
    if (boss) x = FIELD.width / 2;
    else if (layout === 1) x = FIELD.width / 2;
    else if (layout === 2) x = FIELD.width / 2 + (index === 0 ? -180 : 180);
    else x = FIELD.width / 2 + (index - 1) * 220;
    const y = boss ? 300 : 270;
    const scale = boss ? 1.9 : layout > 2 ? 0.9 : 1.1;
    drawEnemy(ctx, state, enemy, x, y, scale);
    return { x, y, scale };
  });

  // hand: big cards, shrunk only as far as the space left of END TURN needs
  const hand = combat.hand;
  const cardH = 230;
  const gap = hand.length > 6 ? 8 : 12;
  const handRight = FIELD.width - 220;
  const cardW = Math.min(176, Math.floor((handRight - 24 - (hand.length - 1) * gap) / Math.max(1, hand.length)));
  const total = hand.length * cardW + (hand.length - 1) * gap;
  const hx = 24 + (handRight - 24 - total) / 2;
  const hy = 476;
  const handAt = [];
  hand.forEach((card, index) => {
    const cost = cardCost(combat, card);
    const playable = cost <= combat.player.energy && card.type !== 'curse';
    const isHover = state.hover && state.hover.id === `play:${index}`;
    const cx = hx + index * (cardW + gap);
    const cy = hy - (isHover ? 18 : 0);
    cardFrame(ctx, state, card, cx, cy, cardW, cardH, {
      playable,
      hover: isHover,
      dim: !playable,
      cost,
    });
    region(state, `play:${index}`, cx, cy, cardW, cardH, { index });
    handAt.push({ x: cx + cardW / 2, w: cardW });
  });

  // end turn
  button(ctx, state, 'endturn', 'END TURN', FIELD.width - 196, 600, 178, 52, { color: PALETTE.gold, size: 16 });

  // potions in combat, in the free column on the right so the hand never covers them
  run.potions.forEach((id, index) => {
    button(ctx, state, `potion:${index}`, id.toUpperCase(), FIELD.width - 168, 160 + index * 34, 150, 28, { color: PALETTE.violetBright, size: 10 });
  });
  drawRelicTray(ctx, run, FIELD.width - 168, 300);

  drawCombatHud(ctx, combat, run);
  // the echo gate under the player panel: the exact meter of when the next card runs twice
  drawEchoGate(ctx, combat, 18, 186, 220);
  // the exact plan for the enemies' turn, under the gate and clear of the hand
  drawPlan(ctx, combat, 18, 246, 320);
  drawLog(ctx, combat.log, 286);
  if (state.forkStrip) drawForkStrip(ctx, state);

  // exact preview of the selected card: the same effects the play will run, on a throwaway copy
  if (state.selectedCard !== null && state.selectedCard !== undefined && combat.hand[state.selectedCard]) {
    const card = combat.hand[state.selectedCard];
    const first = previewCard(combat, card, combat.enemies.find((e) => !e.dead));
    const parts = [`${cardCost(combat, card)} ENERGY`];
    if (first.dmg) parts.push(`${first.dmg} DMG`);
    if (first.block) parts.push(`+${first.block} BLOCK`);
    if (first.burden) parts.push(`${first.burden > 0 ? '+' : ''}${first.burden} BURDEN`);
    if (first.hp) parts.push(`${first.hp} HP`);
    if (first.draw) parts.push(`+${first.draw} DRAW`);
    if (first.energy) parts.push(`${first.energy > 0 ? '+' : ''}${first.energy} ENERGY`);
    if (first.chain) parts.push('CHAIN +1 ENERGY');
    const at = handAt[state.selectedCard];
    if (at) text(ctx, `EXACT  ${parts.join('  ·  ')}${first.echo ? '  ·  ECHO ×2' : ''}`, at.x, 450, { size: 11, color: PALETTE.tealBright, align: 'center', font: FONT.mono, weight: '700', maxWidth: 360 });
    combat.enemies.forEach((enemy, index) => {
      const pos = positions[index];
      if (!pos || enemy.dead) return;
      const hit = previewCard(combat, card, enemy).perEnemy.find((p) => p.slot === enemy.slot);
      if (!hit) return;
      const label = hit.blocked > 0 ? `-${hit.hp} HP · ${hit.blocked} BLK` : `-${hit.hp} HP`;
      ctx.font = `700 11px ${FONT.mono}`;
      const w = ctx.measureText(label).width + 12;
      ctx.fillStyle = 'rgba(10,8,16,0.92)';
      ctx.beginPath();
      ctx.roundRect(pos.x - w / 2, pos.y + 62, w, 17, 4);
      ctx.fill();
      ctx.strokeStyle = PALETTE.goldBright;
      ctx.lineWidth = 1;
      ctx.stroke();
      text(ctx, label, pos.x, pos.y + 74, { size: 11, color: PALETTE.goldBright, align: 'center', weight: '700', font: FONT.mono });
    });
  }

  // target reticle: a dashed ring on the enemy the selected card will hit
  if (state.selectedTarget !== null && state.selectedTarget !== undefined) {
    const enemy = combat.enemies[state.selectedTarget];
    const at = positions[state.selectedTarget];
    if (enemy && at && !enemy.dead) {
      const r = 54 * at.scale * 1.05;
      ctx.save();
      ctx.strokeStyle = PALETTE.goldBright;
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.arc(at.x, at.y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      text(ctx, 'TARGET', at.x, at.y - r - 8, { size: 10, color: PALETTE.gold, align: 'center', font: FONT.mono });
      ctx.restore();
    }
  }

  if (combat.over) {
    panel(ctx, 440, 180, 400, 180, { fill: 'rgba(12,10,18,0.96)', edge: combat.won ? PALETTE.gold : PALETTE.bloodBright });
    text(ctx, combat.won ? 'THE HALL IS QUIET' : 'YOU ARE WEIGHED', 640, 240, { size: 24, color: combat.won ? PALETTE.gold : PALETTE.bloodBright, align: 'center', font: FONT.display, weight: '700' });
    text(ctx, combat.won ? 'something in the dark nods' : 'the mausoleum keeps what it is given', 640, 268, { size: 12, color: PALETTE.boneDim, align: 'center', font: FONT.mono });
    button(ctx, state, 'combat-continue', 'CONTINUE', 540, 300, 200, 40, { color: combat.won ? PALETTE.gold : PALETTE.bloodBright });
  }
}

// ---------------------------------------------------------------- reward

function drawReward(ctx, state) {
  const run = state.run;
  const reward = run.reward;
  background(ctx, state.time, state.light);
  drawTopBar(ctx, run, 'reward');
  text(ctx, 'SPOILS', FIELD.width / 2, 110, { size: 30, color: PALETTE.gold, align: 'center', font: FONT.display, weight: '700' });
  text(ctx, 'take what you can carry', FIELD.width / 2, 134, { size: 12, color: PALETTE.boneDim, align: 'center', font: FONT.mono });
  if (!reward) return;

  let y = 170;
  if (reward.gold && !reward.taken.gold) {
    button(ctx, state, 'take:gold', `GOLD  +${reward.gold}`, FIELD.width / 2 - 220, y, 440, 40, { color: PALETTE.goldBright });
    y += 52;
  }
  reward.relics.forEach((id, index) => {
    const relic = RELIC_BY_ID.get(id);
    if (!relic) return;
    button(ctx, state, `take:relic:${index}`, `RELIC  ${relic.name.toUpperCase()}`, FIELD.width / 2 - 220, y, 440, 40, { color: PALETTE.violetBright });
    text(ctx, relic.text, FIELD.width / 2, y + 56, { size: 10, color: PALETTE.boneDim, align: 'center', font: FONT.mono });
    y += 70;
  });
  if (reward.potion && !reward.taken.potion) {
    const full = run.potions.length >= RUN.potionSlots;
    button(ctx, state, 'take:potion', full ? `POTION  ${reward.potion.toUpperCase()}  ·  BELT FULL` : `POTION  ${reward.potion.toUpperCase()}`, FIELD.width / 2 - 220, y, 440, 40, { color: full ? PALETTE.boneDim : PALETTE.tealBright, disabled: full });
    y += 52;
  }

  // card choices
  const cards = reward.cards;
  if (cards.length) {
    text(ctx, 'CHOOSE A CARD', FIELD.width / 2, y + 16, { size: 12, color: PALETTE.boneDim, align: 'center', font: FONT.mono });
    const w = 168;
    const h = 220;
    const gap = 20;
    const total = cards.length * w + (cards.length - 1) * gap;
    let cx = FIELD.width / 2 - total / 2;
    cards.forEach((card, index) => {
      const isHover = state.hover && state.hover.id === `card:${index}`;
      cardFrame(ctx, state, card, cx, y + 28 - (isHover ? 8 : 0), w, h, { hover: isHover, onClick: `card:${index}` });
    });
  }

  button(ctx, state, 'skip', 'SKIP', FIELD.width / 2 - 70, 620, 140, 38, { color: PALETTE.boneDim });
}

// ---------------------------------------------------------------- shop

function drawShop(ctx, state) {
  const run = state.run;
  background(ctx, state.time, state.light);
  drawTopBar(ctx, run, 'shop');
  const chamber = run.chamber;
  text(ctx, chamber ? chamber.name.toUpperCase() : 'THE RELIQUARY', FIELD.width / 2, 100, { size: 24, color: PALETTE.gold, align: 'center', font: FONT.display, weight: '700' });
  if (chamber) wrap(ctx, chamber.text, 180, 122, 920, 15, { size: 11, color: PALETTE.boneDim, align: 'center', font: FONT.mono });
  const shop = run.shop;
  if (!shop) return;

  // cards
  shop.cards.forEach((entry, index) => {
    const isHover = state.hover && state.hover.id === `buy:card:${index}`;
    cardFrame(ctx, state, entry.card, 120 + index * 190, 190 - (isHover ? 6 : 0), 168, 210, {
      price: entry.sold ? 'SOLD' : entry.price,
      dim: entry.sold,
      hover: isHover,
      onClick: `buy:card:${index}`,
    });
  });

  // relics
  shop.relics.forEach((entry, index) => {
    const x = 120 + index * 330;
    const y = 450;
    panel(ctx, x, y, 310, 70);
    text(ctx, entry.relic.name, x + 14, y + 24, { size: 14, color: PALETTE.violetBright, weight: '600' });
    wrap(ctx, entry.relic.text, x + 14, y + 40, 240, 12, { size: 9, color: PALETTE.boneDim, font: FONT.mono });
    text(ctx, entry.sold ? 'SOLD' : `${entry.price}g`, x + 296, y + 42, { size: 13, color: entry.sold ? PALETTE.ash : PALETTE.goldBright, align: 'right', font: FONT.mono, weight: '600' });
    if (!entry.sold) region(state, `buy:relic:${index}`, x, y, 310, 70);
  });

  // potions + removal
  shop.potions.forEach((entry, index) => {
    const x = 120 + index * 180;
    const y = 540;
    panel(ctx, x, y, 168, 46);
    text(ctx, entry.id.toUpperCase(), x + 12, y + 21, { size: 12, color: PALETTE.tealBright, weight: '600' });
    text(ctx, entry.sold ? 'SOLD' : `${entry.price}g`, x + 156, y + 28, { size: 12, color: PALETTE.goldBright, align: 'right', font: FONT.mono });
    if (!entry.sold) region(state, `buy:potion:${index}`, x, y, 168, 46);
  });
  if (shop.removal) {
    const x = 500;
    const y = 540;
    panel(ctx, x, y, 200, 46);
    text(ctx, 'REMOVE A CARD', x + 12, y + 21, { size: 12, color: PALETTE.bloodBright, weight: '600' });
    text(ctx, shop.removal.sold ? 'SOLD' : `${shop.removal.price}g`, x + 188, y + 28, { size: 12, color: PALETTE.goldBright, align: 'right', font: FONT.mono });
    if (!shop.removal.sold) region(state, 'buy:remove', x, y, 200, 46);
  }

  button(ctx, state, 'shop-leave', 'LEAVE', FIELD.width - 200, 640, 170, 40, { color: PALETTE.boneDim });
}

// ---------------------------------------------------------------- rest

function drawRest(ctx, state) {
  const run = state.run;
  background(ctx, state.time, state.light);
  drawTopBar(ctx, run, 'rest');
  const chamber = run.chamber;
  text(ctx, chamber ? chamber.name.toUpperCase() : 'REST', FIELD.width / 2, 130, { size: 30, color: PALETTE.tealBright, align: 'center', font: FONT.display, weight: '700' });
  if (chamber) wrap(ctx, chamber.text, 340, 158, 600, 17, { size: 12, color: PALETTE.boneDim, align: 'center', font: FONT.mono });
  const used = run.rest && run.rest.used;
  button(ctx, state, 'rest:heal', `MEND  (+${mendAmount(run)} HP)`, FIELD.width / 2 - 210, 260, 420, 52, { color: PALETTE.tealBright, disabled: used });
  button(ctx, state, 'rest:upgrade', 'UPGRADE A CARD', FIELD.width / 2 - 210, 328, 420, 52, { color: PALETTE.gold, disabled: used });
  button(ctx, state, 'rest:remove', 'REMOVE A CARD', FIELD.width / 2 - 210, 396, 420, 52, { color: PALETTE.bloodBright, disabled: used });
  if (used) {
    text(ctx, 'the stone settles', FIELD.width / 2, 490, { size: 12, color: PALETTE.boneDim, align: 'center', font: FONT.mono });
    button(ctx, state, 'rest-leave', 'CONTINUE', FIELD.width / 2 - 100, 520, 200, 44, { color: PALETTE.gold });
  }
}

// ---------------------------------------------------------------- event

function drawEvent(ctx, state) {
  const run = state.run;
  background(ctx, state.time, state.light);
  drawTopBar(ctx, run, 'event');
  const event = run.event;
  if (!event) return;
  const chamber = event.chamber;
  text(ctx, chamber.name.toUpperCase(), FIELD.width / 2, 120, { size: 28, color: PALETTE.violetBright, align: 'center', font: FONT.display, weight: '700' });
  wrap(ctx, chamber.text, 300, 156, 680, 19, { size: 13, color: PALETTE.bone, align: 'center' });
  if (!event.resolved) {
    chamber.choices.forEach((choice, index) => {
      button(ctx, state, `choice:${index}`, choice.label, FIELD.width / 2 - 260, 300 + index * 64, 520, 48, { color: PALETTE.violetBright, size: 14 });
    });
  } else {
    panel(ctx, 340, 300, 600, 100);
    wrap(ctx, event.result || '', 360, 330, 560, 18, { size: 13, color: PALETTE.bone, align: 'center' });
    text(ctx, event.summary || '', 640, 380, { size: 11, color: PALETTE.gold, align: 'center', font: FONT.mono });
    button(ctx, state, 'event-leave', 'CONTINUE', FIELD.width / 2 - 100, 430, 200, 44, { color: PALETTE.gold });
  }
}

// ---------------------------------------------------------------- codex

function drawCodex(ctx, state) {
  const run = state.run;
  const tab = state.codexTab || 'cards';
  background(ctx, state.time, state.light);
  drawTopBar(ctx, run, 'codex');
  text(ctx, 'CODEX', 60, 96, { size: 28, color: PALETTE.gold, font: FONT.display, weight: '700' });
  text(ctx, `${CARD_BY_ID.size + RELIC_BY_ID.size + ENEMY_BY_ID.size + state.chambers.length} entries`, 60, 114, { size: 11, color: PALETTE.boneDim, font: FONT.mono });
  const tabs = ['cards', 'relics', 'enemies', 'chambers'];
  tabs.forEach((name, index) => {
    const x = 200 + index * 130;
    const active = tab === name;
    button(ctx, state, `tab:${name}`, name.toUpperCase(), x, 74, 120, 34, { color: active ? PALETTE.gold : PALETTE.boneDim, fill: active ? 'rgba(40,32,20,0.9)' : 'rgba(20,17,28,0.9)', size: 11 });
  });
  const page = state.codexPage || 0;
  const perPage = tab === 'cards' ? 16 : 28;
  let list = [];
  if (tab === 'cards') list = [...CARD_BY_ID.values()];
  if (tab === 'relics') list = [...RELIC_BY_ID.values()];
  if (tab === 'enemies') list = [...ENEMY_BY_ID.values()];
  if (tab === 'chambers') list = state.chambers;
  const pages = Math.max(1, Math.ceil(list.length / perPage));
  const slice = list.slice(page * perPage, page * perPage + perPage);

  if (tab === 'cards') {
    slice.forEach((card, index) => {
      const col = index % 8;
      const row = Math.floor(index / 8);
      cardFrame(ctx, state, card, 60 + col * 150, 150 + row * 186, 138, 172);
    });
  } else {
    slice.forEach((entry, index) => {
      const col = index % 2;
      const row = Math.floor(index / 2);
      const x = 60 + col * 600;
      const y = 150 + row * 40;
      const name = entry.name || entry.id;
      const desc = tab === 'relics' ? entry.text : tab === 'enemies' ? `${entry.tier.toUpperCase()} · ${entry.hp[0]}-${entry.hp[1]} HP · ${entry.moves.length} moves` : entry.text;
      text(ctx, name.toUpperCase(), x, y, { size: 12, color: tab === 'enemies' ? entry.hue : tab === 'relics' ? PALETTE.violetBright : PALETTE.bone, weight: '600' });
      text(ctx, desc.slice(0, 96), x, y + 13, { size: 9, color: PALETTE.boneDim, font: FONT.mono });
    });
  }
  button(ctx, state, 'codex-prev', '‹', 560, 660, 50, 36, { color: PALETTE.boneDim, disabled: page === 0 });
  text(ctx, `${page + 1}/${pages}`, 640, 684, { size: 12, color: PALETTE.boneDim, align: 'center', font: FONT.mono });
  button(ctx, state, 'codex-next', '›', 690, 660, 50, 36, { color: PALETTE.boneDim, disabled: page >= pages - 1 });
  button(ctx, state, 'codex-back', 'BACK', 1120, 660, 110, 36, { color: PALETTE.boneDim });
}

// ---------------------------------------------------------------- end screens

// FNV-1a over the run's numbers: the same run always ends with the same proof
function runProof(run) {
  const key = [run.seed, run.floor, run.stats.kills, run.stats.cardsPlayed, run.stats.damageDealt, run.gold, run.hp, run.deck.length, run.relics.length, run.won ? 'W' : 'L'].join('|');
  let hash = 0x811c9dc5;
  for (let i = 0; i < key.length; i += 1) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0').toUpperCase();
}

function drawVictory(ctx, state) {
  const run = state.run;
  background(ctx, state.time, state.light);
  drawTopBar(ctx, run, 'victory');
  const cx = FIELD.width / 2;
  text(ctx, 'THE WEIGHT IS SET DOWN', cx, 190, { size: 40, color: PALETTE.gold, align: 'center', font: FONT.display, weight: '700' });
  text(ctx, 'THE MAUSOLEUM OF WEIGHT', cx, 220, { size: 14, color: PALETTE.boneDim, align: 'center', font: FONT.mono });
  text(ctx, 'You carried it to the top and put it down. The mausoleum is lighter. So are you.', cx, 268, { size: 14, color: PALETTE.bone, align: 'center' });
  text(ctx, 'THE LEDGER, CLOSED', cx, 300, { size: 10, color: PALETTE.boneDim, align: 'center', font: FONT.mono });
  text(ctx, `SEED ${run.seed}   ·   FLOOR ${Math.max(1, run.floor)}/${MAP.floors}   ·   GOLD ${run.gold}`, cx, 324, { size: 12, color: PALETTE.boneDim, align: 'center', font: FONT.mono });
  text(ctx, `KILLS ${run.stats.kills}   ·   ELITES ${run.stats.elites}   ·   BOSSES ${run.stats.bosses}   ·   CARDS ${run.stats.cardsPlayed}`, cx, 346, { size: 12, color: PALETTE.boneDim, align: 'center', font: FONT.mono });
  text(ctx, `DAMAGE ${run.stats.damageDealt}   ·   DECK ${run.deck.length}   ·   RELICS ${run.relics.length}`, cx, 368, { size: 12, color: PALETTE.boneDim, align: 'center', font: FONT.mono });
  // the ledger balances: what you took in, what you spent, what is left
  const startGold = run.startGold ?? 0;
  const balances = startGold + run.stats.goldEarned - run.stats.goldSpent === run.gold;
  text(ctx, `GOLD ${startGold} + ${run.stats.goldEarned} EARNED - ${run.stats.goldSpent} SPENT = ${run.gold}${balances ? '  BALANCED' : ''}`, cx, 392, { size: 11, color: PALETTE.goldBright, align: 'center', font: FONT.mono });
  const netHp = run.stats.hpHealed - run.stats.hpLost;
  text(ctx, `HP ${run.stats.hpHealed} HEALED - ${run.stats.hpLost} LOST = ${netHp >= 0 ? '+' : ''}${netHp} NET  ·  ${run.hp}/${run.maxHp} LEFT`, cx, 408, { size: 11, color: PALETTE.boneDim, align: 'center', font: FONT.mono });
  text(ctx, `PROOF ${runProof(run)}`, cx, 426, { size: 13, color: PALETTE.goldBright, align: 'center', font: FONT.mono, weight: '700' });
  button(ctx, state, 'again', 'DESCEND AGAIN', cx - 140, 440, 280, 50, { color: PALETTE.gold });
  button(ctx, state, 'title', 'TITLE', cx - 70, 490, 140, 40, { color: PALETTE.boneDim });
}

function drawGameOver(ctx, state) {
  const run = state.run;
  background(ctx, state.time, state.light);
  drawTopBar(ctx, run, 'gameover');
  const cx = FIELD.width / 2;
  text(ctx, 'THE MAUSOLEUM KEEPS YOU', cx, 210, { size: 40, color: PALETTE.bloodBright, align: 'center', font: FONT.display, weight: '700' });
  text(ctx, 'you are weighed, and found to be weight', cx, 242, { size: 13, color: PALETTE.boneDim, align: 'center', font: FONT.mono });
  text(ctx, `SEED ${run.seed}   ·   FLOOR ${Math.max(1, run.floor)}/${MAP.floors}   ·   KILLS ${run.stats.kills}   ·   GOLD ${run.gold}`, cx, 300, { size: 12, color: PALETTE.boneDim, align: 'center', font: FONT.mono });
  text(ctx, `CARDS ${run.stats.cardsPlayed}   ·   DAMAGE ${run.stats.damageDealt}   ·   DECK ${run.deck.length}   ·   RELICS ${run.relics.length}`, cx, 322, { size: 12, color: PALETTE.boneDim, align: 'center', font: FONT.mono });
  // the same exact-math ledger as the victory screen, so a lost run proves itself too
  const startGold = run.startGold ?? 0;
  const balances = startGold + run.stats.goldEarned - run.stats.goldSpent === run.gold;
  text(ctx, `GOLD ${startGold} + ${run.stats.goldEarned} EARNED - ${run.stats.goldSpent} SPENT = ${run.gold}${balances ? '  BALANCED' : ''}`, cx, 338, { size: 11, color: PALETTE.goldBright, align: 'center', font: FONT.mono });
  const netHp = run.stats.hpHealed - run.stats.hpLost;
  text(ctx, `HP ${run.stats.hpHealed} HEALED - ${run.stats.hpLost} LOST = ${netHp >= 0 ? '+' : ''}${netHp} NET  ·  ${run.hp}/${run.maxHp} LEFT`, cx, 354, { size: 11, color: PALETTE.boneDim, align: 'center', font: FONT.mono });
  text(ctx, `PROOF ${runProof(run)}`, cx, 370, { size: 10, color: PALETTE.gold, align: 'center', font: FONT.mono });
  button(ctx, state, 'again', 'DESCEND AGAIN', cx - 140, 392, 280, 50, { color: PALETTE.bloodBright });
  button(ctx, state, 'title', 'TITLE', cx - 70, 446, 140, 40, { color: PALETTE.boneDim });
}

// ---------------------------------------------------------------- help

function drawHelp(ctx, state) {
  background(ctx, state.time, state.light);
  panel(ctx, 200, 80, 880, 560);
  text(ctx, 'HOW TO PLAY', 640, 130, { size: 30, color: PALETTE.gold, align: 'center', font: FONT.display, weight: '700' });
  const lines = [
    ['THE DESCENT', 'Climb 24 floors of the mausoleum. Choose a path up from the map. The last floor is THE WEIGHT.'],
    ['COMBAT', 'Play cards with energy. Click a card, then an enemy to aim it. Click END TURN when done.'],
    ['BURDEN', 'Heavy cards and enemy rites add Burden. Past the CRUSH line it costs energy and HP each turn. Shed it.'],
    ['BLOCK', 'Block soaks damage until your next turn. It does not carry over.'],
    ['INTENTS', 'Enemy intent chips show what each enemy will do next: attack numbers, block, buffs, hexes.'],
    ['REWARDS', 'Win fights for gold, cards, relics and potions. Elites and the boss give more.'],
    ['REST', 'Rest sites mend, upgrade or remove a card. Shops sell cards, relics, potions and removal.'],
    ['CODEX', `${CARD_BY_ID.size} cards, ${RELIC_BY_ID.size} relics, ${ENEMY_BY_ID.size} enemies, ${CHAMBERS.length} chambers.`],
    ['RESOLVE', 'Resolve soaks damage that Block did not stop, and is spent doing it. Many relics and rites grant it.'],
  ];
  let y = 180;
  for (const [head, body] of lines) {
    text(ctx, head, 260, y, { size: 14, color: PALETTE.goldBright, font: FONT.mono, weight: '700' });
    y = wrap(ctx, body, 260, y + 18, 760, 16, { size: 12, color: PALETTE.bone }) + 8;
  }
  button(ctx, state, 'help-back', 'BACK', 590, 660 - 40, 100, 36, { color: PALETTE.boneDim });
}

// ---------------------------------------------------------------- entry

export function draw(ctx, state) {
  state.regions = [];
  switch (state.screen) {
    case 'title': drawTitle(ctx, state); break;
    case 'map': drawMap(ctx, state); break;
    case 'combat': drawCombat(ctx, state); break;
    case 'reward': drawReward(ctx, state); break;
    case 'shop': drawShop(ctx, state); break;
    case 'rest': drawRest(ctx, state); break;
    case 'event': drawEvent(ctx, state); break;
    case 'codex': drawCodex(ctx, state); break;
    case 'victory': drawVictory(ctx, state); break;
    case 'gameover': drawGameOver(ctx, state); break;
    case 'help': drawHelp(ctx, state); break;
    default: drawTitle(ctx, state); break;
  }
  frame(ctx);
}
