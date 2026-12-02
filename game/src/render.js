// WORDROP — render.js
// Everything the player sees: the canvas board (grid, tiles, the falling
// letter, its ghost landing spot, the word flash) and the DOM side panel
// (score, timer, next letter, words found, combo).

import { COLS, ROWS, CELL, CANVAS_W, CANVAS_H, ROUND_SECONDS, GOLDEN_EVERY } from './config.js';

const TILE_NORMAL = '#4658c8';
const TILE_NORMAL_EDGE = '#2f3f9e';
const TILE_GOLD = '#f2b705';
const TILE_GOLD_EDGE = '#b97f02';
const TILE_TEXT = '#f4f6ff';
const TILE_GOLD_TEXT = '#3a2a00';
const BOARD_BG = '#181f38';
const GRID_LINE = 'rgba(255,255,255,0.06)';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawTile(ctx, x, y, tile, alpha = 1, scale = 1) {
  const pad = 3;
  const w = CELL - pad * 2;
  const h = CELL - pad * 2;
  const cx = x + CELL / 2;
  const cy = y + CELL / 2;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.translate(-cx, -cy);
  roundRect(ctx, x + pad, y + pad, w, h, 9);
  ctx.fillStyle = tile.gold ? TILE_GOLD : TILE_NORMAL;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = tile.gold ? TILE_GOLD_EDGE : TILE_NORMAL_EDGE;
  ctx.stroke();
  if (tile.gold) {
    // A small star in the corner marks the golden letter.
    ctx.fillStyle = 'rgba(58,42,0,0.85)';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('★', x + pad + 4, y + pad + 3);
  }
  ctx.fillStyle = tile.gold ? TILE_GOLD_TEXT : TILE_TEXT;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tile.ch, cx, cy + 1);
  ctx.restore();
}

function landingRow(game) {
  if (!game.falling) return -1;
  let row = Math.floor(game.falling.row);
  while (row + 1 < ROWS && game.grid[row + 1][game.falling.col] === null) row++;
  return row;
}

export function drawGame(canvas, game, now) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = BOARD_BG;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Grid lines.
  ctx.strokeStyle = GRID_LINE;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let c = 1; c < COLS; c++) {
    ctx.moveTo(c * CELL, 0);
    ctx.lineTo(c * CELL, CANVAS_H);
  }
  for (let r = 1; r < ROWS; r++) {
    ctx.moveTo(0, r * CELL);
    ctx.lineTo(CANVAS_W, r * CELL);
  }
  ctx.stroke();

  // The top two rows are the danger zone: a soft red wash warns the stack
  // is close to the top.
  ctx.fillStyle = 'rgba(255,70,70,0.05)';
  ctx.fillRect(0, 0, CANVAS_W, CELL * 2);

  // Settled tiles.
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const tile = game.grid[r][c];
      if (tile) drawTile(ctx, c * CELL, r * CELL, tile);
    }
  }

  // Ghost: where the falling letter will land.
  if (game.falling && game.screen === 'play') {
    const ghost = landingRow(game);
    const f = game.falling;
    if (ghost >= 0 && ghost !== Math.floor(f.row)) {
      ctx.save();
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = f.gold ? TILE_GOLD : '#8fa2ff';
      ctx.lineWidth = 2;
      roundRect(ctx, f.col * CELL + 4, ghost * CELL + 4, CELL - 8, CELL - 8, 8);
      ctx.stroke();
      ctx.restore();
    }
    // The falling letter itself, eased between rows.
    drawTile(ctx, f.col * CELL, f.row * CELL, { ch: f.ch, gold: f.gold });
  }

  // A found word flashes white-gold until it clears.
  if (game.flash) {
    const pulse = 0.55 + 0.45 * Math.sin(now / 55);
    ctx.save();
    ctx.globalAlpha = 0.35 + 0.45 * pulse;
    ctx.fillStyle = '#ffe066';
    for (const cell of game.flash.cells) {
      roundRect(ctx, cell.col * CELL + 3, cell.row * CELL + 3, CELL - 6, CELL - 6, 9);
      ctx.fill();
    }
    ctx.restore();
    ctx.save();
    ctx.fillStyle = '#fff3b0';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const cell of game.flash.cells) {
      const tile = game.grid[cell.row][cell.col];
      if (tile) ctx.fillText(tile.ch, cell.col * CELL + CELL / 2, cell.row * CELL + CELL / 2 + 1);
    }
    ctx.restore();
  }
}

function formatTime(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function updateHud(game, els) {
  els.score.textContent = String(game.score);
  els.time.textContent = formatTime(game.timeLeftMs);
  els.time.classList.toggle('low', game.timeLeftMs <= 30000 && game.screen === 'play');
  els.drops.textContent = String(game.drops);
  els.cleared.textContent = String(game.clearedCount);

  // Next-letter preview tile, plus how far away the next golden letter is.
  if (game.next) {
    els.nextLetter.textContent = game.next.ch;
    els.nextLetter.classList.toggle('gold', !!game.next.gold);
    if (game.next.gold) {
      els.nextNote.textContent = 'GOLD — doubles a word!';
    } else {
      const untilGold = GOLDEN_EVERY - (game.drops % GOLDEN_EVERY);
      els.nextNote.textContent = untilGold === 1
        ? 'golden letter next drop'
        : `golden letter in ${untilGold} drops`;
    }
  }

  // Combo badge only shows while a chain is paying.
  if (game.combo > 1 && game.flash) {
    els.combo.textContent = `COMBO x${game.combo}`;
    els.combo.hidden = false;
  } else {
    els.combo.hidden = true;
  }

  // Words found, newest first, capped at the last eight.
  const recent = game.wordsFound.slice(-8).reverse();
  els.wordsList.innerHTML = '';
  for (const entry of recent) {
    const li = document.createElement('li');
    li.textContent = `${entry.word.toUpperCase()}  +${entry.points}`;
    if (entry.gold) li.classList.add('gold-word');
    els.wordsList.appendChild(li);
  }
  if (recent.length === 0) {
    const li = document.createElement('li');
    li.className = 'empty';
    li.textContent = 'No words yet — spell one!';
    els.wordsList.appendChild(li);
  }
}

export { formatTime, ROUND_SECONDS };
