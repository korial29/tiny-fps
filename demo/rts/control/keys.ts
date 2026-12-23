// The commander's keys and the camera's pan (from control.ts, 2026-12-23), taken at the window's
// capture, before the game's listeners on the document.
import { nextFormation } from '../../../src/shared/tactics/formation';
import { pan } from '../camera';
import type { Box, Rts } from '../camera';
import { EDGE, PAN, SWITCH, TURN } from '../data';
import { MOVE } from '../voice-lines';
import type { Commander } from './orders';

/** Keys the game keeps in the tactics view: mute and the render switch. */
const PASS = new Set(['KeyM', 'KeyP']);
const DIGITS = ['Digit1', 'Digit2', 'Digit3', 'Digit4'];

/** The orders' keys: hold, stop, take cover, fall back, and the plane's patrol. */
const KEYS: Readonly<Record<string, 'hold' | 'stop' | 'cover' | 'retreat' | 'patrol'>> = {
  KeyH: 'hold',
  KeyS: 'stop',
  KeyC: 'cover',
  KeyX: 'retreat',
  KeyG: 'patrol',
};

export const swallow = (e: Event) => {
  e.stopImmediatePropagation();
  e.preventDefault();
};

export const listenKeys = (o: {
  cam: Rts;
  box: Box;
  orders: Commander;
  on: () => boolean;
  toggle: () => void;
  /** Where the system's cursor or ours stands, and the mouse buttons held: the edges pan. */
  mouse: () => [number, number] | undefined;
  buttons: () => number;
  signal?: AbortSignal;
}) => {
  const { cam, box, orders, signal, on } = o;
  const held = new Set<string>();

  window.addEventListener(
    'keydown',
    e => {
      if (e.code === SWITCH) {
        swallow(e);
        if (!e.repeat) {
          held.clear();
          o.toggle();
        }
        return;
      }
      if (!on() || PASS.has(e.code)) {
        return;
      }
      swallow(e);
      held.add(e.code);
      const n = DIGITS.indexOf(e.code);
      const squads = orders.selected();
      if (n >= 0 && e.shiftKey) {
        if (!e.repeat) {
          orders.recruit(n);
        }
      } else if (n >= 0) {
        orders.pick(orders.mine()[n]);
      } else if (e.code === 'Digit0') {
        orders.select(orders.mine());
      } else if (e.repeat || !orders.any()) {
        return;
      } else if (KEYS[e.code]) {
        orders.command({ kind: KEYS[e.code] });
      } else if (!squads.length) {
        return;
      } else if (e.code === 'KeyF') {
        // The same one for them all, after the first's.
        orders.command({ kind: 'formation', to: nextFormation(squads[0].formation) });
      } else if (e.code === 'KeyV') {
        orders.command({ kind: 'stance', aggressive: !squads[0].aggressive });
      } else if (e.code === 'KeyR') {
        // Shift with R: on the landing pad (C), when our side holds it.
        if (squads.map(sq => orders.give(sq, { kind: 'buy', pad: e.shiftKey })).some(Boolean)) {
          orders.acknowledge(MOVE);
        }
      }
    },
    { capture: true, signal },
  );
  window.addEventListener(
    'keyup',
    e => {
      held.delete(e.code);
      if (on() && !PASS.has(e.code)) {
        swallow(e);
      }
    },
    { capture: true, signal },
  );

  let last = performance.now();
  const tick = (now: number) => {
    if (signal?.aborted) {
      return;
    }
    requestAnimationFrame(tick);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (!on()) {
      return;
    }
    const key = (...codes: string[]) => (codes.some(c => held.has(c)) ? 1 : 0);
    // The arrows pan (the letters are the squads' orders: S stop, C cover, F formation).
    let right = key('ArrowRight') - key('ArrowLeft');
    let ahead = key('ArrowUp') - key('ArrowDown');
    const mouse = o.mouse();
    if (mouse && !o.buttons()) {
      right += (mouse[0] >= innerWidth - EDGE ? 1 : 0) - (mouse[0] <= EDGE ? 1 : 0);
      ahead += (mouse[1] <= EDGE ? 1 : 0) - (mouse[1] >= innerHeight - EDGE ? 1 : 0);
    }
    const step = PAN * cam.h * dt;
    if (right || ahead) {
      pan(cam, right * step, ahead * step, box);
    }
    cam.yaw += (key('KeyQ') - key('KeyE')) * TURN * dt;
  };
  requestAnimationFrame(tick);
};
