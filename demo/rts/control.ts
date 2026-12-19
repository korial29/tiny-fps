// The tactics view's input (moved out of main.ts in lot 1, 2026-12-19): the camera's keys, edges,
// wheel and drags, and the commander's selection and orders. Taken at the window's capture,
// before the game's listeners on the document.
import type { World } from '../../src/shared/world';
import type { Vec3 } from '../../src/shared/nav';
import { pan, tilt, zoom } from './camera';
import type { Box, Rts } from './camera';
import { CLICK_PX, DRAG_TURN, EDGE, FLAG_TIME, PAN, PICK_PX, SWITCH, TURN, ZOOM } from './data';
import { headOf, projector } from './marks';
import type { View } from './marks';
import { groundHit, rayOf } from './pick';
import type { Squad } from './squads';
import type { Tactics } from './tactics';

/** Keys the game keeps in the tactics view: mute and the render switch. */
const PASS = new Set(['KeyM', 'KeyP']);
const DIGITS = ['Digit1', 'Digit2', 'Digit3'];

export const createControl = (o: {
  cam: Rts;
  box: Box;
  world: World;
  tactics: Tactics;
  /** The tactics view's camera, undefined in the hero's eyes. */
  view: () => View | undefined;
  toggle: () => void;
}) => {
  const { cam, box, tactics } = o;
  const held = new Set<string>();
  let buttons = 0;
  let mouse: [number, number] | undefined;
  /** The press under way: where and with which button, and whether it moved into a drag. */
  let press: { x: number; y: number; button: number; drag: boolean } | undefined;
  let drag: [number, number, number, number] | undefined;
  let selected: Squad | undefined;
  let flag: { at: Vec3; until: number } | undefined;
  const on = () => !!o.view();

  const swallow = (e: Event) => {
    e.stopImmediatePropagation();
    e.preventDefault();
  };
  const mine = () => tactics.squads().filter(s => s.team === tactics.team());

  /** The fighter up whose marker is nearest (x, y), within PICK_PX. */
  const pickAt = (x: number, y: number) => {
    const view = o.view();
    if (!view) {
      return undefined;
    }
    const to = projector(view);
    let best: { id: number; d: number } | undefined;
    for (const sq of tactics.squads()) {
      for (const id of sq.ids) {
        const p = tactics.alive(id);
        const s = p && headOf(to, p);
        const d = s ? Math.hypot(s[0] - x, s[1] - y + 4) : Infinity;
        if (d < PICK_PX && (!best || d < best.d)) {
          best = { id, d };
        }
      }
    }
    return best?.id;
  };
  const squadOf = (id: number) => tactics.squads().find(s => s.ids.includes(id));

  const select = (sq: Squad | undefined) => {
    selected = sq && sq.team === tactics.team() ? sq : undefined;
  };
  /** The own squad with the most fighters' markers in the box. */
  const selectBox = ([x0, y0, x1, y1]: [number, number, number, number]) => {
    const view = o.view();
    if (!view) {
      return;
    }
    const to = projector(view);
    const inBox = (sq: Squad) =>
      sq.ids.filter(id => {
        const p = tactics.alive(id);
        const s = p && headOf(to, p);
        return s && s[0] >= x0 && s[0] <= x1 && s[1] >= y0 && s[1] <= y1;
      }).length;
    const best = mine().sort((a, b) => inBox(b) - inBox(a))[0];
    select(best && inBox(best) ? best : undefined);
  };
  /** The right click: at an enemy, attack him; on the ground, go there. */
  const orderAt = (x: number, y: number) => {
    const view = o.view();
    if (!selected || !view) {
      return;
    }
    const id = pickAt(x, y);
    const target = id === undefined ? undefined : squadOf(id);
    if (id !== undefined && target && target.team !== selected.team) {
      tactics.attack(selected, id);
      const p = tactics.alive(id)!;
      flag = { at: [p.x, p.y, p.z], until: performance.now() + FLAG_TIME * 1000 };
      return;
    }
    const hit = groundHit(
      o.world,
      rayOf(view, x / innerWidth, y / innerHeight, innerWidth / innerHeight),
    );
    if (hit) {
      const at = tactics.landing(hit);
      tactics.move(selected, at);
      flag = { at, until: performance.now() + FLAG_TIME * 1000 };
    }
  };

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
      if (n >= 0) {
        select(mine()[n]);
      } else if (e.code === 'KeyH' && selected) {
        tactics.hold(selected);
      } else if (e.code === 'KeyV' && selected && !e.repeat) {
        tactics.stance(selected);
      }
    },
    { capture: true },
  );
  window.addEventListener(
    'keyup',
    e => {
      held.delete(e.code);
      if (on() && !PASS.has(e.code)) {
        swallow(e);
      }
    },
    { capture: true },
  );
  for (const type of ['mousedown', 'mouseup', 'click', 'contextmenu', 'dblclick']) {
    window.addEventListener(
      type,
      e => {
        const m = e as MouseEvent;
        if (type === 'mousedown' || type === 'mouseup') {
          buttons = m.buttons;
        }
        if (on() && type === 'mousedown' && !press) {
          press = { x: m.clientX, y: m.clientY, button: m.button, drag: false };
        }
        if (on() && type === 'mouseup' && press?.button === m.button) {
          if (press.button === 0) {
            if (press.drag && drag) {
              selectBox(drag);
            } else {
              const id = pickAt(m.clientX, m.clientY);
              select(id === undefined ? undefined : squadOf(id));
            }
          } else if (press.button === 2 && !press.drag) {
            orderAt(m.clientX, m.clientY);
          }
          press = drag = undefined;
        }
        if (on() || type === 'contextmenu') {
          swallow(e);
        }
      },
      { capture: true },
    );
  }
  window.addEventListener(
    'mousemove',
    e => {
      mouse = [e.clientX, e.clientY];
      if (!on()) {
        return;
      }
      swallow(e);
      if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > CLICK_PX) {
        press.drag = true;
      }
      if (buttons & 2 && press?.drag) {
        cam.yaw += e.movementX * DRAG_TURN;
        tilt(cam, e.movementY * DRAG_TURN);
      } else if (buttons & 4) {
        // The ground follows the cursor, about: a pixel is the height over the window's height.
        const k = (cam.h * 1.6) / innerHeight;
        pan(cam, -e.movementX * k, e.movementY * k, box);
      } else if (buttons & 1 && press?.drag) {
        drag = [
          Math.min(press.x, e.clientX),
          Math.min(press.y, e.clientY),
          Math.max(press.x, e.clientX),
          Math.max(press.y, e.clientY),
        ];
      }
    },
    { capture: true },
  );
  window.addEventListener(
    'wheel',
    e => {
      if (on()) {
        swallow(e);
        zoom(cam, Math.pow(ZOOM, e.deltaY / 100));
      }
    },
    { capture: true, passive: false },
  );
  document.addEventListener('mouseleave', () => (mouse = undefined));

  let last = performance.now();
  const tick = (now: number) => {
    requestAnimationFrame(tick);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (!on()) {
      return;
    }
    const key = (...codes: string[]) => (codes.some(c => held.has(c)) ? 1 : 0);
    let right = key('KeyD', 'ArrowRight') - key('KeyA', 'ArrowLeft');
    let ahead = key('KeyW', 'ArrowUp') - key('KeyS', 'ArrowDown');
    if (mouse && !buttons) {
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

  return {
    selected: () => selected,
    select,
    /** For the picture script: a right click's order at the screen point (CSS pixels). */
    orderAt,
    flag: () => (flag && flag.until > performance.now() ? flag.at : undefined),
    drag: () => drag,
  };
};
