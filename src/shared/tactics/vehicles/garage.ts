// The tactics layer's one door to the vehicles (the user, 2026-12-22): the fleet and the AI
// commander's use of it on a map with motor pools, nothing on any other, and what the squads need of
// them. tactics.ts hands its state in, as to the drops. No DOM.
import { ashore, navOf } from '../../nav';
import type { Vec3 } from '../../nav';
import type { PlayerState } from '../../types';
import { reserveOf } from '../force';
import { createLoading } from '../loading';
import type { Training } from '../loading';
import { holds } from '../reinforce';
import { nearest } from '../points';
import type { Result } from '../result';
import type { Seat } from '../seats';
import { centreOf } from '../squads';
import type { Squad } from '../squads';
import { createPilots } from './ai';
import { createChance } from './chance';
import { BLASTED, FAR_OFF, FREE_MEN, PLANE, PIERCE, PLANE_FOG, PLATING, REACH } from './data';
import { createFleet, isCrew } from './fleet';
import type { Fleet } from './fleet';
import type { LastChance, VehicleOrder } from './types';

type Deps = Omit<Parameters<typeof createFleet>[0], 'generator' | 'post'> &
  Omit<Parameters<typeof createPilots>[0], 'fleet' | 'reserve'> & {
    /** The fighters on their way in a drop. */
    flying: () => readonly number[];
    /** Sends `team` a free squad of `men` at most (tactics.ts rally()): which. */
    rally: (team: number, men: number) => Squad | undefined;
    seats: () => readonly Seat[];
  };

export const createGarage = (o: Deps) => {
  const { room, alive } = o;
  const fleet = room.world.def.open?.pools
    ? createFleet({
        ...o,
        generator: team => holds(o.points(), team, 'generator'),
        post: team => nearest(o.points(), room.world.def.teams[team].base),
      })
    : undefined;
  /** The jeep a commander's page loads, as it does a squad: one a side, in one of its places. */
  const loading =
    fleet &&
    createLoading({
      bank: o.bank,
      price: fleet.priceOf,
      begin: j => fleet.keep(j.team, j.kind),
      enlist: j => fleet.send(j.team, j.kind),
      end: j => fleet.release(j.team, j.kind),
    });
  const pilots =
    fleet && createPilots({ ...o, fleet, reserve: team => reserveOf(o.shops()[team].kinds) });
  /** The free squad each side's last chance brought back this match. */
  let rallied: (Squad | undefined)[] = [];
  const chance =
    fleet &&
    createChance({
      ...o,
      grant(team) {
        if (fleet.grant(team)) {
          rallied[team] = o.rally(team, FREE_MEN);
        }
      },
    });
  if (fleet) {
    room.slots = true;
    room.plating = PLATING;
    room.pierce = PIERCE;
    room.blasted = BLASTED;
    room.fresh();
  }
  /** The fleet at human seat `seat`: the AI's takes no order. */
  const human = (seat: number) => o.seats()[seat]?.kind === 'human';

  return {
    fleet,
    pilots,
    /** A new match with each side's jeeps from the start, once the squads are made. */
    reset(kinds: Parameters<Fleet['reset']>[0]): void {
      fleet?.reset(kinds);
      loading?.reset();
      chance?.reset();
      rallied = [];
    },
    /** After each room tick, the points and the drops first: the loadings, a last chance won, then the fleet. */
    tick(): void {
      loading?.step();
      chance?.tick();
      fleet?.tick();
    },
    /** The last chances come this match, the free squad of each with it: both sides are told (view.ts). */
    chances: (): LastChance[] =>
      (fleet?.planes() ?? []).map(team => {
        const sq = rallied[team];
        return { team, ...(sq ? { squad: { n: sq.n, type: sq.type } } : {}) };
      }),
    /** Whether body `id` flies a plane, and how far round it he lifts the fog (fog.ts Seen.over). */
    over: (id: number): { over?: number } =>
      fleet?.of(id)?.kind === PLANE ? { over: PLANE_FOG } : {},
    /** The sides with a vehicle on the field, on its way or loading, not held (points.ts wipedOf()). */
    living: (): readonly { team: number }[] => [
      ...(fleet?.living() ?? []),
      ...(loading?.running() ?? []),
    ],
    /**
     * A squad sent after a vehicle (its driver the foe): to the ground under it while it is past
     * FAR_OFF, else it stands where it is and shoots.
     */
    chase(sq: Squad): void {
      const c = sq.command;
      const prey = c.kind === 'attack' ? fleet?.of(c.foe) : undefined;
      const r: PlayerState | undefined = c.kind === 'attack' && prey ? alive(c.foe) : undefined;
      const middle = r && centreOf(sq, alive);
      if (c.kind !== 'attack' || !prey || !r || !middle) {
        return;
      }
      const d = Math.hypot(r.x - middle[0], r.z - middle[2]);
      const k = d > FAR_OFF[prey.kind] ? 1 - REACH[prey.kind] / d : 0;
      const v: Vec3 = [
        middle[0] + (r.x - middle[0]) * k,
        middle[1],
        middle[2] + (r.z - middle[2]) * k,
      ];
      c.at = ashore(navOf(room.world), room.world, v) ?? middle;
    },
    /** Seat `seat`'s order to its vehicle `slot`: whether it was given (fleet.order()). */
    order: (seat: number, slot: number, c: VehicleOrder): boolean =>
      human(seat) && !!fleet?.order(seat, slot, c),
    /** Seat `seat`'s click on a vehicle of `kind`, or its loading's `cancel` (loading.ts): whether it did anything. */
    click: (seat: number, kind: number, cancel = false): boolean =>
      human(seat) && !!(cancel ? loading?.cancel(seat, kind) : loading?.click(seat, kind)),
    /** `team`'s jeep being loaded. */
    loading: (team: number): Training | undefined => loading?.list(team)[0],
    /** Each side's vehicles over the match, for its account: jeeps bought, vehicles lost, their crews' kills. */
    account(): Result['vehicles'] {
      if (!fleet) {
        return undefined;
      }
      const tally = room.ctf.tally().filter(q => isCrew(q.id));
      return [0, 1].map(t => ({
        bought: fleet.bought()[t],
        lost: fleet.lost()[t],
        kills: tally.reduce((n, q) => n + (o.byId().get(q.id)?.info.team === t ? q.frags : 0), 0),
      }));
    },
  };
};

export type Garage = ReturnType<typeof createGarage>;
