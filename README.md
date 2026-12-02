# WORDROP

[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/competitions/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Arik2779/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rank.svg)](https://make.fun/competitions/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Arik2779/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/reward.svg)](https://make.fun/competitions/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**WORDROP** — the falling-letter word game. Letters rain down one at a time onto a
10×14 board. Steer each letter, spell real English words across a row, and clear
them before the stack reaches the top. A 3-minute round, a built-in dictionary of
2,400+ common words, and one twist: every 15th letter is **golden** and doubles
any word it lands in.

## How to play

- **← →** steer the falling letter · **↓** fast drop · **Space** slam it down
- Click a column to slide a letter there; on-screen buttons work too
- A horizontal run of 3+ letters that forms a real English word flashes, clears
  and scores: letter values × word-length bonus × combo (chains after the fall
  pay x2, x3…)
- **Golden letter** (every 15th drop, marked ★): any cleared word holding it
  scores double
- Round ends after **3:00** or when the stack tops out. Longest word, best word
  and words found are shown at the end.

## Run it

No install, no network, no build step. Serve `game/` with any static server and
open `index.html` in desktop Chrome:

```sh
python3 -m http.server 8080 --directory game
# open http://localhost:8080
```

## Files

| Path | What it is |
| --- | --- |
| `game/index.html` | The page: board, score panel, how-to-play, start / game-over screens |
| `game/style.css` | All styling |
| `game/src/config.js` | Grid, timing, scoring, letter weights, the seeded RNG |
| `game/src/wordlist.js` | The dictionary (~2,400 common English words, 3–10 letters) |
| `game/src/letters.js` | Weighted letter draws and the golden-letter rhythm |
| `game/src/engine.js` | Grid, falling letter, word scan, clears, gravity, chains, clock |
| `game/src/input.js` | Keyboard + mouse/touch controls |
| `game/src/render.js` | Canvas board drawing and the DOM HUD |
| `game/src/audio.js` | WebAudio synth beeps — no audio files |
| `game/src/shots.js` | Deterministic demo states for screenshots (`?shot=start\|play\|end&seed=N`) |
| `game/src/main.js` | Boot, frame loop, screens, score popups |
| `main.ts` | Hand-in program: copies `game/` + `screenshots/` to `/output`, writes `dossier.json` |
| `vendor/makefun-game.ts` | The make.fun dossier library, unchanged from the kit |

## Entry

Built for the make.fun competition
[**Build a Word Game People Want to Play**](https://make.fun/competitions/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
(slug `u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01`). License: MIT.
