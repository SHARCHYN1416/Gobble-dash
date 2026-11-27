// Keyboard and mouse input controller with logical coordinate mapping for 1280x720 canvas UI.
// Queues discrete button clicks and one-shot actions alongside continuous steering and duck states.

import { VIEW } from './config.js';

export const ACTION_JUMP = 1;
export const ACTION_DASH = 2;
export const ACTION_CONFIRM = 4;
export const ACTION_PAUSE = 8;
export const ACTION_MUTE = 16;

const LEFT_KEYS = new Set(['ArrowLeft', 'KeyA']);
const RIGHT_KEYS = new Set(['ArrowRight', 'KeyD']);
const JUMP_KEYS = new Set(['ArrowUp', 'KeyW', 'Space']);
const DUCK_KEYS = new Set(['ArrowDown', 'KeyS']);
const DASH_KEYS = new Set(['ShiftLeft', 'ShiftRight', 'KeyE', 'KeyJ']);
const CONFIRM_KEYS = new Set(['Space', 'Enter']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);
const MUTE_KEYS = new Set(['KeyM']);

export function createInput(canvas) {
  let leftHeld = false;
  let rightHeld = false;
  let jumpHeld = false;
  let duckHeld = false;
  let actions = 0;
  let pointer = { x: VIEW.width / 2, y: VIEW.height / 2, down: false };
  const clicks = [];
  const viewTransform = { scale: 1, offsetX: 0, offsetY: 0 };

  function updateTransform() {
    const ratio = window.devicePixelRatio || 1;
    const cw = canvas.width || window.innerWidth * ratio;
    const ch = canvas.height || window.innerHeight * ratio;
    const scale = Math.min(cw / VIEW.width, ch / VIEW.height);
    viewTransform.scale = scale;
    viewTransform.offsetX = (cw - VIEW.width * scale) / 2;
    viewTransform.offsetY = (ch - VIEW.height * scale) / 2;
  }

  function toLogical(clientX, clientY) {
    updateTransform();
    const rect = canvas.getBoundingClientRect();
    const ratio = (canvas.width || rect.width) / Math.max(1, rect.width);
    const px = (clientX - rect.left) * ratio;
    const py = (clientY - rect.top) * ratio;
    return {
      x: (px - viewTransform.offsetX) / Math.max(0.001, viewTransform.scale),
      y: (py - viewTransform.offsetY) / Math.max(0.001, viewTransform.scale),
    };
  }

  window.addEventListener('keydown', (event) => {
    if (LEFT_KEYS.has(event.code)) leftHeld = true;
    else if (RIGHT_KEYS.has(event.code)) rightHeld = true;
    else if (DUCK_KEYS.has(event.code)) duckHeld = true;
    else if (JUMP_KEYS.has(event.code)) {
      jumpHeld = true;
      if (!event.repeat) actions |= ACTION_JUMP;
      if (event.code === 'Space' && !event.repeat) actions |= ACTION_CONFIRM;
    } else if (DASH_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_DASH;
    } else if (CONFIRM_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (MUTE_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else {
      return;
    }
    event.preventDefault();
  });

  window.addEventListener('keyup', (event) => {
    if (LEFT_KEYS.has(event.code)) leftHeld = false;
    else if (RIGHT_KEYS.has(event.code)) rightHeld = false;
    else if (DUCK_KEYS.has(event.code)) duckHeld = false;
    else if (JUMP_KEYS.has(event.code)) jumpHeld = false;
  });

  window.addEventListener('blur', () => {
    leftHeld = false;
    rightHeld = false;
    jumpHeld = false;
    duckHeld = false;
    pointer.down = false;
  });

  canvas.addEventListener('pointermove', (event) => {
    const pos = toLogical(event.clientX, event.clientY);
    pointer.x = pos.x;
    pointer.y = pos.y;
  });

  canvas.addEventListener('pointerdown', (event) => {
    const pos = toLogical(event.clientX, event.clientY);
    pointer.x = pos.x;
    pointer.y = pos.y;
    pointer.down = true;
    clicks.push({ x: pos.x, y: pos.y, button: event.button });
  });

  canvas.addEventListener('pointerup', () => {
    pointer.down = false;
  });

  canvas.addEventListener('contextmenu', (event) => {
    event.preventDefault();
  });

  return {
    moveAxis() {
      return (rightHeld ? 1 : 0) - (leftHeld ? 1 : 0);
    },
    isJumpHeld() {
      return jumpHeld;
    },
    isDuckHeld() {
      return duckHeld;
    },
    getPointer() {
      return pointer;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeClicks() {
      if (clicks.length === 0) return [];
      return clicks.splice(0, clicks.length);
    },
  };
}
