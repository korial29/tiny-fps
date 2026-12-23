// The commander's cursor (from control.ts, 2026-12-23): clicks, drags and the wheel, taken at the
// window's capture, before the game's listeners on the document.
//
// The cursor (lot 1d, 2026-12-20): the browser's pointer lock, taken on a click while the view is
// on, keeps the mouse in the window; a cursor of ours, drawn by marks.ts at a place of its own held
// inside the window, drives the edges, the clicks and the drags. The game keeps perf-probe's fake
// lock meanwhile. Refused, the system's cursor drives them as before.
import { metresPx, pan, tilt, zoom } from '../camera';
import type { Box, Rts } from '../camera';
import { CLICK_PX, DRAG_TURN, ZOOM } from '../data';
import { hitAt, hoverAt } from '../hits';
import type { Hit } from '../hits';
import type { createAim } from './aim';
import { swallow } from './keys';
import type { Commander } from './orders';

export const listenMouse = (o: {
  cam: Rts;
  box: Box;
  orders: Commander & { team: () => number };
  aim: ReturnType<typeof createAim>;
  on: () => boolean;
  toggle: () => void;
  lock?: { request: () => void; element: () => Element | null };
  owns?: (target: EventTarget | null) => boolean;
  signal?: AbortSignal;
}) => {
  const { cam, box, orders, signal, on } = o;
  let buttons = 0;
  let mouse: [number, number] | undefined;
  /** The press under way: where and with which button, and whether it moved into a drag; `hit`: on the page's own (hits.ts). */
  let press: { x: number; y: number; button: number; drag: boolean; hit?: Hit } | undefined;
  let drag: [number, number, number, number] | undefined;
  /** The right drag of a selected squad's move: from its spot to the way it is to face, CSS pixels. */
  let face: [number, number, number, number] | undefined;
  /** Our cursor, CSS pixels; it stays where it was while the hero's eyes are on. */
  let cur: [number, number] = [innerWidth / 2, innerHeight / 2];
  const locked = () => !!o.lock && o.lock.element() === document.body;
  /**
   * The lock asked for on each press while it is off (after Escape too). Refused (too soon after
   * an Escape, or never granted), the system's cursor drives ours meanwhile.
   */
  const lockUp = () => {
    if (o.lock && !locked()) {
      Promise.resolve(o.lock.request.call(document.body) as unknown).catch(() => {});
    }
  };
  const clamp = (x: number, y: number): [number, number] => [
    Math.max(0, Math.min(innerWidth - 1, x)),
    Math.max(0, Math.min(innerHeight - 1, y)),
  ];

  /** The right click: at an enemy, attack him; on the ground (one of ours: under him), go there. */
  const orderAt = (x: number, y: number) => {
    if (!orders.any()) {
      return;
    }
    const a = o.aim.aim(x, y);
    if (a.kind === 'attack') {
      orders.attack(a.id);
    } else if (a.kind !== 'arrow') {
      orders.march(a.at);
    }
  };
  /** The move of a right drag: to the ground under its start, facing the way it went on the ground. */
  const faceAt = ([x0, y0, x1, y1]: [number, number, number, number]) => {
    const [a, b] = [o.aim.ground(x0, y0), o.aim.ground(x1, y1)];
    if (orders.any() && a) {
      orders.march(a, b ? Math.atan2(-(b[0] - a[0]), -(b[2] - a[2])) : undefined);
    }
  };
  /** A left click or box released on the field. */
  const choose = (shift: boolean) => {
    if (press!.drag && drag) {
      const { squads, slots } = o.aim.inBox(drag);
      orders.select(squads, slots);
      return;
    }
    const u = o.aim.under(cur[0], cur[1]);
    if (u && 'ride' in u && u.ride.team === orders.team()) {
      orders.pickRide(u.ride.slot, shift);
    } else {
      orders.pick(u && 'squad' in u && u.squad.team === orders.team() ? u.squad : undefined, shift);
    }
  };

  for (const type of ['mousedown', 'mouseup', 'click', 'contextmenu', 'dblclick']) {
    window.addEventListener(
      type,
      e => {
        if (o.owns?.(e.target)) {
          return;
        }
        const m = e as MouseEvent;
        if (type === 'mousedown' || type === 'mouseup') {
          buttons = m.buttons;
        }
        if (on() && type === 'mousedown') {
          if (!locked()) {
            cur = clamp(m.clientX, m.clientY);
          }
          lockUp();
        }
        if (on() && type === 'mousedown' && !press) {
          const hit = hitAt(cur[0], cur[1]);
          press = { x: cur[0], y: cur[1], button: m.button, drag: false, ...(hit ? { hit } : {}) };
          // The consoles answer the press; the Tab button its release, or the game would take it.
          if (hit && hit.kind !== 'tab') {
            orders.act(hit, m.button, m.shiftKey);
          }
        }
        if (on() && type === 'mouseup' && press?.button === m.button) {
          if (press.hit) {
            if (press.hit.kind === 'tab' && press.button === 0 && !press.drag) {
              o.toggle();
            }
          } else if (press.button === 0) {
            choose(m.shiftKey);
          } else if (press.button === 2 && !press.drag) {
            orderAt(cur[0], cur[1]);
          } else if (press.button === 2 && face) {
            faceAt(face);
          }
          press = drag = face = undefined;
        }
        if (on() || type === 'contextmenu') {
          swallow(e);
        }
      },
      { capture: true, signal },
    );
  }
  window.addEventListener(
    'mousemove',
    e => {
      if (!on()) {
        return;
      }
      cur = locked()
        ? clamp(cur[0] + e.movementX, cur[1] + e.movementY)
        : clamp(e.clientX, e.clientY);
      mouse = cur;
      swallow(e);
      if (press && Math.hypot(cur[0] - press.x, cur[1] - press.y) > CLICK_PX) {
        press.drag = true;
      }
      hoverAt(cur[0], cur[1]);
      if (press?.hit) {
        // Held on the radar, the camera follows; nothing else of the consoles drags.
        const hit = buttons & 1 && press.hit.kind === 'radar' && hitAt(cur[0], cur[1]);
        if (hit && hit.kind === 'radar') {
          orders.act(hit, 0, false);
        }
      } else if (buttons & 2 && press?.drag && orders.selected().length) {
        // With a squad selected, a right drag sets the facing of its move: from the press, the way
        // the cursor went.
        face = [press.x, press.y, cur[0], cur[1]];
      } else if (buttons & 2 && press?.drag) {
        cam.yaw += e.movementX * DRAG_TURN;
        tilt(cam, e.movementY * DRAG_TURN);
      } else if (buttons & 4) {
        // The ground follows the cursor, about.
        const k = metresPx(cam);
        pan(cam, -e.movementX * k, e.movementY * k, box);
      } else if (buttons & 1 && press?.drag) {
        drag = [
          Math.min(press.x, cur[0]),
          Math.min(press.y, cur[1]),
          Math.max(press.x, cur[0]),
          Math.max(press.y, cur[1]),
        ];
      }
    },
    { capture: true, signal },
  );
  window.addEventListener(
    'wheel',
    e => {
      if (on()) {
        swallow(e);
        zoom(cam, Math.pow(ZOOM, e.deltaY / 100));
      }
    },
    { capture: true, passive: false, signal },
  );
  document.addEventListener('mouseleave', () => locked() || (mouse = undefined), { signal });

  return {
    orderAt,
    locked,
    mouse: () => mouse,
    buttons: () => buttons,
    at: () => cur,
    point(x: number, y: number) {
      cur = mouse = clamp(x, y);
    },
    drag: () => drag,
    face: () => face,
    showFace(f?: [number, number, number, number]) {
      face = f;
    },
  };
};
