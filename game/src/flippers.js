// The two flippers: pivots, angles and the moving-segment collision that
// throws the ball. A flipper rests angled down toward the drain and sweeps
// up fast when its button is held, then falls back when released.

import { FLIPPER, TABLE } from './config.js';
import { collideSegment } from './physics.js';

const LEFT_PIVOT = { x: 530, y: 690 };
const RIGHT_PIVOT = { x: 714, y: 690 };

/** Create both flippers at rest. `side` is 'left' or 'right'. */
function createFlipper(side) {
  const mirror = side === 'right' ? -1 : 1;
  return {
    side,
    pivot: side === 'left' ? LEFT_PIVOT : RIGHT_PIVOT,
    // Angle of the flipper arm from its pivot, measured from the horizontal
    // pointing inward (right for the left flipper, left for the right one).
    angle: FLIPPER.restAngle,
    angularVelocity: 0,
    held: false,
    mirror,
  };
}

export function createFlippers() {
  return { left: createFlipper('left'), right: createFlipper('right') };
}

/** Current tip position of a flipper. */
export function flipperTip(flipper) {
  const dir = flipper.mirror;
  return {
    x: flipper.pivot.x + dir * Math.cos(flipper.angle) * FLIPPER.length,
    y: flipper.pivot.y + Math.sin(flipper.angle) * FLIPPER.length,
  };
}

/** The flipper arm as a segment, for collision and drawing. */
export function flipperSegment(flipper) {
  const tip = flipperTip(flipper);
  return { ax: flipper.pivot.x, ay: flipper.pivot.y, bx: tip.x, by: tip.y };
}

/** Swing one flipper toward its held angle; returns true while it moves. */
function updateFlipper(flipper, dt) {
  const target = flipper.held ? FLIPPER.upAngle : FLIPPER.restAngle;
  const speed = flipper.held ? FLIPPER.swingSpeed : FLIPPER.returnSpeed;
  const before = flipper.angle;
  if (flipper.angle > target) {
    flipper.angle = Math.max(target, flipper.angle - speed * dt);
  } else if (flipper.angle < target) {
    flipper.angle = Math.min(target, flipper.angle + speed * dt);
  }
  flipper.angularVelocity = (flipper.angle - before) / dt;
  return flipper.angle !== before;
}

export function updateFlippers(flippers, dt) {
  updateFlipper(flippers.left, dt);
  updateFlipper(flippers.right, dt);
}

/**
 * Collide the ball with a flipper. The surface velocity at the contact
 * point comes from the flipper's angular velocity, so a rising flipper
 * launches the ball instead of just bouncing it.
 */
export function collideFlipper(ball, flipper) {
  const tip = flipperTip(flipper);
  const dir = flipper.mirror;
  // Contact point along the arm, for the surface velocity.
  const dx = tip.x - flipper.pivot.x;
  const dy = tip.y - flipper.pivot.y;
  const lenSq = dx * dx + dy * dy;
  let t = 0;
  if (lenSq > 0) t = ((ball.x - flipper.pivot.x) * dx + (ball.y - flipper.pivot.y) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const px = flipper.pivot.x + dx * t;
  const py = flipper.pivot.y + dy * t;
  // Surface velocity: the arm is pivot + dir*(cos a, sin a)*s, so a point on
  // it moves with (-dir*sin a, dir*cos a)*s*da/dt; rx,ry already hold the
  // (cos a, sin a)*s part, with dir folded into rx.
  const rx = px - flipper.pivot.x;
  const ry = py - flipper.pivot.y;
  const w = flipper.angularVelocity;
  const surfaceVx = -dir * ry * w;
  const surfaceVy = rx * w;
  const hit = collideSegment(
    ball, flipper.pivot.x, flipper.pivot.y, tip.x, tip.y,
    0.25, 0, surfaceVx, surfaceVy,
  );
  if (hit && flipper.held && Math.abs(flipper.angularVelocity) > 4) {
    // A live flip adds a clean upward kick so dead flips still feel snappy.
    ball.vy -= FLIPPER.power * 0.12;
  }
  return hit;
}
