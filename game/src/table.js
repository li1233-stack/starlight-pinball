// The table geometry: walls, the top arc, slingshots, lane guides, pop
// bumpers, stand-up targets, rollovers and the ramp. Geometry lives here;
// the rules that score off it live in targets.js.

import { TABLE } from './config.js';

const { left, right, top, bottom, laneLeft } = TABLE;
const CX = TABLE.centreX;

/** A wall segment: {ax, ay, bx, by}. The ball bounces off every wall. */
function wall(ax, ay, bx, by) { return { ax, ay, bx, by }; }

/** The top arc, sampled as short straight segments: from the left wall up
 * over the top and down to the right wall, so a ball launched up the
 * plunger lane rides the arc's underside left and drops into play. */
function topArc() {
  const segments = [];
  const arcCx = 640;
  const arcCy = 210;
  const rx = 280;
  const ry = 186;
  const steps = 26;
  let prevX = left;
  let prevY = 210;
  for (let i = 1; i <= steps; i += 1) {
    const a = Math.PI + (i / steps) * Math.PI;
    const x = arcCx + Math.cos(a) * rx;
    const y = arcCy + Math.sin(a) * ry;
    segments.push(wall(prevX, prevY, x, y));
    prevX = x;
    prevY = y;
  }
  return segments;
}

/** All static walls, in order: left, top arc, right (with the lane gap), guides. */
export function buildWalls() {
  const walls = [
    // Left outer wall, from the arc down to the funnel.
    wall(left, 210, left, 640),
    // Right outer wall, from the top corner down to the lane floor.
    wall(right, 24, right, bottom),
    // Lane divider: from the arc's right end down to the lane floor. Its
    // top is well below the launched ball's path under the arc, so nothing
    // traps the ball as it rides the arc into play; the small mouth at
    // y=210 is the only way back into the lane, and a ball that takes it
    // simply drops to the plunger.
    wall(laneLeft, 210, laneLeft, bottom),
    // Floor under the plunger lane: the waiting ball rests on this.
    wall(laneLeft, bottom, right, bottom),
    // Left funnel: the side wall angles in and meets the left flipper's
    // pivot, so a ball rolling down it lands on the flipper.
    wall(left, 640, 530, 690),
    // Right funnel: from the lane divider in to the right flipper's pivot.
    wall(laneLeft, 660, 714, 690),
  ];
  return walls.concat(topArc());
}

/** Pop bumpers: three circles in the upper table. */
export function buildBumpers() {
  return [
    { x: 492, y: 250, r: 27, flash: 0 },
    { x: CX, y: 196, r: 27, flash: 0 },
    { x: 752, y: 250, r: 27, flash: 0 },
  ];
}

/** Slingshots: angled kickers just above each flipper. */
export function buildSlingshots() {
  return [
    { ax: 452, ay: 596, bx: 500, by: 652, flash: 0, side: 'left' },
    { ax: 792, ay: 596, bx: 744, by: 652, flash: 0, side: 'right' },
  ];
}

/** Stand-up targets spelling S T A R L across the middle of the table. */
export function buildTargets() {
  const targets = [];
  const letters = ['S', 'T', 'A', 'R', 'L'];
  const y = 372;
  for (let i = 0; i < 5; i += 1) {
    const x = 452 + i * 42;
    targets.push({
      letter: letters[i],
      x, y,
      ax: x - 15, ay: y - 16,
      bx: x + 15, by: y - 16,
      lit: false, flash: 0,
    });
  }
  return targets;
}

/** Rollover buttons: two lit lanes just under the top arc. */
export function buildRollovers() {
  return [
    { x: 520, y: 128, r: 13, lit: false, flash: 0 },
    { x: 724, y: 128, r: 13, lit: false, flash: 0 },
  ];
}

/**
 * The ramp: a raised lane that sweeps from the left mid-table up over the
 * bumpers and down the right side. It is a cubic Bezier, sampled to points;
 * a ball that enters fast enough rides the curve and exits at the right.
 */
export function buildRamp() {
  const p0 = { x: 402, y: 452 };
  const p1 = { x: 402, y: 40 };
  const p2 = { x: 838, y: 40 };
  const p3 = { x: 848, y: 452 };
  const samples = 48;
  const points = [];
  for (let i = 0; i <= samples; i += 1) {
    const t = i / samples;
    const u = 1 - t;
    points.push({
      x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
      y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
    });
  }
  // Cumulative length, so the ball rides at a steady speed.
  const lengths = [0];
  for (let i = 1; i < points.length; i += 1) {
    lengths.push(lengths[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y));
  }
  return {
    points,
    lengths,
    totalLength: lengths[lengths.length - 1],
    entrance: { x: 402, y: 452, r: 26 },
    exit: { x: 848, y: 452 },
  };
}

/** Where a fresh ball waits in the plunger lane. */
export function plungerRest() {
  return { x: (laneLeft + right) / 2, y: bottom - 16 };
}

/** Where a ball re-enters after a ball save. */
export function saveReentry() {
  return { x: CX, y: 120 };
}
