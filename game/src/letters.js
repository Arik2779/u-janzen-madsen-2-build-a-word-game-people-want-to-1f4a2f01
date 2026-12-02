// WORDROP — letters.js
// Drawing the falling letters: a weighted bag shaped like written English,
// plus the golden letter that shows up about every fifteenth drop.

import { LETTER_WEIGHTS, GOLDEN_EVERY } from './config.js';

// One cumulative table built once, so every draw is a single binary search
// over the weights instead of rebuilding the bag each time.
const BAG = (() => {
  const entries = Object.entries(LETTER_WEIGHTS);
  let total = 0;
  const table = entries.map(([ch, weight]) => {
    total += weight;
    return { ch, upTo: total };
  });
  return { table, total };
})();

export function drawLetter(rng) {
  const roll = rng() * BAG.total;
  let lo = 0;
  let hi = BAG.table.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (roll < BAG.table[mid].upTo) hi = mid;
    else lo = mid + 1;
  }
  return BAG.table[lo].ch;
}

export function isGoldenDrop(dropCount) {
  // Drops 15, 30, 45, ... are golden, with a little jitter so the rhythm
  // is not perfectly predictable.
  return dropCount > 0 && dropCount % GOLDEN_EVERY === 0;
}

export function makeTile(ch, gold) {
  return { ch, gold: !!gold };
}
