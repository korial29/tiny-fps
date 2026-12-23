// The room's side of a commander's page (multiplayer lot 5, 2026-12-21): the tactics text messages
// (protocol/tactics.ts) each page sends, read for the sender's seat, the seat of his team, and the
// hero his squad's bot plays while his commander looks through the tactics view (Player.driven).
// Set on the match's room by match.ts (room.tactics = tacticsHook(...)); the room only holds the
// callbacks (room/view.ts TacticsHook). No DOM.
import { parseTacticsText } from '../protocol/tactics';
import type { TacticsText } from '../protocol/tactics';
import type { VehicleText } from '../protocol/vehicles';
import type { Room } from '../room';
import type { TacticsHook } from '../room/view';
import { DEFAULT_FORCE } from './data';
import type { Force } from './force';
import { FORMATIONS } from './formation';
import type { SeatOrder, SeatPlan } from './seats';
import type { Tactics } from './tactics';
import { validWith } from './vehicles/shop';
import type { VehicleOrder } from './vehicles/types';

/** The `arg` of a buy order that lands it on the landing pad (Shift with R). */
export const PAD = 'pad';

type Order = Extract<TacticsText, { t: 'order' }>;

/** The message of seat order `o` to squad `n`, as a commander's page sends it (control.ts). */
export const orderText = (n: number, o: SeatOrder): Order => {
  const order = { t: 'order' as const, squads: [n] };
  switch (o.kind) {
    case 'move':
      return {
        ...order,
        kind: 'move',
        to: o.at,
        ...(o.facing === undefined ? {} : { arg: o.facing }),
      };
    case 'attack':
      return { ...order, kind: 'attack', foe: o.foe };
    case 'buy':
      return { ...order, kind: 'buy', ...(o.pad ? { arg: PAD } : {}) };
    case 'formation':
      return { ...order, kind: 'formation', ...(o.to ? { arg: o.to } : {}) };
    case 'stance':
      return {
        ...order,
        kind: 'stance',
        ...(o.aggressive === undefined ? {} : { arg: o.aggressive ? 1 : 0 }),
      };
    default:
      return { ...order, kind: o.kind };
  }
};

/** The message of vehicle order `o` to vehicle `slot`, as a commander's page sends it. */
export const vehicleText = (slot: number, o: VehicleOrder): VehicleText => ({
  t: 'vehicle',
  slots: [slot],
  kind: o.kind,
  ...('at' in o ? { to: o.at } : {}),
  ...('foe' in o ? { foe: o.foe } : {}),
});

/** The vehicle order a message gives (vehicleText()'s back; the parser has checked what each kind needs). */
const vehicleOrder = (m: Extract<VehicleText, { t: 'vehicle' }>): VehicleOrder =>
  m.kind === 'move' || m.kind === 'patrol'
    ? { kind: m.kind, at: m.to! }
    : m.kind === 'attack'
      ? { kind: 'attack', foe: m.foe! }
      : { kind: m.kind };

/** The seat order an order message gives each of its squads (orderText()'s back). */
const seatOrder = (m: Order): SeatOrder => {
  switch (m.kind) {
    case 'move':
      return typeof m.arg === 'number'
        ? { kind: 'move', at: m.to!, facing: m.arg }
        : { kind: 'move', at: m.to! };
    case 'attack':
      return { kind: 'attack', foe: m.foe! };
    case 'buy':
      return m.arg === PAD ? { kind: 'buy', pad: true } : { kind: 'buy' };
    case 'formation': {
      const to = FORMATIONS.find(f => f === m.arg);
      return to ? { kind: 'formation', to } : { kind: 'formation' };
    }
    case 'stance':
      return typeof m.arg === 'number'
        ? { kind: 'stance', aggressive: m.arg !== 0 }
        : { kind: 'stance' };
    default:
      return { kind: m.kind };
  }
};

/**
 * The hook of match `t` on `room`: seat t is team t's, so a page commands its own team's squads,
 * and only while that seat is a human's (the AI commander plays the others). `start` is called
 * once every human seat is ready (its requisition sent while the room is held): the match is on.
 */
export const tacticsHook = (room: Room, t: Tactics, start: () => void = () => {}) => {
  /** Each human seat's force once its commander is ready, by team; cleared at each start. */
  let forces: (Force | undefined)[] = [];
  /** The vehicles requisitioned with it, by team. */
  let vehicles: (readonly number[] | undefined)[] = [];
  /** When the requisition's wait runs out (Date.now(), a server's seats: countdown()), while held. */
  let due: number | undefined;

  /** The match on, once every human seat is ready (one at least), its force each: false while held otherwise. */
  const settle = (): boolean => {
    const seats = t.seats();
    if (
      !room.held ||
      !seats.some(s => s.kind === 'human') ||
      seats.some((s, k) => s.kind === 'human' && !forces[k])
    ) {
      return false;
    }
    const plans = seats.map((s, k): SeatPlan =>
      s.kind === 'ai'
        ? { kind: 'ai' }
        : {
            kind: 'human',
            ...(s.hero === undefined ? {} : { hero: s.hero }),
            force: forces[k],
            vehicles: vehicles[k] ?? [],
          },
    ) as [SeatPlan, SeatPlan];
    [forces, vehicles] = [[], []];
    due = undefined;
    t.setupSeats(plans, t.team());
    start();
    return true;
  };

  const ready = (seat: number, force: Force, cars: readonly number[] = []) => {
    if (!room.held || !validWith(force, cars, t.shops()[seat])) {
      return;
    }
    [forces[seat], vehicles[seat]] = [force, cars];
    settle();
  };

  const apply = (id: number, seat: number, m: TacticsText) => {
    switch (m.t) {
      case 'order': {
        const o = seatOrder(m);
        for (const n of m.squads) {
          t.order(seat, n, o);
        }
        return;
      }
      case 'buy': {
        // The first squad of that type its side can buy for.
        const pad = m.pad ? { pad: true } : {};
        t.squads().some(
          sq =>
            sq.team === seat && sq.type === m.kind && t.order(seat, sq.n, { kind: 'buy', ...pad }),
        );
        return;
      }
      case 'recruit':
        t.recruit(seat, m.kind, m.pad, m.cancel);
        return;
      case 'ready':
        ready(seat, m.force, m.vehicles);
        return;
      case 'vehicle':
        for (const slot of m.slots) {
          t.vehicleOrder(seat, slot, vehicleOrder(m));
        }
        return;
      case 'garage':
        t.buyVehicle(seat, m.kind, m.cancel);
        return;
      case 'possess':
        // His own body alone, and never into a hero who is not up (takeover.ts).
        if (t.hero(seat) === id && (!m.on || t.heroStatus(seat) === 'up')) {
          t.possess(m.on, seat);
        }
        return;
      case 'drop':
        // No page sends it (2026-12-21): a drop lands at the side's zone or, Shift+R, on the pad
        // (C), a buy's `arg` PAD; no spot is chosen in a match yet.
        return;
    }
  };

  const hook = {
    text(id: number, raw: string): boolean {
      const m = parseTacticsText(raw);
      if (!m) {
        return false;
      }
      const seat = room.players().find(p => p.info.id === id)?.info.team;
      // The sim refuses an AI seat's orders too (tactics.ts order()); here every message is.
      if (seat !== undefined && t.seats()[seat]?.kind === 'human') {
        apply(id, seat, m);
      }
      return true;
    },
    drive(id: number) {
      const seat = t.seats().findIndex(s => s.hero === id);
      return seat < 0 ? undefined : t.heroIntent(seat);
    },
    pilot(id: number) {
      const s = t.seats().find(q => q.hero === id);
      return s && !s.possessed ? s.bot : undefined;
    },
    /** The seat player `id` commands (a human seat whose hero he is), else undefined. */
    seat(id: number): number | undefined {
      const seat = t.seats().findIndex(s => s.kind === 'human' && s.hero === id);
      return seat < 0 ? undefined : seat;
    },
    /**
     * Seat `seat`'s requisition forgotten (its commander left, or another took his place while
     * held), then the match on if every human seat left is ready (a server's seats, lot 6).
     */
    unready(seat: number): boolean {
      forces[seat] = undefined;
      vehicles[seat] = undefined;
      return settle();
    },
    /** The requisition's wait, `seconds` from now: the roster tells it each commander (wait()). */
    countdown(seconds: number): void {
      due = Date.now() + seconds * 1000;
    },
    wait: (): number | undefined =>
      due === undefined || !room.held
        ? undefined
        : Math.max(0, Math.ceil((due - Date.now()) / 1000)),
    /** The requisition's time out: each human seat not ready yet deploys DEFAULT_FORCE, and the match is on. */
    lapse(): boolean {
      t.seats().forEach((s, k) => {
        if (s.kind === 'human' && !forces[k]) {
          forces[k] = DEFAULT_FORCE;
        }
      });
      return settle();
    },
  };
  return hook satisfies TacticsHook;
};

export type Hook = ReturnType<typeof tacticsHook>;
