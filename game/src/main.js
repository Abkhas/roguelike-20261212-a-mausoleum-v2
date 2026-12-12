// Entry point: boots the canvas, builds the initial state and runs the loop.
// `?shot=map|combat|boss|end` stages a scene for screenshots; `?seed=` picks the run.
// The loop draws every frame and passes click regions between render and input.

import { FIELD, SCREEN } from './config.js';
import { createRun, enterNode, finishCombat, takeReward, buy, restAction, resolveEvent, usePotion, checkRunEnd, nextReachable } from './run.js';
import { playCard, endPlayerTurn, firstAlive } from './combat.js';
import { draw } from './render.js';
import { createInput } from './input.js';
import { buildShot } from './shots.js';
import { CHAMBERS } from './chambers.js';

const params = new URLSearchParams(window.location.search);
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function resize() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  const w = Math.floor(FIELD.width * scale);
  const h = Math.floor(FIELD.height * scale);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.floor(FIELD.width * dpr);
  canvas.height = Math.floor(FIELD.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener('resize', resize);
resize();

const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) && seedParam > 0 ? seedParam : Math.floor(Math.random() * 900000) + 1;

const shot = params.get('shot');
let state;

if (shot) {
  state = buildShot(shot, Number.isFinite(seedParam) && seedParam > 0 ? seedParam : 42);
  state.chambers = CHAMBERS;
} else {
  state = { screen: 'title', run: createRun(seed), time: 0, hover: null, regions: [], codexTab: 'cards', codexPage: 0, chambers: CHAMBERS };
}

let selectedCard = null;

function newRun() {
  state.run = createRun(Math.floor(Math.random() * 900000) + 1);
  state.screen = 'map';
  selectedCard = null;
}

function onAction(action) {
  const run = state.run;
  const id = action.id;

  if (id === 'start') {
    newRun();
    return;
  }
  if (id === 'codex') {
    state.screen = 'codex';
    return;
  }
  if (id === 'help') {
    state.screen = 'help';
    return;
  }
  if (id === 'help-back' || id === 'codex-back') {
    state.screen = 'title';
    return;
  }
  if (id === 'again') {
    newRun();
    return;
  }
  if (id === 'title') {
    state.screen = 'title';
    return;
  }
  if (id.startsWith('tab:')) {
    state.codexTab = id.slice(4);
    state.codexPage = 0;
    return;
  }
  if (id === 'codex-prev') {
    state.codexPage = Math.max(0, state.codexPage - 1);
    return;
  }
  if (id === 'codex-next') {
    state.codexPage += 1;
    return;
  }
  if (id === 'node') {
    const result = enterNode(run, action.nodeId);
    if (result) state.screen = result.screen;
    return;
  }

  // combat
  if (state.screen === 'combat' && run.combat) {
    const combat = run.combat;
    if (id.startsWith('play:')) {
      const index = action.index;
      const card = combat.hand[index];
      if (!card) return;
      if (card.type === 'attack' && combat.enemies.filter((enemy) => !enemy.dead).length > 1) {
        selectedCard = index;
        return;
      }
      const target = firstAlive(combat);
      playCard(combat, index, target);
      selectedCard = null;
      return;
    }
    if (id === 'enemy' && selectedCard !== null) {
      const target = combat.enemies.find((enemy) => enemy.slot === action.slot && !enemy.dead);
      playCard(combat, selectedCard, target);
      selectedCard = null;
      return;
    }
    if (id === 'endturn' || id === 'key-endturn') {
      selectedCard = null;
      endPlayerTurn(combat);
      return;
    }
    if (id.startsWith('potion:')) {
      usePotion(run, Number(id.slice(7)), firstAlive(combat));
      return;
    }
    if (id === 'combat-continue') {
      if (combat.over) {
        if (combat.won) {
          run.hp = combat.player.hp;
          finishCombat(run);
          state.screen = run.reward && run.reward.cards.length + run.reward.relics.length + (run.reward.gold ? 1 : 0) > 0 ? 'reward' : 'map';
          if (combat.kind === 'boss') {
            run.won = true;
            state.screen = 'victory';
          }
        } else {
          run.over = true;
          state.screen = 'gameover';
        }
      }
      return;
    }
    if (id === 'key-card') {
      const index = action.index;
      if (combat.hand[index]) {
        if (combat.hand[index].type === 'attack' && combat.enemies.filter((enemy) => !enemy.dead).length > 1) selectedCard = index;
        else playCard(combat, index, firstAlive(combat));
      }
      return;
    }
  }

  // reward
  if (state.screen === 'reward' && run.reward) {
    if (id === 'take:gold') takeReward(run, run.reward, 'gold');
    else if (id.startsWith('take:relic')) takeReward(run, run.reward, 'relic');
    else if (id === 'take:potion') takeReward(run, run.reward, 'potion');
    else if (id.startsWith('card:')) {
      const index = Number(id.slice(5));
      const card = run.reward.cards[index];
      if (card) takeReward(run, run.reward, { card });
    } else if (id === 'skip') {
      run.reward = null;
      state.screen = 'map';
    }
    if (state.screen === 'reward' && run.reward) {
      const reward = run.reward;
      const remaining = (reward.gold && !reward.taken.gold) || reward.relics.length || reward.potion || reward.cards.length;
      if (!remaining) {
        run.reward = null;
        state.screen = 'map';
      }
    }
    return;
  }

  // shop
  if (state.screen === 'shop') {
    if (id === 'shop-leave') {
      state.screen = 'map';
      return;
    }
    if (id.startsWith('buy:')) {
      const parts = id.split(':');
      if (parts[1] === 'remove') {
        const target = run.deck.find((card) => card.type !== 'curse') || run.deck[0];
        if (target && run.gold >= run.shop.removal.price && !run.shop.removal.sold) {
          run.gold -= run.shop.removal.price;
          run.shop.removal.sold = true;
          run.removalUsed = true;
          const index = run.deck.indexOf(target);
          run.deck.splice(index, 1);
        }
      } else {
        buy(run, parts[1], Number(parts[2]));
      }
      return;
    }
  }

  // rest
  if (state.screen === 'rest') {
    if (id.startsWith('rest:')) {
      restAction(run, id.slice(5));
      return;
    }
    if (id === 'rest-leave') {
      state.screen = 'map';
      return;
    }
  }

  // event
  if (state.screen === 'event' && run.event) {
    if (id.startsWith('choice:')) {
      resolveEvent(run, Number(id.slice(7)));
      if (run.event.combatStarted) state.screen = 'combat';
      return;
    }
    if (id === 'event-leave') {
      if (run.hp <= 0) state.screen = 'gameover';
      else state.screen = 'map';
      return;
    }
  }

  if (id === 'key-map') {
    state.screen = state.screen === 'map' ? state.screen : 'map';
    return;
  }
  if (id === 'key-codex') {
    state.screen = 'codex';
    return;
  }
}

const input = createInput(canvas, FIELD, onAction);

function frame(t) {
  state.time = t / 1000;
  state.hover = input.hover;
  state.selectedTarget = selectedCard !== null && state.run.combat ? (firstAlive(state.run.combat) ? firstAlive(state.run.combat).slot : null) : null;
  state.selectedCard = selectedCard;
  draw(ctx, state);
  input.setRegions(state.regions);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

// Keep the URL quiet after a staged shot: the scene is already built.
if (shot) document.title = `MAUSOLEUM OF WEIGHT -- ${shot}`;
