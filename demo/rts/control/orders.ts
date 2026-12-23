// The commander's selection and orders (from control.ts, 2026-12-23): squads and vehicles picked
// together or apart, each given its own order, sent to the room as tactics messages.
import { floorAt } from '../../../src/shared/physics';
import type { Vec3 } from '../../../src/shared/nav';
import type { World } from '../../../src/shared/world';
import type { TacticsText } from '../../../src/shared/protocol/tactics';
import type { TacticsVehicle } from '../../../src/shared/protocol/vehicles';
import { floorNear } from '../../../src/shared/tactics/formation';
import { orderText, vehicleText } from '../../../src/shared/tactics/hook';
import type { SeatOrder } from '../../../src/shared/tactics/seats';
import { centreOf } from '../../../src/shared/tactics/squads';
import type { Squad } from '../../../src/shared/tactics/squads';
import { PLANE } from '../../../src/shared/tactics/vehicles/data';
import type { VehicleOrder } from '../../../src/shared/tactics/vehicles/types';
import { metresPx, pan } from '../camera';
import type { Box, Rts } from '../camera';
import { COMMANDS } from '../commands';
import type { MenuOrder } from '../commands';
import { FLAG_TIME } from '../data';
import { STANDS, groupSpots } from '../group';
import type { Hit } from '../hits';
import type { Side } from '../link/types';
import { RADAR_H, RADAR_W, fitOf, fromRadar } from '../radar';
import { SIDEBAR_W } from '../skin';
import { spotOf } from '../vehicles/spot';
import { ATTACK, MOVE, SELECT } from '../voice-lines';
import type { OrderKind } from '../voice-lines';

/** Metres over the fights' level an order on the radar still finds a floor. */
const RADAR_UP = 4;
/** Metres apart two jeeps sent to one spot stand. */
const PARKED_APART = 7;

/** An order's acknowledgement: a ring at the spot, or the target flashing. */
export type Ack = ({ kind: 'move'; at: Vec3 } | { kind: 'attack'; id: number }) & { until: number };

export type OrderTactics = Pick<
  Side,
  'squads' | 'team' | 'alive' | 'bank' | 'priceOf' | 'landing' | 'points' | 'vehicles' | 'drops'
>;

export const createCommander = (o: {
  cam: Rts;
  box: Box;
  world: World;
  tactics: OrderTactics;
  send: (m: TacticsText) => void;
  say?: (n: number, role: number, kind: OrderKind) => void;
  changed?: () => void;
}) => {
  const { cam, box, tactics } = o;
  /** The squads under orders, in the panel's order, and the vehicles' slots. */
  let selected: readonly Squad[] = [];
  const slots = new Set<number>();
  /** The plane's patrol asked for, its spot clicked next. */
  let patrolling = false;
  let ack: Ack | undefined;

  const mine = () => tactics.squads().filter(s => s.team === tactics.team());
  /** Our vehicle in `slot` when it is on the field: only such a one takes orders. */
  const up = (slot: number) =>
    tactics.vehicles().find(v => v.team === tactics.team() && v.slot === slot && v.state === 'up');
  /** The selected vehicles, those lost or gone out of the selection for good. */
  const rides = (): TacticsVehicle[] =>
    [...slots]
      .sort((a, b) => a - b)
      .flatMap(slot => {
        const v = up(slot);
        if (!v) {
          slots.delete(slot);
        }
        return v ?? [];
      });
  const planes = () => rides().filter(v => v.kind === PLANE);
  const any = () => selected.length > 0 || rides().length > 0;

  /**
   * A click on a new squad of `kind` (training.ts): the room loads it, holds its loading or goes on
   * with it, and refuses what our side cannot buy.
   */
  const recruit = (kind: number, pad = false) => o.send({ t: 'recruit', kind, pad });
  /**
   * Our seat's order to its squad `sq`, sent to the room (tactics/hook.ts orderText()): whether it
   * goes. A buy goes when our bank pays for it (drops.ts buy()), read before it is sent.
   */
  const give = (sq: Squad, order: SeatOrder) => {
    const paid = order.kind !== 'buy' || tactics.priceOf(sq) <= tactics.bank()[sq.team];
    o.send(orderText(sq.n, order));
    return paid;
  };
  const drive = (v: TacticsVehicle, order: VehicleOrder) => o.send(vehicleText(v.slot, order));

  /** The first selected squad says a line of `kind`, for them all. */
  const acknowledge = (kind: OrderKind) => {
    if (selected.length) {
      o.say?.(selected[0].n, selected[0].role, kind);
    }
  };
  const select = (squads: readonly Squad[], cars: readonly number[] = []) => {
    selected = squads.filter(s => s.team === tactics.team()).sort((a, b) => a.n - b.n);
    slots.clear();
    cars.filter(slot => up(slot)).forEach(slot => slots.add(slot));
    patrolling = false;
    acknowledge(SELECT);
    o.changed?.();
  };
  /** Selects `sq` alone or, with `add`, with the others (one already in goes out); none clears. */
  const pick = (sq: Squad | undefined, add = false) => {
    if (add && sq) {
      select(selected.includes(sq) ? selected.filter(s => s !== sq) : [...selected, sq], [
        ...slots,
      ]);
    } else if (!add) {
      select(sq ? [sq] : []);
    }
  };
  /** The same for our vehicle in `slot`; one not on the field is left alone. */
  const pickRide = (slot: number, add = false) => {
    if (!up(slot)) {
      return;
    }
    if (!add) {
      select([], [slot]);
    } else {
      select(selected, slots.has(slot) ? [...slots].filter(s => s !== slot) : [...slots, slot]);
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
      pan(cam, (SIDEBAR_W / 2) * metresPx(cam), 0, box);
    }
  };

  /** The camera over our vehicle in `slot`: its driver, or where it comes. */
  const focusRide = (slot: number) => {
    const v = tactics.vehicles().find(v => v.team === tactics.team() && v.slot === slot);
    if (v && v.state !== 'lost') {
      const at = spotOf(v, tactics.alive);
      lookAt(at[0], at[2]);
      pan(cam, (SIDEBAR_W / 2) * metresPx(cam), 0, box);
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
  /** The command bar's order, or a key's, to every selected squad and vehicle that takes it. */
  const command = (order: MenuOrder) => {
    if (order.kind === 'patrol') {
      patrolling = !patrolling && planes().length > 0;
      o.changed?.();
      return;
    }
    patrolling = false;
    for (const sq of selected) {
      give(sq, order);
    }
    if (order.kind === 'hold' || order.kind === 'stop' || order.kind === 'retreat') {
      const { kind } = order;
      rides().forEach(v => drive(v, { kind }));
    }
    if (order.kind === 'formation') {
      sideBySide();
    }
    if (order.kind !== 'stance') {
      acknowledge(MOVE);
    }
    o.changed?.();
  };
  /**
   * The selection to `hit`: the squads each a spot of its own (group.ts), facing `facing` or their
   * way there; the jeeps and the plane there, the plane on patrol round it when asked.
   */
  const march = (hit: Vec3, facing?: number) => {
    const at = tactics.landing(hit);
    if (selected.length === 1) {
      give(selected[0], { kind: 'move', at, ...(facing === undefined ? {} : { facing }) });
    } else if (selected.length) {
      const from = middleOf(selected) ?? at;
      place(at, facing ?? Math.atan2(-(at[0] - from[0]), -(at[2] - from[2])));
    }
    const cars = rides().filter(v => v.kind !== PLANE);
    cars.forEach((v, k) => {
      const x = at[0] + (k - (cars.length - 1) / 2) * PARKED_APART;
      drive(v, { kind: 'move', at: floorNear(o.world, at, [x, at[1], at[2]]) });
    });
    planes().forEach(v => drive(v, { kind: patrolling ? 'patrol' : 'move', at }));
    patrolling = false;
    acknowledge(MOVE);
    ack = { kind: 'move', at, until: performance.now() + FLAG_TIME * 1000 };
    o.changed?.();
  };
  /** The selection at enemy `foe`, a fighter or a vehicle's driver. */
  const attack = (foe: number) => {
    patrolling = false;
    for (const sq of selected) {
      give(sq, { kind: 'attack', foe });
    }
    rides().forEach(v => drive(v, { kind: 'attack', foe }));
    acknowledge(ATTACK);
    ack = { kind: 'attack', id: foe, until: performance.now() + FLAG_TIME * 1000 };
  };
  /**
   * A click on the page's own (hits.ts) with `button`: a squad loaded (the right button:
   * given up), a jeep bought, a squad reinforced (`shift`: on a flank), a squad selected, the camera
   * over it, or a vehicle (`shift`: with the others), an order of the command bar; on the radar, the camera goes there or, with the right button, the
   * selection.
   */
  const act = (hit: Hit, button: number, shift: boolean) => {
    if (hit.kind === 'radar') {
      const [x, z] = fromRadar(fitOf(box), hit.u * RADAR_W, hit.v * RADAR_H);
      if (button === 2 && any()) {
        march([x, floorAt(o.world, x, z, cam.y + RADAR_UP), z]);
      } else if (button === 0) {
        lookAt(x, z);
      }
    } else if (hit.kind === 'recruit' && button === 2) {
      o.send({ t: 'recruit', kind: hit.n, cancel: true });
    } else if (hit.kind === 'garage' && button === 2) {
      o.send({ t: 'garage', kind: hit.n, cancel: true });
    } else if (button !== 0) {
      return;
    } else if (hit.kind === 'recruit') {
      recruit(hit.n, shift);
    } else if (hit.kind === 'garage') {
      o.send({ t: 'garage', kind: hit.n });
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
    } else if (hit.kind === 'vehicle') {
      pickRide(hit.n, shift);
      if (!shift) {
        focusRide(hit.n);
      }
    } else if (hit.kind === 'cmd') {
      command(COMMANDS[hit.cmd].order);
    }
  };

  return {
    mine,
    any,
    selected: () => selected,
    rides,
    planes,
    patrolling: () => patrolling && planes().length > 0,
    select,
    pick,
    pickRide,
    command,
    march,
    attack,
    give,
    acknowledge,
    recruit,
    act,
    /** The last order's acknowledgement while it shows, and how far through it is (0 to 1). */
    ack: (): (Ack & { t: number }) | undefined => {
      const now = performance.now();
      return ack && ack.until > now
        ? { ...ack, t: 1 - (ack.until - now) / (FLAG_TIME * 1000) }
        : undefined;
    },
  };
};

export type Commander = ReturnType<typeof createCommander>;
