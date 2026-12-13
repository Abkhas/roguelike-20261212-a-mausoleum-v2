// Seeded randomness: mulberry32 plus the few helpers the run needs (shuffle, pick,
// weighted pick, integer range). The same seed always builds the same mausoleum,
// which is what makes the screenshot scenes repeatable.

export function createRandom(seed) {
  let a = seed | 0;
  const random = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  random.int = (min, max) => min + Math.floor(random() * (max - min + 1));
  random.pick = (list) => list[Math.floor(random() * list.length)];
  random.chance = (p) => random() < p;
  random.shuffle = (list) => {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  random.weighted = (entries) => {
    let total = 0;
    for (const entry of entries) total += entry.weight;
    let roll = random() * total;
    for (const entry of entries) {
      roll -= entry.weight;
      if (roll <= 0) return entry.value;
    }
    return entries[entries.length - 1].value;
  };
  // The stream's position, so a preview can run the real code on a copy without
  // disturbing the run: clone() returns an independent generator at the same point.
  random.state = () => a;
  random.restore = (state) => {
    a = state | 0;
  };
  random.clone = () => {
    const copy = createRandom(0);
    copy.restore(a);
    return copy;
  };
  return random;
}
