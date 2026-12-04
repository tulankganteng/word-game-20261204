// The rules of Letterfall, with no DOM in them: a well 7 columns wide and 10 rows
// tall, letter tiles that rain down, words banked out of the falling letters, and
// the chain twist — a word that starts with the last letter of the word before it
// scores double. Tiles that sit on the floor row burn a life when their fuse runs
// out. The engine steps in milliseconds and reports what happened as events, so the
// renderer, the sounds and the screenshot staging all read the same truth.

import {
  CHAIN_MULT, COLS, FALL_MIN_MS, FALL_MS, FALL_SCALE, FLOOR_GRACE_MS, LENGTH_BONUS,
  LETTER_VALUES, LETTER_WEIGHTS, LEVEL_EVERY, LIVES, MIN_WORD, ROWS, SPAWN_MIN_MS,
  SPAWN_MS, SPAWN_SCALE,
} from './config.js';
import { isWord } from './words.js';

export const EVENT_NONE = 0;
export const EVENT_SPAWN = 1 << 0;
export const EVENT_LAND = 1 << 1;
export const EVENT_WORD = 1 << 2;
export const EVENT_INVALID = 1 << 3;
export const EVENT_BURN = 1 << 4;
export const EVENT_LEVEL = 1 << 5;
export const EVENT_OVER = 1 << 6;

/** One falling or landed tile. `row` is its cell; `fuse` counts down only on the floor. */
export function letterValue(letter) {
  return LETTER_VALUES[letter] ?? 1;
}

export function lengthMultiplier(length) {
  for (const bonus of LENGTH_BONUS) if (length >= bonus.min) return bonus.mult;
  return 1;
}

/** The score a word earns: letter values, times the length bonus, times 2 on a chain. */
export function scoreWord(word, chained) {
  let sum = 0;
  for (const letter of word) sum += letterValue(letter);
  let score = Math.round(sum * lengthMultiplier(word.length));
  if (chained) score *= CHAIN_MULT;
  return score;
}

export function createEngine(random) {
  let nextId = 1;
  const state = {
    tiles: [],
    selected: [],
    score: 0,
    lives: LIVES,
    level: 1,
    wordsFound: 0,
    longestWord: '',
    bestWord: '',
    bestWordScore: 0,
    lastWord: '',
    chainCount: 0,
    over: false,
    timeMs: 0,
    spawnInMs: 600,
    fallInMs: FALL_MS,
  };

  function fallInterval() {
    return Math.max(FALL_MIN_MS, FALL_MS * Math.pow(FALL_SCALE, state.level - 1));
  }

  function spawnInterval() {
    return Math.max(SPAWN_MIN_MS, SPAWN_MS * Math.pow(SPAWN_SCALE, state.level - 1));
  }

  function tileAt(col, row) {
    return state.tiles.find((t) => t.col === col && t.row === row) ?? null;
  }

  function spawnTile() {
    // A new tile drops into a column whose top cell is free.
    const freeCols = [];
    for (let col = 0; col < COLS; col += 1) {
      if (!tileAt(col, 0)) freeCols.push(col);
    }
    if (freeCols.length === 0) return null;
    const col = freeCols[random.int(freeCols.length)];
    const letter = random.weighted(LETTER_WEIGHTS);
    const tile = {
      id: nextId,
      letter,
      value: letterValue(letter),
      col,
      row: 0,
      falling: true,
      floorSince: null,
    };
    nextId += 1;
    state.tiles.push(tile);
    return tile;
  }

  function markLanded(tile) {
    tile.falling = false;
    if (tile.row === ROWS - 1) tile.floorSince = state.timeMs;
  }

  /** Drop every tile that has empty space below it, until all stacks rest. */
  function applyGravity() {
    let moved = true;
    while (moved) {
      moved = false;
      for (const tile of state.tiles) {
        const below = tile.row + 1;
        if (below < ROWS && !tileAt(tile.col, below)) {
          tile.row = below;
          tile.falling = false;
          moved = true;
        }
      }
    }
    for (const tile of state.tiles) {
      if (tile.row === ROWS - 1 && tile.floorSince === null) tile.floorSince = state.timeMs;
      if (tile.row < ROWS - 1) tile.floorSince = null;
    }
  }

  function stepFall() {
    // Every falling tile steps down one row; one that cannot move has landed.
    const falling = state.tiles.filter((t) => t.falling).sort((a, b) => b.row - a.row);
    let landed = 0;
    for (const tile of falling) {
      const below = tile.row + 1;
      if (below >= ROWS || tileAt(tile.col, below)) {
        markLanded(tile);
        landed += 1;
      } else {
        tile.row = below;
        if (tile.row === ROWS - 1) markLanded(tile);
      }
    }
    return landed;
  }

  function checkFloorBurns() {
    // A tile that has sat on the floor past its fuse burns: one life, and it is gone.
    let burned = null;
    for (const tile of state.tiles) {
      if (tile.floorSince !== null && state.timeMs - tile.floorSince >= FLOOR_GRACE_MS) {
        burned = tile;
        break;
      }
    }
    if (!burned) return null;
    state.tiles = state.tiles.filter((t) => t.id !== burned.id);
    state.selected = state.selected.filter((id) => id !== burned.id);
    state.lives -= 1;
    if (state.lives <= 0) state.over = true;
    applyGravity();
    return burned;
  }

  function checkLevel() {
    const level = Math.floor(state.score / LEVEL_EVERY) + 1;
    if (level === state.level) return false;
    state.level = level;
    return true;
  }

  /** Advance the rain by `dtMs`. Returns an events bitmask plus details. */
  function step(dtMs) {
    if (state.over) return { events: EVENT_NONE };
    state.timeMs += dtMs;
    let events = EVENT_NONE;
    const detail = {};
    state.spawnInMs -= dtMs;
    if (state.spawnInMs <= 0) {
      state.spawnInMs += spawnInterval();
      const tile = spawnTile();
      if (tile) {
        events |= EVENT_SPAWN;
        detail.spawned = tile;
      }
    }
    state.fallInMs -= dtMs;
    if (state.fallInMs <= 0) {
      state.fallInMs += fallInterval();
      if (stepFall() > 0) events |= EVENT_LAND;
    }
    const burned = checkFloorBurns();
    if (burned) {
      events |= EVENT_BURN;
      detail.burned = burned;
      if (state.over) events |= EVENT_OVER;
    }
    if (checkLevel()) events |= EVENT_LEVEL;
    return { events, ...detail };
  }

  function reset() {
    state.tiles = [];
    state.selected = [];
    state.score = 0;
    state.lives = LIVES;
    state.level = 1;
    state.wordsFound = 0;
    state.longestWord = '';
    state.bestWord = '';
    state.bestWordScore = 0;
    state.lastWord = '';
    state.chainCount = 0;
    state.over = false;
    state.timeMs = 0;
    state.spawnInMs = 600;
    state.fallInMs = FALL_MS;
  }

  // ---- playing a word ----

  function selectedTiles() {
    return state.selected
      .map((id) => state.tiles.find((t) => t.id === id))
      .filter((t) => t !== undefined);
  }

  function selectedWord() {
    return selectedTiles().map((t) => t.letter).join('');
  }

  /** The letter the next word must start with to chain, or '' when any word chains. */
  function chainLetter() {
    return state.lastWord === '' ? '' : state.lastWord[state.lastWord.length - 1];
  }

  /** Add a tile to the word, or take it back out again when it is already in. */
  function toggleTile(id) {
    const tile = state.tiles.find((t) => t.id === id);
    if (!tile || state.over) return false;
    const at = state.selected.indexOf(id);
    if (at >= 0) state.selected.splice(at, 1);
    else state.selected.push(id);
    return true;
  }

  /** Pick up the lowest unselected tile carrying `letter`, for keyboard play. */
  function pickLetter(letter) {
    const upper = letter.toUpperCase();
    let best = null;
    for (const tile of state.tiles) {
      if (tile.letter !== upper || state.selected.includes(tile.id)) continue;
      if (!best || tile.row > best.row) best = tile;
    }
    if (!best) return false;
    state.selected.push(best.id);
    return true;
  }

  function deselectLast() {
    state.selected.pop();
  }

  function clearSelection() {
    state.selected = [];
  }

  /**
   * Bank the selected word. Returns { ok, word, score, chained, reason }.
   * A chained word starts with the last letter of the word before it and scores double.
   */
  function submitWord() {
    const word = selectedWord();
    if (word.length < MIN_WORD) return { ok: false, word, score: 0, chained: false, reason: 'too short' };
    if (!isWord(word)) return { ok: false, word, score: 0, chained: false, reason: 'not a word' };
    const chained = state.lastWord !== '' && word[0] === state.lastWord[state.lastWord.length - 1];
    const score = scoreWord(word, chained);
    const ids = new Set(state.selected);
    state.tiles = state.tiles.filter((t) => !ids.has(t.id));
    state.selected = [];
    state.score += score;
    state.wordsFound += 1;
    if (word.length > state.longestWord.length) state.longestWord = word;
    if (score > state.bestWordScore) {
      state.bestWordScore = score;
      state.bestWord = word;
    }
    state.lastWord = word;
    if (chained) state.chainCount += 1;
    applyGravity();
    if (checkLevel()) return { ok: true, word, score, chained, leveled: true };
    return { ok: true, word, score, chained };
  }

  /**
   * Find a bankable word in the letters on the board, longest first. The screenshot
   * autopilot and the hint in the HUD both use this; it never invents a word.
   */
  function findWord(wordList) {
    const letters = state.tiles.map((t) => t.letter);
    const counts = {};
    for (const letter of letters) counts[letter] = (counts[letter] ?? 0) + 1;
    const byLength = [...wordList].sort((a, b) => b.length - a.length);
    for (const word of byLength) {
      if (word.length < MIN_WORD || word.length > letters.length) continue;
      const need = {};
      let fits = true;
      for (const letter of word) {
        need[letter] = (need[letter] ?? 0) + 1;
        if (need[letter] > (counts[letter] ?? 0)) {
          fits = false;
          break;
        }
      }
      if (!fits) continue;
      // Map the word's letters back onto tiles, in order.
      const used = new Set();
      const ids = [];
      for (const letter of word) {
        const tile = state.tiles.find((t) => t.letter === letter && !used.has(t.id));
        if (!tile) {
          fits = false;
          break;
        }
        used.add(tile.id);
        ids.push(tile.id);
      }
      if (fits) return { word, ids };
    }
    return null;
  }

  return {
    state, step, reset, tileAt, spawnTile, applyGravity, stepFall, checkFloorBurns,
    selectedTiles, selectedWord, chainLetter, toggleTile, pickLetter, deselectLast,
    clearSelection, submitWord, findWord,
  };
}
