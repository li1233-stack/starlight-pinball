// The scoring rules: what each hit is worth, the letter mission that opens
// multiball, the ramp combo multiplier, and the jackpot. This module reads
// collisions from the world and returns the events the game should announce.

import { COMBO_WINDOW, LETTERS, POINTS } from './config.js';

/** Create the mutable scoring state for a fresh game. */
export function createScoring() {
  return {
    score: 0,
    combo: 1,
    comboTimer: 0,
    rampHits: 0,
    multiball: false,
    jackpotLit: false,
    lettersLit: 0,
    events: [],
  };
}

/** Add points, multiplied by the current combo where `multiplied` is true. */
export function award(scoring, base, multiplied) {
  const gained = multiplied ? base * scoring.combo : base;
  scoring.score += gained;
  return gained;
}

/** A bumper hit: points and a flash. */
export function hitBumper(scoring, bumper) {
  if (bumper.flash > 0.12) return 0;
  bumper.flash = 0.25;
  return award(scoring, POINTS.bumper, true);
}

/** A slingshot hit: a small kick and small points. */
export function hitSling(scoring, sling) {
  if (sling.flash > 0.12) return 0;
  sling.flash = 0.25;
  return award(scoring, POINTS.sling, false);
}

/** A rollover lane: lights once per ball, worth a flat bonus. */
export function hitRollover(scoring, rollover) {
  if (rollover.lit) return 0;
  rollover.lit = true;
  rollover.flash = 0.4;
  return award(scoring, POINTS.rollover, false);
}

/**
 * A stand-up target: lights its letter. Lighting the last unlit letter
 * opens multiball and pays a bonus; a lit target still pays a little.
 */
export function hitTarget(scoring, target, targets) {
  if (target.flash > 0.12) return 0;
  target.flash = 0.25;
  if (!target.lit) {
    target.lit = true;
    scoring.lettersLit += 1;
    if (scoring.lettersLit >= LETTERS.length) {
      scoring.events.push({ type: 'multiball' });
      scoring.multiball = true;
      scoring.jackpotLit = true;
      scoring.score += POINTS.letterBonus;
      for (const other of targets) other.lit = false;
      scoring.lettersLit = 0;
      return POINTS.letterBonus;
    }
    return award(scoring, POINTS.target, false);
  }
  return award(scoring, POINTS.target, false) / 5;
}

/**
 * A completed ramp run. Each ramp hit inside the combo window raises the
 * multiplier (up to x4); during multiball the ramp pays the jackpot instead.
 */
export function hitRamp(scoring) {
  scoring.rampHits += 1;
  if (scoring.multiball && scoring.jackpotLit) {
    scoring.jackpotLit = false;
    scoring.events.push({ type: 'jackpot' });
    const gained = POINTS.jackpot * scoring.combo;
    scoring.score += gained;
    return gained;
  }
  if (scoring.comboTimer > 0) scoring.combo = Math.min(4, scoring.combo + 1);
  else scoring.combo = 1;
  scoring.comboTimer = COMBO_WINDOW;
  const gained = POINTS.ramp + POINTS.rampComboStep * (scoring.combo - 1);
  scoring.score += gained;
  return gained;
}

/** Count the combo timer down; it resets the multiplier when it lapses. */
export function tickCombo(scoring, dt) {
  if (scoring.comboTimer > 0) {
    scoring.comboTimer -= dt;
    if (scoring.comboTimer <= 0) scoring.combo = 1;
  }
}

/** Clear per-ball lighting (rollovers) when a new ball starts. */
export function resetBallLighting(rollovers) {
  for (const rollover of rollovers) rollover.lit = false;
}

/** Take and clear the queued rule events (multiball, jackpot). */
export function takeEvents(scoring) {
  const events = scoring.events;
  scoring.events = [];
  return events;
}
