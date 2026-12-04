// Paints the well, the tiles and the HUD. The engine owns the truth; this file only
// turns state into DOM, so a screenshot and a live game paint exactly the same way.

import { COLS, FLOOR_GRACE_MS, ROWS, PALETTE, TIER_COLORS } from './config.js';

/** Which colour tier a letter value sits in, low to high. */
export function tierOf(value) {
  if (value >= 8) return 4;
  if (value >= 5) return 3;
  if (value >= 3) return 2;
  if (value >= 2) return 1;
  return 0;
}

export function createRenderer(doc) {
  const well = doc.getElementById('well');
  const wordBar = doc.getElementById('wordbar');
  const wordLetters = doc.getElementById('word-letters');
  const wordHint = doc.getElementById('word-hint');
  const messageEl = doc.getElementById('message');
  const scoreEl = doc.getElementById('hud-score');
  const bestEl = doc.getElementById('hud-best');
  const levelEl = doc.getElementById('hud-level');
  const livesEl = doc.getElementById('hud-lives');
  const chainEl = doc.getElementById('hud-chain');
  const wordsEl = doc.getElementById('hud-words');
  const overlays = {
    title: doc.getElementById('overlay-title'),
    paused: doc.getElementById('overlay-pause'),
    over: doc.getElementById('overlay-over'),
  };
  const overScore = doc.getElementById('over-score');
  const overWords = doc.getElementById('over-words');
  const overLongest = doc.getElementById('over-longest');
  const overBest = doc.getElementById('over-best');
  const overBestScore = doc.getElementById('over-best-score');

  /** One tile div per engine tile, reused across frames by id. */
  const tileEls = new Map();

  function tileEl(tile) {
    let el = tileEls.get(tile.id);
    if (!el) {
      el = doc.createElement('div');
      el.className = 'tile';
      el.dataset.id = String(tile.id);
      const letter = doc.createElement('span');
      letter.className = 'tile-letter';
      letter.textContent = tile.letter;
      const value = doc.createElement('span');
      value.className = 'tile-value';
      value.textContent = String(tile.value);
      const fuse = doc.createElement('span');
      fuse.className = 'tile-fuse';
      el.append(letter, value, fuse);
      well.appendChild(el);
      tileEls.set(tile.id, el);
    }
    return el;
  }

  /** Sync the well's tiles with the engine: move, colour, select, fuse. */
  function drawBoard(state, nowMs) {
    const seen = new Set();
    for (const tile of state.tiles) {
      seen.add(tile.id);
      const el = tileEl(tile);
      el.style.left = `${(tile.col / COLS) * 100}%`;
      el.style.top = `${(tile.row / ROWS) * 100}%`;
      el.style.background = TIER_COLORS[tierOf(tile.value)];
      el.classList.toggle('selected', state.selected.includes(tile.id));
      const onFloor = tile.row === ROWS - 1 && tile.floorSince !== null;
      el.classList.toggle('floor', onFloor);
      const fuse = el.querySelector('.tile-fuse');
      if (onFloor) {
        const left = Math.max(0, 1 - (nowMs - tile.floorSince) / FLOOR_GRACE_MS);
        fuse.style.width = `${Math.round(left * 100)}%`;
      } else {
        fuse.style.width = '0%';
      }
    }
    for (const [id, el] of tileEls) {
      if (!seen.has(id)) {
        el.remove();
        tileEls.delete(id);
      }
    }
  }

  /** The score, lives, level and chain target above the well. */
  function drawHud(state, best) {
    scoreEl.textContent = String(state.score);
    bestEl.textContent = String(Math.max(best, state.score));
    levelEl.textContent = String(state.level);
    wordsEl.textContent = String(state.wordsFound);
    livesEl.textContent = '♥'.repeat(state.lives) + '♡'.repeat(Math.max(0, 3 - state.lives));
    const chain = state.lastWord === '' ? '—' : state.lastWord[state.lastWord.length - 1];
    chainEl.textContent = chain;
    chainEl.parentElement.classList.toggle('chain-on', state.lastWord !== '');
  }

  /** The word being built, and what letter would chain it. */
  function drawWordBar(word, chainLetter) {
    wordLetters.textContent = word === '' ? 'Type or click letters…' : word;
    wordBar.classList.toggle('empty', word === '');
    wordHint.textContent =
      word === ''
        ? chainLetter === ''
          ? 'Any word banks. 3+ letters.'
          : `Start with ${chainLetter} for ×2!`
        : '';
  }

  /** One line of feedback under the well: what just happened, good or bad. */
  function setMessage(text, kind) {
    messageEl.textContent = text;
    messageEl.className = kind ? `message ${kind}` : 'message';
  }

  /** A floating score that rises and fades where the word was banked. */
  function popup(text, col) {
    const el = doc.createElement('div');
    el.className = 'popup';
    el.textContent = text;
    el.style.left = `${((col + 0.5) / COLS) * 100}%`;
    el.style.top = '42%';
    well.appendChild(el);
    window.setTimeout(() => el.remove(), 1200);
  }

  /** A red flash across the well when a floor tile burns a life. */
  function flashDanger() {
    well.classList.add('flash');
    window.setTimeout(() => well.classList.remove('flash'), 350);
  }

  /** Show one screen overlay and hide the others; 'play' hides them all. */
  function showScreen(name, state) {
    for (const [key, el] of Object.entries(overlays)) {
      if (el) el.classList.toggle('hidden', key !== name);
    }
    if (name === 'over' && state) {
      overScore.textContent = String(state.score);
      overWords.textContent = String(state.wordsFound);
      overLongest.textContent = state.longestWord === '' ? '—' : state.longestWord;
      overBest.textContent = state.bestWord === '' ? '—' : state.bestWord;
      overBestScore.textContent = String(state.bestWordScore);
    }
  }

  return { drawBoard, drawHud, drawWordBar, setMessage, popup, flashDanger, showScreen };
}
