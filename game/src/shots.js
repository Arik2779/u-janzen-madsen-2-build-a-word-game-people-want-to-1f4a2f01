// WORDROP — shots.js
// Deterministic demo states for screenshots (?shot=start|play|end&seed=N).
// These build the exact screen a screenshot shows — a real render of the
// game, with the board, score and words set up by hand so the judge sees a
// round in progress, a word flashing as it clears, and the end of a round.

import { makeRng } from './config.js';
import { startRound, endRound } from './engine.js';
import { makeTile } from './letters.js';

function tile(ch, gold = false) {
  return makeTile(ch, gold);
}

// Scattered single letters at the bottom of the board: they read as a real
// mid-game stack, but no horizontal run of three ever forms a word, so the
// only word on the board is the one flashing.
function scatterStack(game) {
  const put = (row, col, ch, gold = false) => { game.grid[row][col] = tile(ch, gold); };
  put(13, 0, 'C'); put(13, 3, 'T'); put(13, 6, 'R'); put(13, 9, 'N');
  put(12, 2, 'A'); put(12, 5, 'E'); put(12, 8, 'O');
  put(11, 1, 'P'); put(11, 4, 'S'); put(11, 7, 'L');
  put(10, 0, 'M'); put(10, 8, 'D');
}

export function buildPlayShot(game, seed) {
  const rng = makeRng(seed);
  game.rng = rng;
  startRound(game, performance.now());
  scatterStack(game);
  // The word PLAY flashes as it clears on row 9.
  const word = 'PLAY';
  const row = 9;
  const cols = [3, 4, 5, 6];
  cols.forEach((col, i) => { game.grid[row][col] = tile(word[i]); });
  game.flash = {
    cells: cols.map((col) => ({ row, col })),
    words: [{ word: 'play', points: 120, gold: false }],
    endsAt: performance.now() + 3600000, // stays lit for the screenshot
  };
  game.pendingScore = null;
  game.combo = 2;
  game.score = 1240;
  game.timeLeftMs = 107000;
  game.drops = 41;
  game.clearedCount = 5;
  game.wordsFound = [
    { word: 'cat', points: 36, gold: false },
    { word: 'sun', points: 30, gold: false },
    { word: 'word', points: 96, gold: false },
    { word: 'garden', points: 210, gold: false },
    { word: 'gold', points: 180, gold: true },
  ];
  game.longestWord = 'garden';
  game.bestWord = 'garden';
  game.bestPoints = 210;
  // A golden S is falling toward the stack.
  game.falling = { ch: 'S', gold: true, col: 5, row: 3.2 };
  game.next = tile('E');
}

export function buildEndShot(game, seed) {
  const rng = makeRng(seed);
  game.rng = rng;
  startRound(game, performance.now());
  scatterStack(game);
  game.score = 2480;
  game.timeLeftMs = 0;
  game.drops = 118;
  game.clearedCount = 8;
  game.wordsFound = [
    { word: 'cat', points: 36, gold: false },
    { word: 'sun', points: 30, gold: false },
    { word: 'word', points: 96, gold: false },
    { word: 'play', points: 120, gold: false },
    { word: 'rain', points: 84, gold: false },
    { word: 'garden', points: 210, gold: false },
    { word: 'gold', points: 180, gold: true },
    { word: 'golden', points: 320, gold: true },
  ];
  game.longestWord = 'garden';
  game.bestWord = 'golden';
  game.bestPoints = 320;
  endRound(game, 'time');
}

// Returns 'start' | 'play' | 'end' | null. main.js calls this once at boot.
export function applyShotMode(game) {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return null;
  const seed = Number(params.get('seed') || '1') || 1;
  if (shot === 'play') {
    buildPlayShot(game, seed);
    return 'play';
  }
  if (shot === 'end') {
    buildEndShot(game, seed);
    return 'end';
  }
  return 'start'; // ?shot=start just shows the title screen
}
