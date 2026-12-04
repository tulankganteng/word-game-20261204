// Boot and the one loop: input is read every frame, the engine advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between four screens: title, play, paused and game over.
//
// ?seed=N fixes the rain. ?shot=start|play|end (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createEngine, EVENT_BURN, EVENT_LEVEL, EVENT_OVER } from './engine.js';
import { createRenderer } from './render.js';
import { ACTION_BACKSPACE, ACTION_CLEAR, ACTION_CONFIRM, ACTION_PAUSE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const well = document.getElementById('well');
const status = document.getElementById('status');
const engine = createEngine(createRandom(seed));
const renderer = createRenderer(document);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function paint(screen, best) {
  renderer.drawBoard(engine.state, engine.state.timeMs);
  renderer.drawHud(engine.state, best);
  renderer.drawWordBar(engine.selectedWord(), engine.chainLetter());
  renderer.showScreen(screen, engine.state);
}

function runShot(name) {
  const scene = stageShot(name, engine);
  let painted = 0;
  function paintFrame() {
    paint(scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paintFrame);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paintFrame);
}

function runGame() {
  const input = createInput(document, well);
  let screen = 'title';
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each bank.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    audio.unlock();
    engine.reset();
    accumulator = 0;
    screen = 'play';
    renderer.setMessage('Spell words from the falling letters — bank them before they touch the floor!', '');
    announce(`Playing. ${engine.state.lives} lives.`);
  }

  function endGame() {
    screen = 'over';
    audio.over();
    if (engine.state.score > best) {
      best = engine.state.score;
      saveBest(best);
    }
    announce(`Game over. Score ${engine.state.score}. Best ${best}.`);
  }

  function bankWord() {
    const word = engine.selectedWord();
    if (word === '') return;
    const result = engine.submitWord();
    if (!result.ok) {
      renderer.setMessage(
        result.reason === 'too short' ? `"${word}" is too short — words need 3+ letters.` : `"${word}" is not in the dictionary.`,
        'bad',
      );
      audio.invalid();
      announce(`Not banked: ${word}.`);
      return;
    }
    const col = 3;
    renderer.popup(`+${result.score}${result.chained ? ' CHAIN ×2!' : ''}`, col);
    renderer.setMessage(
      result.chained
        ? `"${result.word}" banked for ${result.score} — chained ×2!`
        : `"${result.word}" banked for ${result.score}.`,
      'good',
    );
    audio.valid(result.chained);
    if (result.leveled) {
      renderer.setMessage(`Level ${engine.state.level} — the rain falls faster now!`, 'good');
      audio.level();
    }
    announce(`Banked ${result.word} for ${result.score}. Score ${engine.state.score}.`);
  }

  function handleActions() {
    const { actions, letters, clickedTileId } = input.take();
    if (clickedTileId !== null && screen === 'play') {
      audio.unlock();
      if (engine.toggleTile(clickedTileId)) audio.select();
    }
    for (const letter of letters) {
      if (screen === 'play' && engine.pickLetter(letter)) audio.select();
    }
    if (actions & ACTION_CONFIRM) {
      if (screen === 'play') bankWord();
      else if (screen === 'title' || screen === 'over') startGame();
      else if (screen === 'paused') {
        screen = 'play';
        announce('Playing.');
      }
    } else if (actions & ACTION_PAUSE) {
      if (screen === 'play') {
        screen = 'paused';
        announce('Paused.');
      } else if (screen === 'paused') {
        screen = 'play';
        announce('Playing.');
      }
    } else if (actions & ACTION_BACKSPACE && screen === 'play') {
      engine.deselectLast();
    } else if (actions & ACTION_CLEAR && screen === 'play') {
      engine.clearSelection();
    }
  }

  function step() {
    if (screen === 'title') {
      // Rain falls behind the title so the game already feels alive.
      engine.step(STEP * 1000);
      return;
    }
    const { events } = engine.step(STEP * 1000);
    if (events & EVENT_BURN) {
      renderer.flashDanger();
      audio.burn();
      renderer.setMessage(
        engine.state.lives > 0
          ? `A tile burned on the floor! ${engine.state.lives} ${engine.state.lives === 1 ? 'life' : 'lives'} left.`
          : 'A tile burned on the floor!',
        'bad',
      );
    }
    if (events & EVENT_LEVEL) {
      renderer.setMessage(`Level ${engine.state.level} — the rain falls faster now!`, 'good');
      audio.level();
    }
    if (events & EVENT_OVER) endGame();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === 'title' || screen === 'play') {
      while (accumulator >= STEP && (screen === 'title' || screen === 'play')) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    paint(screen, best);
  }

  // Buttons: the same actions as the keyboard, for mouse-only players.
  document.getElementById('btn-start').addEventListener('click', () => {
    audio.unlock();
    startGame();
  });
  document.getElementById('btn-again').addEventListener('click', () => {
    audio.unlock();
    startGame();
  });
  document.getElementById('btn-resume').addEventListener('click', () => {
    screen = 'play';
    announce('Playing.');
  });
  document.getElementById('btn-bank').addEventListener('click', () => {
    if (screen === 'play') bankWord();
  });
  document.getElementById('btn-clear').addEventListener('click', () => {
    if (screen === 'play') engine.clearSelection();
  });
  document.getElementById('btn-pause').addEventListener('click', () => {
    if (screen === 'play') {
      screen = 'paused';
      announce('Paused.');
    }
  });
  document.getElementById('btn-sound').addEventListener('click', (event) => {
    const muted = audio.toggleMute();
    event.currentTarget.textContent = muted ? '🔇 Sound off' : '🔊 Sound on';
  });

  // Leaving the tab pauses a running game rather than letting tiles burn unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === 'play') {
      screen = 'paused';
      announce('Paused.');
    }
  });

  announce('Letterfall. Press Space or click Start to play.');
  requestAnimationFrame(frame);
}

// A hook for automated tests (and nothing else): the live engine, behind one name.
window.__letterfall = { engine };

if (shot) runShot(shot);
else runGame();
