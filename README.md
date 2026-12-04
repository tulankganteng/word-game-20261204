# Letterfall — Chain the Rain

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/tulankganteng/word-game-20261204/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/tulankganteng/word-game-20261204/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Play it on [make.fun](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).

A word game people want to replay: **letter tiles rain into a well, and you spell
words out of the falling letters before they hit the floor.**

## The twist

Every word you bank ends on a letter — and the next word **must start with that
letter to score double**. Chain words letter-to-letter while the rain speeds up:
`STONE → EAGLE → EARN → NEST` is worth twice as much as the same words played
apart. Planning the chain while tiles fall is the whole game.

## How to play

- **Catch letters:** click tiles in order, or just type the letters on your
  keyboard — the lowest matching tile is picked up for you.
- **Bank a word:** press `Enter` (or the BANK button). Words must be 3+ letters
  and in the dictionary. A valid word clears its tiles; the tiles above drop down.
- **Don't let tiles touch the floor:** a tile sitting on the floor row starts a
  fuse. Use it in a word before the fuse burns out, or you lose a life.
- **3 lives.** The rain gets faster and heavier every level (every 120 points).
- **Score:** letter values × word length bonus (5 letters ×1.5, 6+ ×2), doubled
  again on a chain. Long words and long chains are how you climb.

## Controls

| Input | Does |
|---|---|
| Click a tile / type a letter | Add its letter to your word |
| `Enter` / BANK button | Bank the word |
| `Backspace` | Take the last letter back |
| `Esc` | Clear your word |
| `P` | Pause |
| `Space` / click | Start / play again |

## Files

- `game/index.html` — the page: board, HUD, title / pause / game-over screens.
- `game/src/config.js` — every tuning number, colour and letter value.
- `game/src/words.js` — the dictionary (~1,100 common words, 3–7 letters).
- `game/src/random.js` — seeded random numbers (deterministic screenshots).
- `game/src/engine.js` — the rules: rain, landing, gravity, chains, lives, levels.
- `game/src/render.js` — paints the board, tiles, HUD and screens.
- `game/src/input.js` — keyboard and mouse, turned into game actions.
- `game/src/audio.js` — tiny WebAudio bleeps, no sound files.
- `game/src/shots.js` — stages the start / play / end scenes for screenshots.
- `game/src/main.js` — boots the game, runs the loop, keeps the best score.

Play it: serve `game/` with any static server and open `index.html`. No install,
no network, no account. Screenshots are staged with `?shot=start|play|end&seed=1`.
