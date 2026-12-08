// The physics core: a circle ball, gravity, and collisions against line
// segments (walls, slingshots, flippers) and circles (bumpers). Everything is
// pure geometry on plain objects, so the world can step it deterministically.

import { BALL } from './config.js';

/** Create a fresh ball at (x, y). */
export function createBall(x, y) {
  return { x, y, vx: 0, vy: 0, r: BALL.radius, onRamp: false, rampT: 0, rampSpeed: 0, active: true };
}

/** Clamp a ball's speed to the table maximum. */
export function clampSpeed(ball) {
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > BALL.maxSpeed) {
    const scale = BALL.maxSpeed / speed;
    ball.vx *= scale;
    ball.vy *= scale;
  }
}

/**
 * Push a circle out of a line segment and reflect its velocity along the
 * segment normal. Returns true when a collision happened. `extra` is an
 * added speed along the normal (used by slingshots); `surfaceVx/Vy` is the
 * velocity of the surface itself (used by moving flippers).
 */
export function collideSegment(ball, ax, ay, bx, by, restitution, extra = 0, surfaceVx = 0, surfaceVy = 0) {
  const dx = bx - ax;
  const dy = by - ay;
  const lengthSq = dx * dx + dy * dy;
  let t = 0;
  if (lengthSq > 0) t = ((ball.x - ax) * dx + (ball.y - ay) * dy) / lengthSq;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + dx * t;
  const cy = ay + dy * t;
  const nx = ball.x - cx;
  const ny = ball.y - cy;
  const distSq = nx * nx + ny * ny;
  const radius = ball.r;
  if (distSq >= radius * radius) return false;
  let dist = Math.sqrt(distSq);
  let ux;
  let uy;
  if (dist < 0.0001) {
    // Centred exactly on the segment: push along the segment normal.
    const len = Math.sqrt(lengthSq) || 1;
    ux = -dy / len;
    uy = dx / len;
    dist = 0;
  } else {
    ux = nx / dist;
    uy = ny / dist;
  }
  const overlap = radius - dist;
  ball.x += ux * overlap;
  ball.y += uy * overlap;
  const rvx = ball.vx - surfaceVx;
  const rvy = ball.vy - surfaceVy;
  const along = rvx * ux + rvy * uy;
  if (along < 0) {
    const impulse = -(1 + restitution) * along + extra;
    ball.vx += impulse * ux;
    ball.vy += impulse * uy;
    // Add the surface motion back so a swinging flipper throws the ball.
    ball.vx += surfaceVx * 0.35;
    ball.vy += surfaceVy * 0.35;
  }
  return true;
}

/**
 * Circle-versus-circle: push the ball out of a bumper and bounce it off with
 * an added kick. Returns true on a hit.
 */
export function collideCircle(ball, cx, cy, radius, restitution, kick) {
  const dx = ball.x - cx;
  const dy = ball.y - cy;
  const minDist = ball.r + radius;
  const distSq = dx * dx + dy * dy;
  if (distSq >= minDist * minDist) return false;
  const dist = Math.sqrt(distSq) || 0.0001;
  const ux = dx / dist;
  const uy = dy / dist;
  ball.x = cx + ux * minDist;
  ball.y = cy + uy * minDist;
  const along = ball.vx * ux + ball.vy * uy;
  if (along < 0) {
    const impulse = -(1 + restitution) * along + kick;
    ball.vx += impulse * ux;
    ball.vy += impulse * uy;
  } else {
    ball.vx += ux * kick * 0.4;
    ball.vy += uy * kick * 0.4;
  }
  return true;
}

/** Advance a free ball one substep under gravity. */
export function integrate(ball, dt) {
  ball.vy += BALL.gravity * dt;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  clampSpeed(ball);
}
