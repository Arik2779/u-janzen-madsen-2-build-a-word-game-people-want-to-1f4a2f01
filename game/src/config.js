// WORDROP — config.js
// Every tunable number for the game lives here: grid shape, fall speed,
// scoring, the golden-letter rhythm and the round length.

export const COLS = 10;
export const ROWS = 14;
export const CELL = 46; // pixels per grid cell on the canvas
export const ROUND_SECONDS = 180; // a round lasts three minutes
export const GOLDEN_EVERY = 15; // roughly every 15th dropped letter is gold
export const MIN_WORD = 3; // shortest clearable word
export const MAX_WORD = 10; // longest word the list holds

// Fall speed: milliseconds between one-row steps at the start, how much
// faster the drop gets each minute, and the fastest it may ever fall.
export const FALL_START_MS = 620;
export const FALL_MIN_MS = 170;
export const FALL_STEP_PER_MINUTE = 130;

// Letter point values, Scrabble-flavoured: common letters are cheap,
// rare letters pay. A word's base is the sum of its letters' values.
export const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5,
  L: 1, M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4,
  W: 4, X: 8, Y: 4, Z: 10,
};

// How often each letter is drawn, weighted like written English so the
// falling stream reads like language instead of alphabet soup.
export const LETTER_WEIGHTS = {
  A: 82, B: 15, C: 28, D: 43, E: 127, F: 22, G: 20, H: 61, I: 70,
  J: 2, K: 8, L: 40, M: 24, N: 68, O: 75, P: 19, Q: 1, R: 60, S: 63,
  T: 91, U: 28, V: 10, W: 24, X: 2, Y: 20, Z: 1,
};

// Length bonus: a word scores its letter sum times its length times this.
export const LENGTH_BONUS = { 3: 1, 4: 1.5, 5: 2, 6: 2.5, 7: 3, 8: 3.5, 9: 4, 10: 4.5 };
export const GOLD_MULTIPLIER = 2; // a word holding a golden letter pays double

// Canvas and layout.
export const CANVAS_W = COLS * CELL;
export const CANVAS_H = ROWS * CELL;
export const FLASH_MS = 420; // how long a found word flashes before clearing
export const POPUP_MS = 1100; // floating "+120" score popup lifetime

// A tiny deterministic RNG (mulberry32) so screenshot mode (?shot=...&seed=N)
// and the play-tests can replay the exact same letter stream.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
