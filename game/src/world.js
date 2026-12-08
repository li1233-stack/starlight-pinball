// The world: one game of Starlight Pinball. It owns the balls, the table,
// the flippers and the score, and steps them in fixed 1/60 s slices. The
// renderer and the input only read and poke this state, so the same world
// can be driven by a real player or by the screenshot autopilot.

import { BALL, BALLS_PER_GAME, BALL_SAVE_SECONDS, STEP, SUBSTEPS, TABLE } from './config.js';
import { createBall, collideCircle, collideSegment, integrate } from './physics.js';
import { buildBumpers, buildRamp, buildRollovers, buildSlingshots, buildTargets, buildWalls, plungerRest, saveReentry } from './table.js';
import { collideFlipper, createFlippers, updateFlippers } from './flippers.js';
import { award, createScoring, hitBumper, hitRamp, hitRollover, hitSling, hitTarget, resetBallLighting, takeEvents, tickCombo } from './targets.js';

export const EVENT_NONE = 0;
export const EVENT_SCORE = 1;
export const EVENT_DRAIN = 2;
export const EVENT_OVER = 4;
export const EVENT_MULTIBALL = 8;
export const EVENT_JACKPOT = 16;

const RAMP_MIN_SPEED = 520;

/** A fresh world for one game, driven by `random`. */
export function createWorld(random) {
  const world = {
    random,
    walls: buildWalls(),
    bumpers: buildBumpers(),
    slingshots: buildSlingshots(),
    targets: buildTargets(),
    rollovers: buildRollovers(),
    ramp: buildRamp(),
    flippers: createFlippers(),
    scoring: createScoring(),
    balls: [],
    ballsLeft: BALLS_PER_GAME,
    phase: 'ready',
    ballSaveTimer: 0,
    plungerPower: 0,
    plungerCharging: false,
    message: '',
    messageTimer: 0,
    time: 0,
  };
  resetWorld(world);
  return world;
}

/** Back to the title state: no ball in play, score kept for the game over screen. */
export function resetWorld(world) {
  world.balls = [];
  world.scoring = createScoring();
  for (const bumper of world.bumpers) bumper.flash = 0;
  for (const sling of world.slingshots) sling.flash = 0;
  for (const target of world.targets) { target.lit = false; target.flash = 0; }
  for (const rollover of world.rollovers) { rollover.lit = false; rollover.flash = 0; }
  world.ballsLeft = BALLS_PER_GAME;
  world.phase = 'ready';
  world.ballSaveTimer = 0;
  world.plungerPower = 0;
  world.plungerCharging = false;
  world.message = '';
  world.messageTimer = 0;
  world.time = 0;
}

/** Put a ball in the plunger lane and wait for the launch. */
export function serveBall(world) {
  const rest = plungerRest();
  const ball = createBall(rest.x, rest.y);
  world.balls = [ball];
  world.phase = 'plunger';
  world.plungerPower = 0;
  world.plungerCharging = false;
  world.ballSaveTimer = BALL_SAVE_SECONDS;
  resetBallLighting(world.rollovers);
}

/** Launch the waiting ball up the lane, harder the longer it was charged. */
export function launchBall(world) {
  const ball = world.balls[0];
  if (!ball || world.phase !== 'plunger') return;
  const power = BALL.plungeMin + (BALL.plungeMax - BALL.plungeMin) * world.plungerPower;
  ball.vy = -power;
  ball.vx = 0;
  world.phase = 'play';
  world.plungerPower = 0;
  world.plungerCharging = false;
}

/** Start multiball: two extra balls drop in from the top of the table. */
export function startMultiball(world) {
  const entry = saveReentry();
  for (let i = 0; i < 2; i += 1) {
    const ball = createBall(entry.x - 40 + i * 80, entry.y - i * 24);
    ball.vx = (i === 0 ? -60 : 60);
    ball.vy = 120;
    world.balls.push(ball);
  }
  world.ballSaveTimer = Math.max(world.ballSaveTimer, 6);
}

/** The ball drained. Ball save returns it; otherwise a ball is lost. */
function drainBall(world, ball) {
  ball.active = false;
  if (world.ballSaveTimer > 0) {
    world.message = 'BALL SAVE!';
    world.messageTimer = 1.6;
    const entry = saveReentry();
    const saved = createBall(entry.x, entry.y);
    saved.vy = 60;
    world.balls.push(saved);
    world.ballSaveTimer = 0;
    return EVENT_DRAIN;
  }
  world.ballsLeft -= 1;
  if (world.ballsLeft <= 0 && world.balls.every((b) => !b.active)) {
    world.phase = 'over';
    return EVENT_DRAIN | EVENT_OVER;
  }
  if (world.balls.every((b) => !b.active)) {
    serveBall(world);
  }
  return EVENT_DRAIN;
}

/** Move a ball along the ramp curve; returns true while it rides. */
function rideRamp(world, ball, dt) {
  const ramp = world.ramp;
  const step = (ball.rampSpeed * dt) / ramp.totalLength;
  ball.rampT += step;
  if (ball.rampT >= 1) {
    const last = ramp.points[ramp.points.length - 1];
    const prev = ramp.points[ramp.points.length - 2];
    const dx = last.x - prev.x;
    const dy = last.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    ball.x = last.x;
    ball.y = last.y;
    ball.vx = (dx / len) * ball.rampSpeed * 0.7;
    ball.vy = Math.abs((dy / len) * ball.rampSpeed * 0.7) + 120;
    ball.onRamp = false;
    return false;
  }
  const pos = rampPointAt(ramp, ball.rampT);
  ball.x = pos.x;
  ball.y = pos.y;
  ball.vx = 0;
  ball.vy = 0;
  return true;
}

/** The ramp curve point at progress `t` (0..1), by arc length. */
function rampPointAt(ramp, t) {
  const target = t * ramp.totalLength;
  const lengths = ramp.lengths;
  let i = 1;
  while (i < lengths.length - 1 && lengths[i] < target) i += 1;
  const span = lengths[i] - lengths[i - 1] || 1;
  const f = (target - lengths[i - 1]) / span;
  const a = ramp.points[i - 1];
  const b = ramp.points[i];
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
}

/** One fixed step. `held` is {left, right, plunger} from the input. */
export function stepWorld(world, dt, held) {
  let events = EVENT_NONE;
  world.time += dt;
  if (world.ballSaveTimer > 0) world.ballSaveTimer -= dt;
  if (world.messageTimer > 0) world.messageTimer -= dt;
  tickCombo(world.scoring, dt);
  for (const bumper of world.bumpers) if (bumper.flash > 0) bumper.flash -= dt;
  for (const sling of world.slingshots) if (sling.flash > 0) sling.flash -= dt;
  for (const target of world.targets) if (target.flash > 0) target.flash -= dt;
  for (const rollover of world.rollovers) if (rollover.flash > 0) rollover.flash -= dt;

  // Plunger: hold to charge, release to launch.
  if (world.phase === 'plunger') {
    if (held.plunger) {
      world.plungerCharging = true;
      world.plungerPower = Math.min(1, world.plungerPower + dt * 1.4);
    } else if (world.plungerCharging) {
      launchBall(world);
    }
  }

  world.flippers.left.held = held.left;
  world.flippers.right.held = held.right;
  updateFlippers(world.flippers, dt);

  const sub = dt / SUBSTEPS;
  for (let s = 0; s < SUBSTEPS; s += 1) {
    for (const ball of world.balls) {
      if (!ball.active) continue;
      if (ball.onRamp) {
        rideRamp(world, ball, sub);
        continue;
      }
      integrate(ball, sub);
      // Ramp entrance: a fast ball crossing the mouth rides the ramp.
      const mouth = world.ramp.entrance;
      const mouthDx = ball.x - mouth.x;
      const mouthDy = ball.y - mouth.y;
      const speed = Math.hypot(ball.vx, ball.vy);
      if (mouthDx * mouthDx + mouthDy * mouthDy < mouth.r * mouth.r && speed > RAMP_MIN_SPEED && ball.vy < 200) {
        ball.onRamp = true;
        ball.rampT = 0;
        ball.rampSpeed = Math.min(900, speed);
        const gained = hitRamp(world.scoring);
        world.message = world.scoring.multiball && world.scoring.jackpotLit === false && gained >= 5000
          ? `JACKPOT ${gained}!`
          : `RAMP +${gained}`;
        world.messageTimer = 1.2;
        events |= EVENT_SCORE;
        continue;
      }
      // Walls.
      for (const w of world.walls) {
        collideSegment(ball, w.ax, w.ay, w.bx, w.by, BALL.wallRestitution);
      }
      // Bumpers.
      for (const bumper of world.bumpers) {
        if (collideCircle(ball, bumper.x, bumper.y, bumper.r, 0.6, 260)) {
          hitBumper(world.scoring, bumper);
          events |= EVENT_SCORE;
        }
      }
      // Slingshots.
      for (const sling of world.slingshots) {
        if (collideSegment(ball, sling.ax, sling.ay, sling.bx, sling.by, 0.5, 260)) {
          hitSling(world.scoring, sling);
          events |= EVENT_SCORE;
        }
      }
      // Stand-up targets.
      for (const target of world.targets) {
        if (collideSegment(ball, target.ax, target.ay, target.bx, target.by, 0.55, 120)) {
          hitTarget(world.scoring, target, world.targets);
          events |= EVENT_SCORE;
        }
      }
      // Rollovers.
      for (const rollover of world.rollovers) {
        const dx = ball.x - rollover.x;
        const dy = ball.y - rollover.y;
        if (dx * dx + dy * dy < (ball.r + rollover.r) * (ball.r + rollover.r)) {
          const gained = hitRollover(world.scoring, rollover);
          if (gained > 0) events |= EVENT_SCORE;
        }
      }
      // Flippers.
      collideFlipper(ball, world.flippers.left);
      collideFlipper(ball, world.flippers.right);
      // Keep the ball inside the table horizontally; the drain is the gap
      // between the flippers at the bottom.
      if (ball.x < TABLE.left + ball.r) { ball.x = TABLE.left + ball.r; if (ball.vx < 0) ball.vx = -ball.vx * 0.4; }
      if (ball.x > TABLE.right - ball.r) { ball.x = TABLE.right - ball.r; if (ball.vx > 0) ball.vx = -ball.vx * 0.4; }
      if (ball.y < TABLE.top + ball.r) { ball.y = TABLE.top + ball.r; if (ball.vy < 0) ball.vy = -ball.vy * 0.4; }
      // Drain: below the flippers with nothing under it.
      if (ball.y - ball.r > TABLE.bottom) {
        events |= drainBall(world, ball);
      }
    }
    world.balls = world.balls.filter((b) => b.active || world.phase === 'plunger');
  }

  for (const ruleEvent of takeEvents(world.scoring)) {
    if (ruleEvent.type === 'multiball') {
      startMultiball(world);
      world.message = 'MULTIBALL!';
      world.messageTimer = 2;
      events |= EVENT_MULTIBALL;
    } else if (ruleEvent.type === 'jackpot') {
      events |= EVENT_JACKPOT;
    }
  }
  if (world.phase === 'over') events |= EVENT_OVER;
  return events;
}

/** Readable one-line summary for the status line and tests. */
export function describeWorld(world) {
  const live = world.balls.filter((b) => b.active).length;
  return `score ${world.scoring.score} balls ${live} left ${world.ballsLeft} combo x${world.scoring.combo}`;
}

export { STEP };
