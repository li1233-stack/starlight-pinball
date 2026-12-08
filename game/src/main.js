// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between four screens:
// title, play, paused and game over.
//
// ?seed=N fixes the random pattern. ?shot=cover|play|multiball|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_DRAIN, EVENT_JACKPOT, EVENT_MULTIBALL, EVENT_OVER, resetWorld, serveBall, stepWorld } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { setMuted, sounds, unlockAudio } from './audio.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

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
    // Storage can be off (private windows): the best then lasts one visit.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  window.__game = { world, screen: scene.screen };
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let muted = false;
  let prevLeft = false;
  let prevRight = false;

  window.__game = { world, get screen() { return screen; } };

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    resetWorld(world);
    serveBall(world);
    accumulator = 0;
    screen = SCREEN_PLAY;
    unlockAudio();
    announce('Playing. Three balls. Light S T A R L for multiball.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    sounds.gameOver();
    if (world.scoring.score > best) {
      best = world.scoring.score;
      saveBest(best);
    }
    announce(`Game over. Score ${world.scoring.score}. Best ${best}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) { muted = !muted; setMuted(muted); }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_RESTART && screen !== SCREEN_TITLE) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function step() {
    if (screen !== SCREEN_PLAY) return;
    const held = {
      left: input.left(),
      right: input.right(),
      plunger: input.plunger(),
    };
    const before = world.scoring.score;
    const phaseBefore = world.phase;
    const events = stepWorld(world, STEP, held);
    if ((held.left && !prevLeft) || (held.right && !prevRight)) sounds.flipper();
    prevLeft = held.left;
    prevRight = held.right;
    if (phaseBefore === 'plunger' && world.phase === 'play') sounds.launch();
    if (world.scoring.score > before) {
      if (events & EVENT_JACKPOT) sounds.jackpot();
      else if (events & EVENT_MULTIBALL) sounds.multiball();
      else if (world.message.startsWith('RAMP')) sounds.ramp();
      else sounds.bumper();
    }
    if (events & EVENT_OVER) endGame();
    else if (events & EVENT_DRAIN) {
      if (world.message === 'BALL SAVE!') sounds.save();
      else sounds.drain();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world, screen, best);
  }

  // Leaving the tab pauses a running game rather than draining unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  // The title screen shows a live table behind it.
  resetWorld(world);
  announce('Starlight Pinball. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
