// Ember Clash: keyboard input for both players on one keyboard, plus the mouse for
// the menus. Attacks are edge-triggered (one press, one swing); directions are held.
// A quick double-tap of a direction dashes. The game reads a fresh frame input each
// tick and the edges are consumed, so holding a key never auto-repeats an attack.

import { emptyInput } from './combat.js';

const P1_KEYS = {
  left: ['KeyA'], right: ['KeyD'], jump: ['KeyW'], down: ['KeyS'],
  jab: ['KeyF'], kick: ['KeyG'], sweep: ['KeyH'], uppercut: ['KeyJ'], wave: ['KeyK'],
};
const P2_KEYS = {
  left: ['ArrowLeft'], right: ['ArrowRight'], jump: ['ArrowUp'], down: ['ArrowDown'],
  jab: ['Comma'], kick: ['Period'], sweep: ['Slash'], uppercut: ['Quote'], wave: ['Semicolon'],
};

const DASH_WINDOW = 14;

export function createInput() {
  return {
    held: new Set(),
    pressed: new Set(),
    p1Tap: { dir: 0, frame: -999 },
    p2Tap: { dir: 0, frame: -999 },
    frame: 0,
    anyKey: false,
  };
}

export function attachKeyboard(input, onAnyKey) {
  window.addEventListener('keydown', (event) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) event.preventDefault();
    if (!event.repeat) {
      input.held.add(event.code);
      input.pressed.add(event.code);
      input.anyKey = true;
      if (onAnyKey) onAnyKey(event.code);
    }
  });
  window.addEventListener('keyup', (event) => {
    input.held.delete(event.code);
  });
  window.addEventListener('blur', () => {
    input.held.clear();
  });
}

function heldAny(input, codes) {
  return codes.some((code) => input.held.has(code));
}

function pressedAny(input, codes) {
  return codes.some((code) => input.pressed.has(code));
}

function readPlayer(input, keys, tap) {
  const out = emptyInput();
  out.left = heldAny(input, keys.left);
  out.right = heldAny(input, keys.right);
  out.jump = pressedAny(input, keys.jump);
  out.down = heldAny(input, keys.down);
  out.jab = pressedAny(input, keys.jab);
  out.kick = pressedAny(input, keys.kick);
  out.sweep = pressedAny(input, keys.sweep);
  out.uppercut = pressedAny(input, keys.uppercut);
  out.wave = pressedAny(input, keys.wave);

  // Double-tap a direction within the window to dash that way.
  const dir = (pressedAny(input, keys.right) ? 1 : 0) - (pressedAny(input, keys.left) ? 1 : 0);
  out.dash = false;
  if (dir !== 0) {
    if (tap.dir === dir && input.frame - tap.frame <= DASH_WINDOW) {
      out.dash = true;
      tap.frame = -999;
    } else {
      tap.dir = dir;
      tap.frame = input.frame;
    }
  }
  return out;
}

export function readInputs(input) {
  input.frame += 1;
  const p1 = readPlayer(input, P1_KEYS, input.p1Tap);
  const p2 = readPlayer(input, P2_KEYS, input.p2Tap);
  input.pressed.clear();
  return { p1, p2 };
}

export const CONTROL_LINES = [
  'P1 EMBER  —  A/D move · W jump · S crouch/block · F jab · G kick · H sweep · J uppercut · K wave',
  'P2 TIDE  —  ←/→ move · ↑ jump · ↓ crouch/block · , jab · . kick · / sweep · \' uppercut · ; wave',
  'Double-tap A/D or ←/→ to dash · Hold back to block · First to two rounds takes the match',
];
