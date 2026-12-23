// The tactics view's input (moved out of main.ts in lot 1, 2026-12-19): the camera's keys, edges,
// wheel and drags, and the commander's selection and orders. Taken at the window's capture,
// before the game's listeners on the document.
//
// The cursor (lot 1d, 2026-12-20): the browser's pointer lock, taken on a click while the view is
// on, keeps the mouse in the window; a cursor of ours, drawn by marks.ts at a place of its own held
// inside the window, drives the edges, the clicks and the drags. The game keeps perf-probe's fake
// lock meanwhile. Refused, the system's cursor drives them as before. The cursor's kind comes from
// aim(), the right click's own hit test.
import type { World } from '../../src/shared/world';
import type { Vec3 } from '../../src/shared/nav';
import { floorAt } from '../../src/shared/physics';
import { pan, tilt, zoom } from './camera';
import type { Box, Rts } from './camera';
import { CLICK_PX, DRAG_TURN, EDGE, FLAG_TIME, PAN, PICK_PX, SWITCH, TURN, ZOOM } from './data';
import { COMMANDS } from './commands';
import type { MenuOrder } from './commands';
import type { CursorKind } from './cursors';
import { STANDS, groupSpots } from './group';
import { headOf, projector } from './marks';
import type { View } from './marks';
import { hitAt, hoverAt } from './hits';
import type { Hit } from './hits';
import { groundHit, rayOf } from './pick';
import { RADAR_H, RADAR_W, fitOf, fromRadar } from './radar';
import { SIDEBAR_W } from './skin';
import { ATTACK, MOVE, SELECT } from './voice-lines';
import type { OrderKind } from './voice-lines';
import { centreOf } from '../../src/shared/tactics/squads';
import type { Squad } from '../../src/shared/tactics/squads';
import type { SeatOrder } from '../../src/shared/tactics/seats';
import { floorNear, nextFormation } from '../../src/shared/tactics/formation';
import { orderText } from '../../src/shared/tactics/hook';
import type { TacticsText } from '../../src/shared/protocol/tactics';
import type { Side } from './link/types';

/** Keys the game keeps in the tactics view: mute and the render switch. */
const PASS = new Set(['KeyM', 'KeyP']);
const DIGITS = ['Digit1', 'Digit2', 'Digit3', 'Digit4'];

/** The orders' keys: hold, stop, take cover, fall back. */
const KEYS: Readonly<Record<string, 'hold' | 'stop' | 'cover' | 'retreat'>> = {
  KeyH: 'hold',
  KeyS: 'stop',
  KeyC: 'cover',
  KeyX: 'retreat',
};

/** Metres over the fights' level an order on the radar still finds a floor. */
const RADAR_UP = 4;

/** What the cursor is over (aim()). */
type Aim =
  | { kind: 'arrow' }
  | { kind: 'move'; at: Vec3 }
  | { kind: 'attack' | 'select'; id: number };

/** An order's acknowledgement: a ring at the spot, or the target flashing. */
export type Ack = ({ kind: 'move'; at: Vec3 } | { kind: 'attack'; id: number }) & { until: number };

export const createControl = (o: {
  cam: Rts;
  box: Box;
  world: World;
  /** What the controls read of the match (the host's layer or a remote page's side). */
  tactics: Pick<
    Side,
    'squads' | 'team' | 'alive' | 'sees' | 'bank' | 'priceOf' | 'landing' | 'points' | 'drops'
  >;
  /**
   * Sends a tactics message to the room (multiplayer lot 5): the orders and buys go over the wire,
   * as a remote page's do; the host reads them for our seat (tactics/hook.ts).
   */
  send: (m: TacticsText) => void;
  /** The tactics view's camera, undefined in the hero's eyes. */
  view: () => View | undefined;
  toggle: () => void;
  /** The squad `n` of class `role` acknowledges: a kind of line (voices.ts). */
  say?: (n: number, role: number, kind: OrderKind) => void;
  /** The selection or an order changed: the consoles are drawn at once (mount.ts). */
  changed?: () => void;
  /** The browser's own pointer lock (perf-probe.ts realLock), absent to keep the system's cursor. */
  lock?: { request: () => void; element: () => Element | null };
  /** Aborted, every listener and the pan's frame loop stop (mount.ts destroy()). */
  signal?: AbortSignal;
  /**
   * Whether a screen over the view owns the event's target (the requisition's, requisition.ts
   * owns()): its clicks are its own, neither an order nor swallowed (its Deploy button took no
   * click until 2026-12-21).
   */
  owns?: (target: EventTarget | null) => boolean;
}) => {
  const { cam, box, tactics, signal } = o;
  const held = new Set<string>();
  let buttons = 0;
  let mouse: [number, number] | undefined;
  /** The press under way: where and with which button, and whether it moved into a drag; `hit`: on the page's own (hits.ts). */
  let press: { x: number; y: number; button: number; drag: boolean; hit?: Hit } | undefined;
  let drag: [number, number, number, number] | undefined;
  /** The right drag of a selected squad's move: from its spot to the way it is to face, CSS pixels. */
  let face: [number, number, number, number] | undefined;
  /** The squads under orders, in the panel's order. */
  let selected: readonly Squad[] = [];
  let ack: Ack | undefined;
  const on = () => !!o.view();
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
  /**
   * A click on a new squad of `kind` (training.ts): the room loads it, holds its loading or goes on
   * with it, and refuses what our side cannot buy.
   */
  const recruit = (kind: number, pad = false) => o.send({ t: 'recruit', kind, pad });
  /**
   * A click on the page's own (hits.ts) with `button`: a squad loaded (the right button: given up)
   * or reinforced (`shift`: on a flank), a squad selected, the camera over it (`shift`: with the others), an order of the command bar; on the radar, the
   * camera goes there or, with the right button, the selected squads.
   */
  const act = (hit: Hit, button: number, shift: boolean) => {
    if (hit.kind === 'radar') {
      const [x, z] = fromRadar(fitOf(box), hit.u * RADAR_W, hit.v * RADAR_H);
      if (button === 2 && selected.length) {
        march([x, floorAt(o.world, x, z, cam.y + RADAR_UP), z]);
      } else if (button === 0) {
        lookAt(x, z);
      }
    } else if (hit.kind === 'recruit' && button === 2) {
      o.send({ t: 'recruit', kind: hit.n, cancel: true });
    } else if (button !== 0) {
      return;
    } else if (hit.kind === 'recruit') {
      recruit(hit.n, shift);
    } else if (hit.kind === 'buy') {
      const sq = mine()[hit.n];
      if (sq) {
        select([sq]);
        give(sq, { kind: 'buy', pad: shift });
      }
    } else if (hit.kind === 'squad') {
      const sq = mine()[hit.n];
      pick(sq, shift);
      if (sq && !shift) {
        focus(sq);
      }
    } else if (hit.kind === 'cmd') {
      command(COMMANDS[hit.cmd].order);
    }
  };
  /** The camera over (x, z), kept in its box. */
  const lookAt = (x: number, z: number) => {
    cam.x = Math.max(box.x0, Math.min(box.x1, x));
    cam.z = Math.max(box.z0, Math.min(box.z1, z));
  };
  /** The camera over `sq`, or over where it lands, in the middle of the view the sidebar leaves. */
  const focus = (sq: Squad) => {
    const at =
      centreOf(sq, tactics.alive) ??
      tactics.drops().find(d => d.team === sq.team && d.n === sq.n)?.at;
    if (at) {
      lookAt(at[0], at[2]);
      pan(cam, (SIDEBAR_W / 2) * metresPx(), 0, box);
    }
  };
  /** Metres on the ground a CSS pixel covers, about. */
  const metresPx = () => (cam.h * 1.6) / innerHeight;
  const clamp = (x: number, y: number): [number, number] => [
    Math.max(0, Math.min(innerWidth - 1, x)),
    Math.max(0, Math.min(innerHeight - 1, y)),
  ];

  const swallow = (e: Event) => {
    e.stopImmediatePropagation();
    e.preventDefault();
  };
  const mine = () => tactics.squads().filter(s => s.team === tactics.team());
  /**
   * Our seat's order to its squad `sq`, sent to the room (tactics/hook.ts orderText()): whether it
   * goes. A buy goes when our bank pays for it (drops.ts buy()), read before it is sent.
   */
  const give = (sq: Squad, order: SeatOrder) => {
    const paid = order.kind !== 'buy' || tactics.priceOf(sq) <= tactics.bank()[sq.team];
    o.send(orderText(sq.n, order));
    return paid;
  };

  /** The fighter up whose marker is nearest (x, y), within PICK_PX; an enemy in the fog has none. */
  const pickAt = (x: number, y: number) => {
    const view = o.view();
    if (!view) {
      return undefined;
    }
    const to = projector(view);
    let best: { id: number; d: number } | undefined;
    for (const sq of tactics.squads()) {
      for (const id of sq.ids) {
        const p = tactics.sees(tactics.team(), id) ? tactics.alive(id) : undefined;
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

  /** The first selected squad says a line of `kind`, for them all. */
  const acknowledge = (kind: OrderKind) => {
    if (selected.length) {
      o.say?.(selected[0].n, selected[0].role, kind);
    }
  };
  const select = (squads: readonly Squad[]) => {
    selected = squads.filter(s => s.team === tactics.team()).sort((a, b) => a.n - b.n);
    acknowledge(SELECT);
    o.changed?.();
  };
  /** Selects `sq` alone or, with `add`, with the others (one already in goes out); none clears. */
  const pick = (sq: Squad | undefined, add = false) => {
    if (add && sq) {
      select(selected.includes(sq) ? selected.filter(s => s !== sq) : [...selected, sq]);
    } else if (!add) {
      select(sq ? [sq] : []);
    }
  };
  /** The middle of `squads`' fighters up, undefined with none. */
  const middleOf = (squads: readonly Squad[]): Vec3 | undefined =>
    centreOf({ ...squads[0], ids: squads.flatMap(s => s.ids) }, tactics.alive);
  /**
   * Several squads told a formation where they stand: each on a spot of its own beside the others,
   * their formations laid over one another otherwise. Those on a march keep it.
   */
  const sideBySide = () => {
    const middle = selected.length > 1 ? middleOf(selected) : undefined;
    const stands = (sq: Squad) => {
      const c = sq.command;
      const at = centreOf(sq, tactics.alive);
      return (
        c.kind === 'hold' ||
        (c.kind === 'move' && !!at && Math.hypot(at[0] - c.at[0], at[2] - c.at[2]) < STANDS)
      );
    };
    const lead = selected.flatMap(s => s.ids).flatMap(id => tactics.alive(id) ?? [])[0];
    if (middle && lead && selected.every(stands)) {
      place(middle, lead.yaw);
    }
  };
  /** Each selected squad to its spot round `at` (group.ts), on its floor, all facing `yaw`. */
  const place = (at: Vec3, yaw: number) => {
    const spots = groupSpots(at, yaw, selected.length, tactics.points());
    // On the spot's own floor: a place past a roof's edge comes back toward it.
    selected.forEach((sq, k) =>
      give(sq, { kind: 'move', at: floorNear(o.world, at, spots[k]), facing: yaw }),
    );
  };
  /** The command bar's order, or a key's, to every selected squad. */
  const command = (order: MenuOrder) => {
    for (const sq of selected) {
      give(sq, order);
    }
    if (order.kind === 'formation') {
      sideBySide();
    }
    if (order.kind !== 'stance') {
      acknowledge(MOVE);
    }
    o.changed?.();
  };
  /** The selected squads to `hit`, each a spot of its own (group.ts), facing `facing` or their way there. */
  const march = (hit: Vec3, facing?: number) => {
    const at = tactics.landing(hit);
    if (selected.length === 1) {
      give(selected[0], { kind: 'move', at, ...(facing === undefined ? {} : { facing }) });
    } else {
      const from = middleOf(selected) ?? at;
      place(at, facing ?? Math.atan2(-(at[0] - from[0]), -(at[2] - from[2])));
    }
    acknowledge(MOVE);
    ack = { kind: 'move', at, until: performance.now() + FLAG_TIME * 1000 };
  };
  /** The own squads with fighters' markers in the box. */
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
    select(mine().filter(inBox));
  };
  /**
   * What a right click at (x, y) does, the cursor's kind with it: at an enemy, the selected squad
   * attacks him; on the ground, it goes there; over one of ours, a click selects his squad.
   */
  const aim = (x: number, y: number): Aim => {
    const view = o.view();
    if (!view) {
      return { kind: 'arrow' };
    }
    // No fighter nor ground behind the consoles.
    if (hitAt(x, y)) {
      return { kind: 'arrow' };
    }
    const id = pickAt(x, y);
    const target = id === undefined ? undefined : squadOf(id);
    if (selected.length && id !== undefined && target && target.team !== tactics.team()) {
      return { kind: 'attack', id };
    }
    if (id !== undefined && target?.team === tactics.team()) {
      return { kind: 'select', id };
    }
    const hit =
      selected.length > 0 &&
      groundHit(o.world, rayOf(view, x / innerWidth, y / innerHeight, innerWidth / innerHeight));
    return hit ? { kind: 'move', at: hit } : { kind: 'arrow' };
  };
  /** The right click: at an enemy, attack him; on the ground (one of ours: under him), go there. */
  const orderAt = (x: number, y: number) => {
    const view = o.view();
    if (!selected.length || !view) {
      return;
    }
    let a = aim(x, y);
    if (a.kind === 'select') {
      const p = tactics.alive(a.id);
      a = p ? { kind: 'move', at: [p.x, p.y, p.z] } : { kind: 'arrow' };
    }
    const until = performance.now() + FLAG_TIME * 1000;
    if (a.kind === 'attack') {
      for (const sq of selected) {
        give(sq, { kind: 'attack', foe: a.id });
      }
      acknowledge(ATTACK);
      ack = { kind: 'attack', id: a.id, until };
    } else if (a.kind === 'move') {
      march(a.at);
    }
  };

  /** The move of a right drag: to the ground under its start, facing the way it went on the ground. */
  const faceAt = ([x0, y0, x1, y1]: [number, number, number, number]) => {
    const view = o.view();
    if (!selected.length || !view) {
      return;
    }
    const ground = (x: number, y: number) =>
      groundHit(o.world, rayOf(view, x / innerWidth, y / innerHeight, innerWidth / innerHeight));
    const [a, b] = [ground(x0, y0), ground(x1, y1)];
    if (!a) {
      return;
    }
    march(a, b ? Math.atan2(-(b[0] - a[0]), -(b[2] - a[2])) : undefined);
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
      if (n >= 0 && e.shiftKey) {
        if (!e.repeat) {
          recruit(n);
        }
      } else if (n >= 0) {
        pick(mine()[n]);
      } else if (e.code === 'Digit0') {
        select(mine());
      } else if (e.repeat || !selected.length) {
        return;
      } else if (e.code === 'KeyF') {
        // The same one for them all, after the first's.
        command({ kind: 'formation', to: nextFormation(selected[0].formation) });
      } else if (e.code === 'KeyV') {
        command({ kind: 'stance', aggressive: !selected[0].aggressive });
      } else if (e.code === 'KeyR') {
        // Shift with R: on the landing pad (C), when our side holds it.
        if (selected.map(sq => give(sq, { kind: 'buy', pad: e.shiftKey })).some(Boolean)) {
          acknowledge(MOVE);
        }
      } else if (KEYS[e.code]) {
        command({ kind: KEYS[e.code] });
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
            act(hit, m.button, m.shiftKey);
          }
        }
        if (on() && type === 'mouseup' && press?.button === m.button) {
          if (press.hit) {
            if (press.hit.kind === 'tab' && press.button === 0 && !press.drag) {
              o.toggle();
            }
          } else if (press.button === 0) {
            if (press.drag && drag) {
              selectBox(drag);
            } else {
              const id = pickAt(cur[0], cur[1]);
              const sq = id === undefined ? undefined : squadOf(id);
              pick(sq?.team === tactics.team() ? sq : undefined, m.shiftKey);
            }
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
          act(hit, 0, false);
        }
      } else if (buttons & 2 && press?.drag && selected.length) {
        // With a squad selected, a right drag sets the facing of its move: from the press, the way
        // the cursor went.
        face = [press.x, press.y, cur[0], cur[1]];
      } else if (buttons & 2 && press?.drag) {
        cam.yaw += e.movementX * DRAG_TURN;
        tilt(cam, e.movementY * DRAG_TURN);
      } else if (buttons & 4) {
        // The ground follows the cursor, about.
        const k = metresPx();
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
    /** The last order's acknowledgement while it shows, and how far through it is (0 to 1). */
    ack: (): (Ack & { t: number }) | undefined => {
      const now = performance.now();
      return ack && ack.until > now
        ? { ...ack, t: 1 - (ack.until - now) / (FLAG_TIME * 1000) }
        : undefined;
    },
    /** Tells again of what our cursor is on: the consoles were drawn afresh. */
    hover: () => on() && hoverAt(cur[0], cur[1]),
    /** Our cursor: where, and which. */
    cursor: (): { at: [number, number]; kind: CursorKind } => ({
      at: cur,
      kind: aim(cur[0], cur[1]).kind,
    }),
    /** Whether the browser's pointer lock holds the mouse (else the system's cursor drives ours). */
    locked,
    /** For the picture script: puts our cursor at (x, y), CSS pixels. */
    point: (x: number, y: number) => {
      cur = mouse = clamp(x, y);
    },
    drag: () => drag,
    /** The facing arrow of a right drag under way, CSS pixels. */
    face: () => face,
    /** For the picture script: shows a facing arrow (undefined: none), CSS pixels. */
    showFace: (f?: [number, number, number, number]) => {
      face = f;
    },
  };
};
