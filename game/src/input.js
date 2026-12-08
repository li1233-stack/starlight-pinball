// Keyboard and mouse input, reduced to the actions the game loop reads.
// Left flipper: ArrowLeft, KeyZ or ShiftLeft. Right flipper: ArrowRight, KeyM
// or ShiftRight. Space charges and releases the plunger (and starts a game).
// Enter also starts. P pauses, M toggles sound, R restarts from game over.
// The mouse flips by table half, and pressing on the plunger lane charges it.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;
export const ACTION_RESTART = 8;

export function createInput(canvas) {
  const keys = new Set();
  const actions = { bits: 0 };
  let leftHeld = false;
  let rightHeld = false;
  let plungerHeld = false;

  function press(action) { actions.bits |= action; }

  function keyName(event) { return event.code; }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const code = keyName(event);
    keys.add(code);
    if (code === 'ArrowLeft' || code === 'KeyZ' || code === 'ShiftLeft') leftHeld = true;
    if (code === 'ArrowRight' || code === 'KeyM' || code === 'ShiftRight') rightHeld = true;
    if (code === 'Space') { plungerHeld = true; event.preventDefault(); }
    if (code === 'Enter' || code === 'Space') press(ACTION_CONFIRM);
    if (code === 'KeyP') press(ACTION_PAUSE);
    if (code === 'KeyM' && event.shiftKey) press(ACTION_MUTE);
    if (code === 'KeyR') press(ACTION_RESTART);
    if (code === 'ArrowLeft' || code === 'ArrowRight' || code === 'Space') event.preventDefault();
  });

  window.addEventListener('keyup', (event) => {
    const code = keyName(event);
    keys.delete(code);
    if (code === 'ArrowLeft' || code === 'KeyZ' || code === 'ShiftLeft') leftHeld = false;
    if (code === 'ArrowRight' || code === 'KeyM' || code === 'ShiftRight') rightHeld = false;
    if (code === 'Space') plungerHeld = false;
  });

  // Mouse: press on the left half of the table for the left flipper, the
  // right half for the right flipper; on the plunger lane it charges.
  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  canvas.addEventListener('mousedown', (event) => {
    const point = canvasPoint(event);
    if (point.x >= 884 && point.x <= 920) { plungerHeld = true; return; }
    if (point.x < 640) leftHeld = true;
    else rightHeld = true;
  });
  window.addEventListener('mouseup', (event) => {
    const point = canvasPoint(event);
    if (point.x >= 884 && point.x <= 920) plungerHeld = false;
    leftHeld = false;
    rightHeld = false;
  });
  canvas.addEventListener('click', () => press(ACTION_CONFIRM));

  return {
    left() { return leftHeld; },
    right() { return rightHeld; },
    plunger() { return plungerHeld; },
    /** One-shot actions since the last read; reading clears them. */
    takeActions() {
      const bits = actions.bits;
      actions.bits = 0;
      return bits;
    },
  };
}
