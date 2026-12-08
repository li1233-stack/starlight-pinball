// The screenshot scenes behind ?shot=cover|play|multiball|end. Each one
// drives the real world forward from a fresh game with a simple autopilot —
// flip when the ball drops toward a flipper — so every frame is what a real
// game looks like, and the same seed always gives the same frame.

import { STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { resetWorld, serveBall, stepWorld } from './world.js';
import { hitTarget } from './targets.js';
import { SCREEN_OVER, SCREEN_PLAY } from './render.js';

const COVER_SECONDS = 7;
const PLAY_SECONDS = 24;
const END_LIMIT_SECONDS = 600;

/**
 * The autopilot: hold a flipper when the ball is falling toward it on that
 * side. `skill` 1 flips in good time and keeps the ball alive; 0 flips
 * late, so the ball drains quickly — that is the end scene.
 */
function autopilot(world, skill) {
  const held = { left: false, right: false, plunger: false };
  const lead = skill === 1 ? 90 : 30;
  for (const ball of world.balls) {
    if (!ball.active || ball.onRamp) continue;
    if (ball.vy < 40 || ball.y < 560) continue;
    if (ball.x < 622 && ball.y > 640 - lead) held.left = true;
    if (ball.x > 622 && ball.y > 640 - lead) held.right = true;
  }
  return held;
}

/** Step the world with the autopilot until `seconds` pass or it ends. */
function playForward(world, seconds, skill) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const held = autopilot(world, skill);
    if (world.phase === 'plunger') {
      // Charge the plunger most of the way, then let go.
      if (world.plungerPower < 0.85) {
        held.plunger = true;
      } else {
        held.plunger = false;
      }
    }
    const events = stepWorld(world, STEP, held);
    if (events & EVENT_OVER) return true;
  }
  return world.phase === 'over';
}

/** Start a fresh game: reset the table and serve the first ball. */
function startGame(world) {
  resetWorld(world);
  serveBall(world);
}

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best score to show. Names: cover (a fresh launch), play (mid-game),
 * multiball (letters lit, three balls live), end (game over).
 */
export function stageShot(name, world) {
  if (name === 'multiball') {
    startGame(world);
    playForward(world, 3, 1);
    // Light every letter through the real scoring rule, then let the
    // multiball it opens run for a couple of seconds.
    for (const target of world.targets) {
      if (!target.lit) hitTarget(world.scoring, target, world.targets);
    }
    playForward(world, 2.5, 1);
    return { screen: SCREEN_PLAY, best: world.scoring.score };
  }
  if (name === 'end') {
    startGame(world);
    playForward(world, END_LIMIT_SECONDS, 0);
    return { screen: world.phase === 'over' ? SCREEN_OVER : SCREEN_PLAY, best: world.scoring.score };
  }
  if (name === 'play') {
    startGame(world);
    playForward(world, PLAY_SECONDS, 1);
    return { screen: SCREEN_PLAY, best: world.scoring.score };
  }
  startGame(world);
  playForward(world, COVER_SECONDS, 1);
  return { screen: SCREEN_PLAY, best: world.scoring.score };
}
