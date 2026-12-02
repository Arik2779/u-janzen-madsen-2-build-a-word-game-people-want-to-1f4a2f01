// WORDROP — main.js
// Boot and the frame loop. Owns the three screens (start / play / game
// over), the floating score popups, pause and mute, and the deterministic
// screenshot mode (?shot=start|play|end&seed=N).

import { CELL, CANVAS_W, CANVAS_H, makeRng, POPUP_MS } from './config.js';
import { createGame, startRound, update, endRound } from './engine.js';
import { drawGame, updateHud } from './render.js';
import { bindInput } from './input.js';
import { sfx, toggleMuted } from './audio.js';
import { applyShotMode } from './shots.js';

const $ = (id) => document.getElementById(id);

const canvas = $('board');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

const els = {
  score: $('score'),
  time: $('time'),
  drops: $('drops'),
  cleared: $('cleared'),
  nextLetter: $('next-letter'),
  nextNote: $('next-note'),
  combo: $('combo'),
  wordsList: $('words-list'),
  popups: $('popups'),
  startScreen: $('screen-start'),
  overScreen: $('screen-over'),
  finalScore: $('final-score'),
  finalWords: $('final-words'),
  finalLongest: $('final-longest'),
  finalBest: $('final-best'),
  finalReason: $('final-reason'),
  pauseBanner: $('paused'),
};

const buttons = {
  left: $('btn-left'),
  right: $('btn-right'),
  down: $('btn-down'),
  slam: $('btn-slam'),
};

const game = createGame(makeRng((Math.random() * 1e9) | 0));
let paused = false;
let lastWordsCount = 0;
let lastFlashCells = null;
let lastFlashWords = null;

function showScreen(name) {
  els.startScreen.hidden = name !== 'start';
  els.overScreen.hidden = name !== 'over';
}

function beginRound() {
  paused = false;
  els.pauseBanner.hidden = true;
  startRound(game, performance.now());
  lastWordsCount = 0;
  sfx.start();
  showScreen('play');
}

function showGameOver() {
  els.finalScore.textContent = String(game.score);
  els.finalWords.textContent = String(game.wordsFound.length);
  els.finalLongest.textContent = game.longestWord
    ? game.longestWord.toUpperCase()
    : '—';
  els.finalBest.textContent = game.bestWord
    ? `${game.bestWord.toUpperCase()}  +${game.bestPoints}`
    : '—';
  els.finalReason.textContent = game.overReason === 'time'
    ? 'Time ran out — three minutes, gone in a flash.'
    : 'The stack reached the top of the board.';
  sfx.over();
  showScreen('over');
}

const hooks = {
  onStart: beginRound,
  onRestart: beginRound,
  onPause: () => {
    if (game.screen !== 'play') return;
    paused = !paused;
    els.pauseBanner.hidden = !paused;
  },
  onMute: () => {
    const nowMuted = toggleMuted();
    $('btn-mute').textContent = nowMuted ? '🔇 Sound off' : '🔊 Sound on';
  },
};

bindInput(game, canvas, buttons, hooks);

$('btn-start').addEventListener('click', beginRound);
$('btn-again').addEventListener('click', beginRound);
$('btn-mute').addEventListener('click', hooks.onMute);
$('btn-pause').addEventListener('click', hooks.onPause);

// Floating "+120" popups: when a flashing word clears, its points rise
// from the word's place on the board and fade away.
function spawnPopups(cells, words) {
  if (!cells || !words) return;
  const boardRect = canvas.getBoundingClientRect();
  const wrapRect = els.popups.getBoundingClientRect();
  const scale = boardRect.width / CANVAS_W;
  const midCol = cells.reduce((s, c) => s + c.col, 0) / cells.length;
  const midRow = cells.reduce((s, c) => s + c.row, 0) / cells.length;
  const x = (midCol + 0.5) * CELL * scale + (boardRect.left - wrapRect.left);
  const y = midRow * CELL * scale + (boardRect.top - wrapRect.top);
  for (const w of words) {
    const el = document.createElement('div');
    el.className = 'popup' + (w.gold ? ' gold' : '');
    el.textContent = `+${w.points}  ${w.word.toUpperCase()}`;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    els.popups.appendChild(el);
    window.setTimeout(() => el.remove(), POPUP_MS);
  }
  if (words.some((w) => w.gold)) sfx.clear(true);
  else sfx.clear(false);
}

function frame(now) {
  if (game.screen === 'play' && !paused) {
    update(game, now);
    // A flash just ended: the engine cleared the word and banked the score.
    if (lastFlashCells && !game.flash && game.wordsFound.length > lastWordsCount) {
      spawnPopups(lastFlashCells, lastFlashWords);
    }
    if (game.flash) {
      lastFlashCells = game.flash.cells;
      lastFlashWords = game.flash.words;
    }
    lastWordsCount = game.wordsFound.length;
    if (game.screen === 'over') showGameOver();
  }
  drawGame(canvas, game, now);
  updateHud(game, els);
  requestAnimationFrame(frame);
}

// Screenshot mode: ?shot=play or ?shot=end builds a demo state to capture.
const shot = applyShotMode(game);
if (shot === 'play') {
  showScreen('play');
  lastWordsCount = game.wordsFound.length;
} else if (shot === 'end') {
  showGameOver();
} else {
  showScreen('start');
}

requestAnimationFrame(frame);

// A small handle for play-tests and debugging: the state, the engine, and
// a way to force a word onto the board. Not part of the game UI.
window.WORDROP = { game, startRound, update, endRound, beginRound };
