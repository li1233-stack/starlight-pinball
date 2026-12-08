// Starlight Pinball — every tuning number and colour in one place.
// The canvas is a fixed 1280x800 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size. The table itself is a
// portrait playfield in the middle, with score panels on both sides.

export const VIEW = { width: 1280, height: 800 };

export const TABLE = {
  left: 360,
  right: 920,
  top: 24,
  bottom: 784,
  // The plunger lane is the strip on the table's right edge.
  laneLeft: 884,
  laneRight: 920,
  // Centre line of the playfield (without the lane).
  centreX: 622,
};

export const STEP = 1 / 60;
/** Physics substeps per fixed step, for stable fast-ball collisions. */
export const SUBSTEPS = 2;

export const BALL = {
  radius: 11,
  gravity: 1500,
  maxSpeed: 1700,
  wallRestitution: 0.42,
  /** Speed a just-plunged ball leaves the lane with. */
  plungeMin: 620,
  plungeMax: 1650,
};

export const FLIPPER = {
  length: 78,
  radius: 11,
  /** Rest angle of the left flipper, radians below the horizontal. */
  restAngle: 0.52,
  /** Raised angle, radians above the horizontal. */
  upAngle: -0.55,
  /** How fast a flipper sweeps up, radians per second. */
  swingSpeed: 21,
  /** How fast it falls back to rest. */
  returnSpeed: 9,
  power: 900,
};

export const BALLS_PER_GAME = 3;
/** Seconds of ball save after each fresh launch. */
export const BALL_SAVE_SECONDS = 12;
/** Seconds between ramp hits before the combo chain breaks. */
export const COMBO_WINDOW = 8;

export const POINTS = {
  bumper: 100,
  sling: 50,
  target: 250,
  rollover: 150,
  ramp: 500,
  jackpot: 5000,
  letterBonus: 1000,
  /** Points for a ramp hit while the multiplier is active. */
  rampComboStep: 500,
};

/** Letters to light for multiball: S T A R L. */
export const LETTERS = ['S', 'T', 'A', 'R', 'L'];

export const PALETTE = {
  backdrop: '#0a0d1f',
  panel: '#12162e',
  panelEdge: '#2a3160',
  table: '#171c3a',
  tableEdge: '#3d4580',
  lane: '#10142a',
  wood: '#232a55',
  text: '#eef1ff',
  muted: '#9aa3d1',
  gold: '#ffd76a',
  cyan: '#5ee6ff',
  magenta: '#ff5ed8',
  green: '#7dff8a',
  red: '#ff5a5a',
  flipper: '#ffd76a',
  ball: '#f4f6ff',
  bumperLit: '#ffe066',
  bumperDim: '#8a6d1f',
  ramp: '#7d5cff',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'starlight-pinball.best';
