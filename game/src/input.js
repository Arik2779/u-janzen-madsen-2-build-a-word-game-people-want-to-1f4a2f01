// WORDROP — input.js
// Keyboard and mouse controls. Arrow keys steer the falling letter, Down
// fast-drops, Space slams it down, P pauses, M mutes, Enter starts. The
// mouse steers too: click a column to slide the letter toward it, and the
// on-screen buttons do the same for touch players.

import { moveFalling, softDrop, slamFalling } from './engine.js';
import { sfx } from './audio.js';

export function bindInput(game, canvas, buttons, hooks) {
  // hooks: { onStart, onRestart, onPause, onMute } — supplied by main.js.

  function handleKey(e) {
    if (e.repeat && (e.code === 'Space' || e.code === 'Enter')) {
      e.preventDefault();
      return;
    }
    if (game.screen === 'start' && (e.code === 'Enter' || e.code === 'Space')) {
      e.preventDefault();
      hooks.onStart();
      return;
    }
    if (game.screen === 'over' && (e.code === 'Enter' || e.code === 'Space')) {
      e.preventDefault();
      hooks.onRestart();
      return;
    }
    if (game.screen !== 'play') return;
    switch (e.code) {
      case 'ArrowLeft':
        e.preventDefault();
        if (moveFalling(game, -1)) sfx.move();
        break;
      case 'ArrowRight':
        e.preventDefault();
        if (moveFalling(game, 1)) sfx.move();
        break;
      case 'ArrowDown':
        e.preventDefault();
        softDrop(game);
        break;
      case 'Space':
        e.preventDefault();
        if (slamFalling(game)) sfx.slam();
        break;
      case 'KeyP':
        hooks.onPause();
        break;
      case 'KeyM':
        hooks.onMute();
        break;
      default:
        break;
    }
  }
  window.addEventListener('keydown', handleKey);

  // Clicking a column slides the falling letter toward that column.
  canvas.addEventListener('pointerdown', (e) => {
    if (game.screen !== 'play' || !game.falling) return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (canvas.width / rect.width);
    const col = Math.floor(x / (canvas.width / 10));
    const target = Math.max(0, Math.min(9, col));
    let guard = 0;
    while (game.falling && game.falling.col !== target && guard++ < 12) {
      if (!moveFalling(game, target > game.falling.col ? 1 : -1)) break;
    }
    if (guard > 0) sfx.move();
  });

  // On-screen buttons: left, right, soft drop, slam. Hold-to-repeat for
  // left/right is handled by the browser's pointer repeat via pointerdown.
  buttons.left.addEventListener('click', () => {
    if (moveFalling(game, -1)) sfx.move();
  });
  buttons.right.addEventListener('click', () => {
    if (moveFalling(game, 1)) sfx.move();
  });
  buttons.down.addEventListener('click', () => softDrop(game));
  buttons.slam.addEventListener('click', () => {
    if (slamFalling(game)) sfx.slam();
  });

  return () => window.removeEventListener('keydown', handleKey);
}
