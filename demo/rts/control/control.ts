// The tactics view's input (moved out of main.ts in lot 1, 2026-12-19; split 2026-12-23): the
// camera's keys, edges, wheel and drags (keys.ts, mouse.ts), and the commander's selection and
// orders over his squads and vehicles (orders.ts). The cursor's kind comes from aim() (aim.ts), the
// right click's own hit test.
import type { World } from '../../../src/shared/world';
import type { TacticsText } from '../../../src/shared/protocol/tactics';
import type { Box, Rts } from '../camera';
import type { CursorKind } from '../cursors';
import { hoverAt } from '../hits';
import type { View } from '../marks';
import type { OrderKind } from '../voice-lines';
import { createAim } from './aim';
import type { AimTactics } from './aim';
import { listenKeys } from './keys';
import { listenMouse } from './mouse';
import { createCommander } from './orders';
import type { OrderTactics } from './orders';

export type { Ack } from './orders';

export const createControl = (o: {
  cam: Rts;
  box: Box;
  world: World;
  /** What the controls read of the match (the host's layer or a remote page's side). */
  tactics: AimTactics & OrderTactics;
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
  const on = () => !!o.view();
  const orders = createCommander(o);
  const aim = createAim({ world: o.world, tactics, view: o.view, any: orders.any });
  const mouse = listenMouse({ ...o, orders: { ...orders, team: tactics.team }, aim, on });
  listenKeys({
    cam,
    box,
    orders,
    on,
    toggle: o.toggle,
    mouse: mouse.mouse,
    buttons: mouse.buttons,
    signal,
  });

  return {
    selected: orders.selected,
    /** The selected vehicles (vehicles/). */
    vehicles: orders.rides,
    patrolling: orders.patrolling,
    select: orders.select,
    /** For the picture script: a right click's order at the screen point (CSS pixels). */
    orderAt: mouse.orderAt,
    ack: orders.ack,
    /** Tells again of what our cursor is on: the consoles were drawn afresh. */
    hover: () => on() && hoverAt(...mouse.at()),
    /** Our cursor: where, and which. */
    cursor: (): { at: [number, number]; kind: CursorKind } => {
      const at = mouse.at();
      const kind = aim.aim(...at).kind;
      return { at, kind };
    },
    /** Whether the browser's pointer lock holds the mouse (else the system's cursor drives ours). */
    locked: mouse.locked,
    /** For the picture script: puts our cursor at (x, y), CSS pixels. */
    point: mouse.point,
    drag: mouse.drag,
    /** The facing arrow of a right drag under way, CSS pixels. */
    face: mouse.face,
    /** For the picture script: shows a facing arrow (undefined: none), CSS pixels. */
    showFace: mouse.showFace,
  };
};
