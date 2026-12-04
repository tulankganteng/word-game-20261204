// Keyboard and mouse, turned into game actions. The game loop reads the actions once
// a frame, so a key held down never fires twice and a click never double-counts.

export const ACTION_CONFIRM = 1 << 0;
export const ACTION_PAUSE = 1 << 1;
export const ACTION_BACKSPACE = 1 << 2;
export const ACTION_CLEAR = 1 << 3;

export function createInput(doc, well) {
  let actions = 0;
  const letters = [];
  let clickedTileId = null;

  function onKey(event) {
    if (event.repeat) return;
    const key = event.key;
    if (key === 'Enter' || key === ' ') {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (key === 'p' || key === 'P') {
      actions |= ACTION_PAUSE;
    } else if (key === 'Backspace') {
      actions |= ACTION_BACKSPACE;
      event.preventDefault();
    } else if (key === 'Escape') {
      actions |= ACTION_CLEAR;
    } else if (/^[a-zA-Z]$/.test(key)) {
      letters.push(key.toUpperCase());
    }
  }

  function onClick(event) {
    const tile = event.target.closest('.tile');
    if (!tile) return;
    clickedTileId = Number.parseInt(tile.dataset.id, 10);
  }

  doc.addEventListener('keydown', onKey);
  well.addEventListener('click', onClick);

  /** Take this frame's actions and typed letters, then clear them. */
  function take() {
    const taken = { actions, letters: letters.splice(0), clickedTileId };
    actions = 0;
    clickedTileId = null;
    return taken;
  }

  return { take };
}
