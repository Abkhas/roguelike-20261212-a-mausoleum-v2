// Builds the mausoleum: 24 floors of rooms, each floor a row of up to 5 rooms with
// upward paths between neighbours. Floor 1 is the entry, floor 23 is a rest, floor 24 is
// the boss. Room types follow a rough rhythm (early battles, later halls and shops) and
// every floor above the first has at least one path in.

import { MAP, ROOM } from './config.js';

const TYPE_WEIGHTS = [
  { floor: [1, 4], weights: { battle: 70, event: 15, hall: 10, shop: 5 } },
  { floor: [5, 9], weights: { battle: 50, event: 18, elite: 8, hall: 12, shop: 6, rest: 6 } },
  { floor: [10, 15], weights: { battle: 45, event: 16, elite: 13, hall: 10, shop: 8, rest: 8 } },
  { floor: [16, 22], weights: { battle: 42, event: 14, elite: 20, hall: 8, shop: 8, rest: 8 } },
];

function weightsFor(floor) {
  const band = TYPE_WEIGHTS.find((entry) => floor >= entry.floor[0] && floor <= entry.floor[1]);
  return band ? band.weights : TYPE_WEIGHTS[TYPE_WEIGHTS.length - 1].weights;
}

/** A map: `floors[f]` is a list of nodes; each node has `id, floor, col, type, edges[]`. */
export function generateMap(random) {
  const floors = [];
  const nodes = new Map();
  const idOf = (floor, col) => `f${floor}c${col}`;

  for (let floor = 1; floor <= MAP.floors; floor += 1) {
    const count = floor === 1 ? 3 : random.int(2, MAP.columns);
    const columns = random.shuffle([0, 1, 2, 3, 4]).slice(0, count).sort((a, b) => a - b);
    const row = columns.map((col) => {
      const node = { id: idOf(floor, col), floor, col, type: 'battle', edges: [], visited: false, chamber: null };
      nodes.set(node.id, node);
      return node;
    });
    floors.push(row);
  }

  // Connect each floor to the one above: every node gets 1-2 edges, every upper node gets one in.
  for (let floor = 1; floor < MAP.floors; floor += 1) {
    const lower = floors[floor - 1];
    const upper = floors[floor];
    for (const node of lower) {
      const nearest = upper
        .map((other) => ({ other, distance: Math.abs(other.col - node.col) + random() * 1.4 }))
        .sort((a, b) => a.distance - b.distance);
      const links = random.chance(0.35) && nearest.length > 1 ? 2 : 1;
      for (let i = 0; i < links; i += 1) {
        if (!node.edges.includes(nearest[i].other.id)) node.edges.push(nearest[i].other.id);
      }
    }
    for (const node of upper) {
      if (!lower.some((other) => other.edges.includes(node.id))) {
        const nearest = lower.slice().sort((a, b) => Math.abs(a.col - node.col) - Math.abs(b.col - node.col))[0];
        nearest.edges.push(node.id);
      }
    }
  }

  // Floor 1 is the entry: it is always a battle. The last floor is the boss.
  for (const node of floors[0]) node.type = 'battle';
  for (const node of floors[MAP.bossFloor - 1]) node.type = 'boss';
  for (const node of floors[MAP.restFloor - 1]) node.type = 'rest';

  // Assign types by weighted draw, keeping the first floor and the top floors fixed.
  for (let floor = 2; floor < MAP.restFloor; floor += 1) {
    const weights = weightsFor(floor);
    const entries = Object.entries(weights).map(([value, weight]) => ({ value, weight }));
    for (const node of floors[floor - 1]) {
      node.type = random.weighted(entries);
    }
    if (floor === 8 || floor === 16) {
      const pick = floors[floor - 1][random.int(0, floors[floor - 1].length - 1)];
      pick.type = 'shop';
    }
  }

  return { floors, nodes };
}

/** Nodes on a floor that can still be entered from a set of reachable nodes. */
export function reachableFrom(map, nodeIds) {
  const out = [];
  for (const id of nodeIds) {
    const node = map.nodes.get(id);
    if (!node) continue;
    for (const next of node.edges) {
      const target = map.nodes.get(next);
      if (target && !out.includes(target)) out.push(target);
    }
  }
  return out;
}

export function roomLabel(type) {
  return ROOM[type] ? ROOM[type].name : type;
}
