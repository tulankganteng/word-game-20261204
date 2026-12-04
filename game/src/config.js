// Every tuning number and colour in one place. The well is 7 columns wide and 10
// rows tall; the renderer scales it to the window, so no rule below depends on the
// screen size.

export const COLS = 7;
export const ROWS = 10;

/** Lives a round starts with. */
export const LIVES = 3;

/** A word must be at least this many letters to bank. */
export const MIN_WORD = 3;

/** How fast tiles step down one row, and how often a new tile spawns, at level 1. */
export const FALL_MS = 950;
export const SPAWN_MS = 1400;
/** Per level, intervals shrink by these factors (the rain gets faster and heavier). */
export const FALL_SCALE = 0.93;
export const SPAWN_SCALE = 0.94;
/** Points that earn the next level. */
export const LEVEL_EVERY = 120;
/** The fastest the rain ever gets, in milliseconds per step. */
export const FALL_MIN_MS = 320;
export const SPAWN_MIN_MS = 450;

/** Milliseconds a tile may sit on the floor row before it burns a life. */
export const FLOOR_GRACE_MS = 7000;

/** Score: the sum of the word's letter values, times a length bonus, times 2 on a chain. */
export const LENGTH_BONUS = [
  { min: 6, mult: 2 },
  { min: 5, mult: 1.5 },
];
export const CHAIN_MULT = 2;

/** Scrabble-like letter values. */
export const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1, M: 3,
  N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8, Y: 4, Z: 10,
};

/** How often each letter rains down (weights, not counts): common letters fall more. */
export const LETTER_WEIGHTS = {
  A: 9, B: 3, C: 4, D: 5, E: 12, F: 2, G: 4, H: 3, I: 9, J: 1, K: 2, L: 6, M: 4,
  N: 7, O: 8, P: 4, Q: 1, R: 7, S: 7, T: 9, U: 4, V: 2, W: 2, X: 1, Y: 2, Z: 1,
};

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'letterfall.best';

/** Colours for the five letter-value tiers, low to high. */
export const TIER_COLORS = ['#3d7ea6', '#4a9e6d', '#c98f2d', '#b4552d', '#8e44ad'];

export const PALETTE = {
  backdrop: '#141821',
  well: '#1d2331',
  wellLine: '#2b3347',
  floor: '#3a2b2b',
  panel: '#232a3a',
  text: '#eef1f5',
  muted: '#9aa3b5',
  accent: '#f2c94c',
  chain: '#7ee787',
  danger: '#e5534b',
  selected: '#f2c94c',
};

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;
