// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules
// forward from a fresh well, steered by a gentle autopilot that banks short words
// and rescues floor tiles about to burn, so the frame is what a short game really
// looks like and the same seed always gives the same frame.

import { ROWS, STEP } from './config.js';
import { EVENT_OVER } from './engine.js';
import { WORDS } from './words.js';

const START_SECONDS = 8;
const PLAY_SECONDS = 30;
const END_LIMIT_SECONDS = 600;
/** The autopilot banks a short word this often, in sim seconds. */
const BANK_EVERY = 6;
/** A floor tile this far into its fuse gets rescued first. */
const URGENT_MS = 4000;

/** Words of 4 letters or fewer: the autopilot's steady diet, so the board stays full. */
const SHORT_WORDS = WORDS.filter((w) => w.length <= 4);

/** Advance the engine in fixed steps for `seconds` of game time. */
function simulate(engine, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let index = 0; index < steps; index += 1) {
    if (engine.step(STEP * 1000).events & EVENT_OVER) break;
  }
}

/** Bank the first word from `list` that the board can spell; false when none fits. */
function bankFrom(engine, list) {
  const found = engine.findWord(list);
  if (!found) return false;
  for (const id of found.ids) engine.toggleTile(id);
  return engine.submitWord().ok;
}

/** Bank a word that uses `letter` — the rescue for a floor tile about to burn. */
function bankWithLetter(engine, letter) {
  const list = WORDS.filter((w) => w.includes(letter) && w.length <= 5);
  return bankFrom(engine, list);
}

/**
 * Play for `seconds` the way a careful player would: bank a short word every few
 * seconds, and whenever a floor tile's fuse is more than half spent, bank a word
 * that uses its letter before it burns.
 */
function autoplay(engine, seconds) {
  let sinceBank = 0;
  const steps = Math.round(seconds / STEP);
  for (let index = 0; index < steps; index += 1) {
    const { events } = engine.step(STEP * 1000);
    if (events & EVENT_OVER) break;
    sinceBank += STEP;
    const urgent = engine.state.tiles.find(
      (t) => t.row === ROWS - 1 && t.floorSince !== null
        && engine.state.timeMs - t.floorSince > URGENT_MS,
    );
    if (urgent) {
      bankWithLetter(engine, urgent.letter);
      sinceBank = 0;
    } else if (sinceBank >= BANK_EVERY) {
      sinceBank = 0;
      bankFrom(engine, SHORT_WORDS);
    }
  }
}

export function stageShot(name, engine) {
  engine.reset();
  if (name !== 'play' && name !== 'end') {
    simulate(engine, START_SECONDS);
    return { screen: 'title', best: 0 };
  }
  if (name === 'play') {
    autoplay(engine, PLAY_SECONDS);
    // Leave a word half-built on the board, the way a player mid-thought looks.
    // If the board is too bare for a word, let a little more rain fall first.
    let found = engine.findWord(WORDS);
    for (let tries = 0; found === null && tries < 3; tries += 1) {
      simulate(engine, 3);
      found = engine.findWord(WORDS);
    }
    if (found) {
      for (const id of found.ids.slice(0, 3)) engine.toggleTile(id);
    }
    return { screen: 'play', best: engine.state.score };
  }
  // The end scene: a good run first, then nobody banks a word and the floor
  // fuses burn the lives away — a game over with a real score behind it.
  autoplay(engine, PLAY_SECONDS);
  simulate(engine, END_LIMIT_SECONDS);
  return { screen: engine.state.over ? 'over' : 'play', best: engine.state.score };
}
