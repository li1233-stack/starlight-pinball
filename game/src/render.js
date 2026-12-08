// The renderer: draws the whole table on one canvas — starfield backdrop,
// side panels with score and missions, the table, the ramp, the flippers and
// the balls — plus the title, pause and game-over screens.

import { BALLS_PER_GAME, FONT, LETTERS, PALETTE, TABLE, VIEW } from './config.js';
import { flipperSegment } from './flippers.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const { left, right, top, bottom, laneLeft } = TABLE;

/** Draw a filled circle. */
function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** Draw a line segment with round caps. */
function segment(ctx, ax, ay, bx, by, width, colour) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  ctx.stroke();
}

/** The starfield: fixed pseudo-random stars, drawn behind everything. */
function drawStars(ctx, width, height) {
  ctx.fillStyle = PALETTE.backdrop;
  ctx.fillRect(0, 0, width, height);
  for (let i = 0; i < 140; i += 1) {
    const x = ((i * 7919) % 1280);
    const y = ((i * 104729) % 800);
    const size = (i % 3) * 0.7 + 0.6;
    ctx.fillStyle = i % 5 === 0 ? PALETTE.gold : i % 3 === 0 ? PALETTE.cyan : '#ffffff';
    ctx.globalAlpha = 0.25 + ((i * 37) % 10) / 18;
    ctx.fillRect(x, y, size, size);
  }
  ctx.globalAlpha = 1;
}

/** The table cabinet: a rounded slab with a glowing rim. */
function drawCabinet(ctx) {
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, left - 14, top - 14, right - left + 28, bottom - top + 28, 26);
  ctx.fill();
  ctx.strokeStyle = PALETTE.tableEdge;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = PALETTE.table;
  roundRect(ctx, left, top, right - left, bottom - top, 18);
  ctx.fill();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** The ramp: a translucent band along its curve, with a glowing edge. */
function drawRamp(ctx, ramp) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(ramp.points[0].x, ramp.points[0].y);
  for (const point of ramp.points) ctx.lineTo(point.x, point.y);
  ctx.strokeStyle = 'rgba(125, 92, 255, 0.55)';
  ctx.lineWidth = 22;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.strokeStyle = PALETTE.ramp;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = PALETTE.ramp;
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('RAMP', 622, 66);
}

/** Pop bumpers with a flash when hit. */
function drawBumpers(ctx, bumpers) {
  for (const bumper of bumpers) {
    const lit = bumper.flash > 0;
    ctx.fillStyle = lit ? PALETTE.bumperLit : '#5a4a17';
    circle(ctx, bumper.x, bumper.y, bumper.r + 4);
    ctx.fillStyle = lit ? '#fff3b0' : PALETTE.bumperDim;
    circle(ctx, bumper.x, bumper.y, bumper.r - 3);
    ctx.fillStyle = lit ? '#7a5c00' : '#d9c27a';
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('100', bumper.x, bumper.y);
    ctx.textBaseline = 'alphabetic';
  }
}

/** Slingshots as glowing triangles. */
function drawSlingshots(ctx, slingshots) {
  for (const sling of slingshots) {
    const lit = sling.flash > 0;
    const midX = (sling.ax + sling.bx) / 2;
    const midY = (sling.ay + sling.by) / 2;
    ctx.fillStyle = lit ? PALETTE.magenta : '#4a2b52';
    ctx.beginPath();
    ctx.moveTo(sling.ax, sling.ay);
    ctx.lineTo(sling.bx, sling.by);
    ctx.lineTo(sling.side === 'left' ? midX - 26 : midX + 26, midY + 30);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = lit ? '#ffd7f5' : PALETTE.magenta;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

/** The STARL stand-up targets, lit letters in gold. */
function drawTargets(ctx, targets) {
  for (const target of targets) {
    ctx.fillStyle = target.lit ? PALETTE.gold : '#3a3f6b';
    ctx.strokeStyle = target.lit ? '#fff3b0' : PALETTE.muted;
    ctx.lineWidth = 2;
    roundRect(ctx, target.x - 16, target.y - 20, 32, 40, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = target.lit ? '#3a2c00' : PALETTE.text;
    ctx.font = `bold 20px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(target.letter, target.x, target.y + 7);
  }
}

/** Rollover buttons under the top arc. */
function drawRollovers(ctx, rollovers) {
  for (const rollover of rollovers) {
    ctx.fillStyle = rollover.lit ? PALETTE.green : '#2c3157';
    circle(ctx, rollover.x, rollover.y, rollover.r);
    ctx.strokeStyle = rollover.lit ? '#d6ffd9' : PALETTE.muted;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(rollover.x, rollover.y, rollover.r, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** Walls, funnels and the lane divider. */
function drawWalls(ctx, walls) {
  for (const w of walls) segment(ctx, w.ax, w.ay, w.bx, w.by, 5, PALETTE.tableEdge);
  // The drain gap between the flippers, marked in red.
  ctx.fillStyle = PALETTE.red;
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('DRAIN', 622, 772);
}

/** A flipper: a fat capsule from pivot to tip. */
function drawFlipper(ctx, flipper) {
  const seg = flipperSegment(flipper);
  ctx.strokeStyle = PALETTE.flipper;
  ctx.lineWidth = 20;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(seg.ax, seg.ay);
  ctx.lineTo(seg.bx, seg.by);
  ctx.stroke();
  ctx.fillStyle = '#fff3b0';
  circle(ctx, seg.ax, seg.ay, 6);
}

/** The plunger: a spring and handle in the lane, with a power meter. */
function drawPlunger(ctx, world) {
  const x = (laneLeft + right) / 2;
  ctx.fillStyle = '#39406e';
  roundRect(ctx, x - 9, bottom - 34, 18, 30, 6);
  ctx.fill();
  if (world.phase === 'plunger') {
    const height = 90 * world.plungerPower;
    ctx.fillStyle = PALETTE.green;
    ctx.fillRect(x - 14, bottom - 44 - height, 28, height);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('HOLD SPACE', x, bottom - 140);
  }
}

/** A ball: a bright sphere with a highlight. */
function drawBall(ctx, ball) {
  const gradient = ctx.createRadialGradient(ball.x - 4, ball.y - 4, 1, ball.x, ball.y, ball.r + 2);
  gradient.addColorStop(0, '#ffffff');
  gradient.addColorStop(0.6, PALETTE.ball);
  gradient.addColorStop(1, '#8b93c9');
  ctx.fillStyle = gradient;
  circle(ctx, ball.x, ball.y, ball.r);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
  ctx.stroke();
}

/** Left panel: score, best, balls left, combo. Right panel: missions. */
function drawPanels(ctx, world, best) {
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillText('STARLIGHT', 28, 60);
  ctx.font = `bold 16px ${FONT}`;
  ctx.fillStyle = PALETTE.magenta;
  ctx.fillText('PINBALL', 28, 84);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `14px ${FONT}`;
  ctx.fillText('SCORE', 28, 140);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 34px ${FONT}`;
  ctx.fillText(String(world.scoring.score).padStart(6, '0'), 28, 178);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `14px ${FONT}`;
  ctx.fillText('BEST', 28, 216);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillText(String(Math.max(best, world.scoring.score)).padStart(6, '0'), 28, 242);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `14px ${FONT}`;
  ctx.fillText('BALLS', 28, 292);
  for (let i = 0; i < BALLS_PER_GAME; i += 1) {
    ctx.fillStyle = i < world.ballsLeft ? PALETTE.ball : '#2c3157';
    circle(ctx, 40 + i * 30, 314, 10);
  }
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('COMBO', 28, 368);
  ctx.fillStyle = world.scoring.combo > 1 ? PALETTE.green : PALETTE.text;
  ctx.font = `bold 28px ${FONT}`;
  ctx.fillText(`x${world.scoring.combo}`, 28, 400);
  if (world.ballSaveTimer > 0) {
    ctx.fillStyle = PALETTE.cyan;
    ctx.font = `bold 16px ${FONT}`;
    ctx.fillText(`BALL SAVE ${Math.ceil(world.ballSaveTimer)}s`, 28, 448);
  }
  if (world.scoring.multiball) {
    ctx.fillStyle = PALETTE.magenta;
    ctx.font = `bold 16px ${FONT}`;
    ctx.fillText('MULTIBALL!', 28, 478);
    if (world.scoring.jackpotLit) {
      ctx.fillStyle = PALETTE.gold;
      ctx.fillText('JACKPOT LIT — RAMP!', 28, 504);
    }
  }

  // Right panel: the two missions and the controls.
  const rx = 956;
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 18px ${FONT}`;
  ctx.fillText('MISSIONS', rx, 60);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `14px ${FONT}`;
  ctx.fillText('Light S T A R L to open', rx, 88);
  ctx.fillText('MULTIBALL (jackpot 5000)', rx, 108);
  for (let i = 0; i < LETTERS.length; i += 1) {
    const target = world.targets[i];
    ctx.fillStyle = target.lit ? PALETTE.gold : '#2c3157';
    circle(ctx, rx + 18 + i * 34, 140, 14);
    ctx.fillStyle = target.lit ? '#3a2c00' : PALETTE.text;
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(LETTERS[i], rx + 18 + i * 34, 145);
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `14px ${FONT}`;
  ctx.fillText('Ramp chain: hit the ramp', rx, 190);
  ctx.fillText(`again within 8s — combo x${world.scoring.combo}`, rx, 210);
  ctx.fillText(`Ramp hits: ${world.scoring.rampHits}`, rx, 232);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 18px ${FONT}`;
  ctx.fillText('CONTROLS', rx, 300);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `14px ${FONT}`;
  const controls = [
    'Z / ←  left flipper',
    'M / →  right flipper',
    'SPACE  hold to plunge',
    'Mouse  click table halves',
    'P  pause    R  restart',
  ];
  controls.forEach((line, i) => ctx.fillText(line, rx, 328 + i * 24));
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `13px ${FONT}`;
  ctx.fillText('Bumpers 100 · Targets 250', rx, 480);
  ctx.fillText('Rollover 150 · Ramp 500+', rx, 502);
  ctx.fillText('Sling 50 · Jackpot 5000', rx, 524);
}

/** A centred banner message (BALL SAVE, MULTIBALL, JACKPOT...). */
function drawMessage(ctx, world) {
  if (world.messageTimer <= 0 || !world.message) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, world.messageTimer);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `bold 34px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(world.message, 622, 560);
  ctx.restore();
  ctx.textAlign = 'left';
}

/** The title screen, drawn over a live table. */
function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(6, 8, 24, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `bold 64px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('STARLIGHT', 640, 300);
  ctx.fillStyle = PALETTE.magenta;
  ctx.font = `bold 44px ${FONT}`;
  ctx.fillText('PINBALL', 640, 356);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `20px ${FONT}`;
  ctx.fillText('Light S T A R L for multiball · Chain the ramp for combo x4', 640, 420);
  ctx.fillStyle = PALETTE.cyan;
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillText('Press SPACE or click to play', 640, 480);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `16px ${FONT}`;
  ctx.fillText('Z / ← and M / → flip · hold SPACE to plunge', 640, 516);
  ctx.textAlign = 'left';
}

/** The game-over screen. */
function drawOver(ctx, world, best) {
  ctx.fillStyle = 'rgba(6, 8, 24, 0.78)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 54px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('GAME OVER', 640, 300);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `bold 40px ${FONT}`;
  ctx.fillText(`SCORE ${world.scoring.score}`, 640, 368);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `20px ${FONT}`;
  ctx.fillText(`Best ${Math.max(best, world.scoring.score)} · Ramp hits ${world.scoring.rampHits}`, 640, 410);
  ctx.fillStyle = PALETTE.cyan;
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillText('Press R or SPACE to play again', 640, 470);
  ctx.textAlign = 'left';
}

/** The pause screen. */
function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(6, 8, 24, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 48px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', 640, 400);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `20px ${FONT}`;
  ctx.fillText('Press P to resume', 640, 444);
  ctx.textAlign = 'left';
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
  return {
    draw(world, screen, best) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(scale, 0, 0, scale, (canvas.width - VIEW.width * scale) / 2, (canvas.height - VIEW.height * scale) / 2);
      drawStars(ctx, VIEW.width, VIEW.height);
      drawPanels(ctx, world, best);
      drawCabinet(ctx);
      drawRamp(ctx, world.ramp);
      drawWalls(ctx, world.walls);
      drawRollovers(ctx, world.rollovers);
      drawBumpers(ctx, world.bumpers);
      drawSlingshots(ctx, world.slingshots);
      drawTargets(ctx, world.targets);
      drawPlunger(ctx, world);
      drawFlipper(ctx, world.flippers.left);
      drawFlipper(ctx, world.flippers.right);
      for (const ball of world.balls) {
        if (ball.active) drawBall(ctx, ball);
      }
      drawMessage(ctx, world);
      if (screen === SCREEN_TITLE) drawTitle(ctx, world);
      else if (screen === SCREEN_OVER) drawOver(ctx, world, best);
      else if (screen === SCREEN_PAUSED) drawPaused(ctx);
    },
  };
}
