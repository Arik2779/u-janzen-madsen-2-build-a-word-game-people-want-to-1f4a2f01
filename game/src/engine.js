// WORDROP — engine.js
// The game itself: the grid, the falling letter, locking, word scanning,
// clearing, gravity, chains, scoring and the round clock. No drawing here —
// render.js reads this state, and main.js drives update() each frame.

import {
  COLS, ROWS, MIN_WORD, ROUND_SECONDS, FALL_START_MS, FALL_MIN_MS,
  FALL_STEP_PER_MINUTE, LETTER_VALUES, LENGTH_BONUS, GOLD_MULTIPLIER,
  FLASH_MS,
} from './config.js';
import { drawLetter, isGoldenDrop, makeTile } from './letters.js';
import { longestWordIn } from './wordlist.js';

export function emptyGrid() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
}

export function createGame(rng) {
  return {
    rng,
    screen: 'start', // 'start' | 'play' | 'over'
    grid: emptyGrid(),
    falling: null, // { ch, col, row, gold } — row is a float while falling
    next: null, // the letter queued after the falling one
    drops: 0, // letters dropped so far (drives the golden rhythm)
    score: 0,
    wordsFound: [], // { word, points, gold } newest last
    longestWord: '',
    bestWord: '',
    bestPoints: 0,
    combo: 0, // chain multiplier for the current drop's clears
    clearedCount: 0,
    timeLeftMs: ROUND_SECONDS * 1000,
    fallMs: FALL_START_MS,
    fallAcc: 0, // milliseconds banked toward the next one-row step
    flash: null, // { cells: [{row,col}], word, points, gold, endsAt }
    overReason: '', // 'time' | 'stack'
    startedAt: 0,
    lastTick: 0,
  };
}

export function startRound(game, now) {
  game.screen = 'play';
  game.grid = emptyGrid();
  game.falling = null;
  game.score = 0;
  game.wordsFound = [];
  game.longestWord = '';
  game.bestWord = '';
  game.bestPoints = 0;
  game.combo = 0;
  game.clearedCount = 0;
  game.drops = 0;
  game.timeLeftMs = ROUND_SECONDS * 1000;
  game.fallMs = FALL_START_MS;
  game.fallAcc = 0;
  game.flash = null;
  game.overReason = '';
  game.startedAt = now;
  game.lastTick = now;
  game.next = drawNext(game);
  spawnFalling(game);
}

function drawNext(game) {
  game.drops += 1;
  return makeTile(drawLetter(game.rng), isGoldenDrop(game.drops));
}

function cellFree(game, row, col) {
  if (col < 0 || col >= COLS) return false;
  if (row >= ROWS) return false;
  if (row < 0) return true; // above the board is always free
  return game.grid[row][col] === null;
}

// The falling letter enters at the middle column. If the top is already
// stacked that high, the round ends right there.
function spawnFalling(game) {
  const tile = game.next;
  game.next = drawNext(game);
  const col = Math.floor(COLS / 2);
  if (!cellFree(game, 0, col) || !cellFree(game, 1, col)) {
    endRound(game, 'stack');
    return;
  }
  game.falling = { ch: tile.ch, gold: tile.gold, col, row: -1 };
}

export function moveFalling(game, dir) {
  if (game.screen !== 'play' || !game.falling) return false;
  const nextCol = game.falling.col + dir;
  // The letter sits between rows while it falls, so it must be free in
  // every row it overlaps, not just the one its top edge is in.
  const topRow = Math.floor(game.falling.row);
  const rows = game.falling.row === topRow ? [topRow] : [topRow, topRow + 1];
  for (const row of rows) if (!cellFree(game, row, nextCol)) return false;
  game.falling.col = nextCol;
  return true;
}

export function softDrop(game) {
  // One fast step down, used while Down is held.
  if (game.screen !== 'play' || !game.falling) return false;
  return stepFalling(game);
}

export function slamFalling(game) {
  // Drop straight to the floor and lock immediately.
  if (game.screen !== 'play' || !game.falling) return false;
  while (cellFree(game, Math.floor(game.falling.row) + 1, game.falling.col)) {
    game.falling.row += 1;
  }
  lockFalling(game);
  return true;
}

function stepFalling(game) {
  const row = Math.floor(game.falling.row);
  if (cellFree(game, row + 1, game.falling.col)) {
    game.falling.row += 1;
    return true;
  }
  lockFalling(game);
  return false;
}

function lockFalling(game) {
  const f = game.falling;
  const row = Math.floor(f.row);
  game.falling = null;
  if (row < 0) {
    endRound(game, 'stack');
    return;
  }
  game.grid[row][f.col] = makeTile(f.ch, f.gold);
  game.combo = 0;
  resolveBoard(game);
}

// Find every horizontal run of 3+ letters that holds a valid word. A run
// like CATDOG can hold two words; the scan takes the longest word, then
// looks again at what is left on either side of it.
function findWords(game) {
  const found = [];
  for (let r = 0; r < ROWS; r++) {
    let c = 0;
    while (c < COLS) {
      if (game.grid[r][c] === null) { c++; continue; }
      let end = c;
      while (end < COLS && game.grid[r][end] !== null) end++;
      // Run is [c, end). Split it into words, longest first.
      let segStart = c;
      let segEnd = end;
      while (segEnd - segStart >= MIN_WORD) {
        const run = game.grid[r].slice(segStart, segEnd).map((t) => t.ch).join('');
        const hit = longestWordIn(run);
        if (!hit) break;
        const cells = [];
        for (let i = 0; i < hit.len; i++) cells.push({ row: r, col: segStart + hit.start + i });
        found.push({ word: hit.word, cells });
        // Keep scanning the left and right leftovers of this run.
        const leftLen = hit.start;
        const rightStart = segStart + hit.start + hit.len;
        if (leftLen >= MIN_WORD) {
          // Left leftover first, as its own segment.
          found.push(...findWordsInRow(game, r, segStart, segStart + leftLen));
        }
        segStart = rightStart;
        segEnd = end;
        if (segEnd - segStart < MIN_WORD) break;
        // If the right leftover holds nothing, the loop's next pass ends it.
        if (!longestWordIn(game.grid[r].slice(segStart, segEnd).map((t) => t.ch).join(''))) break;
      }
      c = end;
    }
  }
  return found;
}

function findWordsInRow(game, r, from, to) {
  const out = [];
  let s = from;
  while (to - s >= MIN_WORD) {
    const run = game.grid[r].slice(s, to).map((t) => t.ch).join('');
    const hit = longestWordIn(run);
    if (!hit) break;
    const cells = [];
    for (let i = 0; i < hit.len; i++) cells.push({ row: r, col: s + hit.start + i });
    out.push({ word: hit.word, cells });
    if (hit.start >= MIN_WORD) out.push(...findWordsInRow(game, r, s, s + hit.start));
    s = s + hit.start + hit.len;
  }
  return out;
}

export function scoreWord(word, cells, game, combo) {
  let base = 0;
  let gold = false;
  for (const { row, col } of cells) {
    const tile = game.grid[row][col];
    base += LETTER_VALUES[tile.ch] || 1;
    if (tile.gold) gold = true;
  }
  const lenBonus = LENGTH_BONUS[Math.min(word.length, 10)] || 1;
  const points = Math.round(base * lenBonus * combo * (gold ? GOLD_MULTIPLIER : 1));
  return { points, gold };
}

function resolveBoard(game) {
  const found = findWords(game);
  if (found.length === 0) {
    spawnFalling(game);
    return;
  }
  // One flash for all the words found in this pass; they clear together.
  game.combo += 1;
  const cells = [];
  const scored = [];
  for (const hit of found) {
    const { points, gold } = scoreWord(hit.word, hit.cells, game, game.combo);
    scored.push({ word: hit.word, points, gold });
    for (const cell of hit.cells) cells.push(cell);
  }
  game.flash = {
    cells,
    words: scored,
    endsAt: performance.now() + FLASH_MS,
  };
  // Score and the words list update when the flash ends and the tiles clear.
  game.pendingScore = scored;
}

function applyClear(game) {
  const flash = game.flash;
  game.flash = null;
  const scored = game.pendingScore || [];
  game.pendingScore = null;
  for (const cell of flash.cells) game.grid[cell.row][cell.col] = null;
  for (const s of scored) {
    game.score += s.points;
    game.clearedCount += 1;
    game.wordsFound.push(s);
    if (s.word.length > game.longestWord.length) game.longestWord = s.word;
    if (s.points > game.bestPoints) {
      game.bestPoints = s.points;
      game.bestWord = s.word;
    }
  }
  applyGravity(game);
  // Chain: the fall may have lined up new words. They pay at a higher combo.
  const chained = findWords(game);
  if (chained.length > 0) {
    game.combo += 1;
    const cells = [];
    const rescored = [];
    for (const hit of chained) {
      const { points, gold } = scoreWord(hit.word, hit.cells, game, game.combo);
      rescored.push({ word: hit.word, points, gold });
      for (const cell of hit.cells) cells.push(cell);
    }
    game.flash = { cells, words: rescored, endsAt: performance.now() + FLASH_MS };
    game.pendingScore = rescored;
    return; // the next applyClear handles the chain
  }
  spawnFalling(game);
}

function applyGravity(game) {
  for (let c = 0; c < COLS; c++) {
    let write = ROWS - 1;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (game.grid[r][c] !== null) {
        if (write !== r) {
          game.grid[write][c] = game.grid[r][c];
          game.grid[r][c] = null;
        }
        write--;
      }
    }
  }
}

export function endRound(game, reason) {
  game.screen = 'over';
  game.overReason = reason;
  game.falling = null;
  game.flash = null;
}

export function update(game, now) {
  if (game.screen !== 'play') return;
  const dt = Math.min(now - game.lastTick, 250);
  game.lastTick = now;

  // The round clock.
  game.timeLeftMs -= dt;
  if (game.timeLeftMs <= 0) {
    game.timeLeftMs = 0;
    endRound(game, 'time');
    return;
  }
  // The fall speeds up as the round goes on.
  const elapsedMin = (ROUND_SECONDS * 1000 - game.timeLeftMs) / 60000;
  game.fallMs = Math.max(FALL_MIN_MS, FALL_START_MS - FALL_STEP_PER_MINUTE * elapsedMin);

  // A flashing word clears once its flash is over.
  if (game.flash && now >= game.flash.endsAt) applyClear(game);
  if (game.screen !== 'play') return;

  // Step the falling letter down on its timer.
  if (game.falling) {
    game.fallAcc += dt;
    while (game.fallAcc >= game.fallMs && game.falling) {
      game.fallAcc -= game.fallMs;
      stepFalling(game);
    }
  }
}
