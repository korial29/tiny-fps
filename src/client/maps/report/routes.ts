// The route legs of each map in MAPS (src/shared/routes/), flown with the real physics by the tests'
// pilot (test/routes.ts fly()), leg by leg: where each one ended and how far from where it aims.
// A trip is the map's test's: from a team's spawn to the other flag and home again.
import { Sim } from '../../../../test/pilot';
import { fly } from '../../../../test/routes';
import { ZED as BEACH_ZED } from '../../../shared/beach/constants';
import { ground } from '../../../shared/relief';
import { HIGH, LOW, MID, flip, trip } from '../../../shared/routes/highline';
import type { Route } from '../../../shared/routes/highline';
import { LAGOON } from '../../../shared/routes/lagoon';
import { mirror } from '../../../shared/routes/legs';
import type { Leg } from '../../../shared/routes/legs';
import { CHAINS, HALO, RIBS, twin } from '../../../shared/routes/seraph';
import { spawn } from '../../../shared/physics';
import { TEAM } from '../../../shared/types';
import type { World } from '../../../shared/world';

type Vec3 = [number, number, number];
export type Side = 'red' | 'blue';

/** A route's trip for one side: where the runner starts, and the legs it flies from there. */
export interface Trip {
  start: (w: World) => Sim;
  legs: Leg[];
}

/** A map's routes by name, each with its trip from either side. */
export type Routes = Record<string, (side: Side) => Trip>;

/** A route of HIGHLINE or Seraphfall: from the spawn `r.start`, there and back, `f` the map's mirror. */
const flown =
  (r: Route, f: (l: Leg) => Leg) =>
  (side: Side): Trip => {
    const legs = trip(r, side, f);
    const team = side === 'red' ? TEAM.RED : TEAM.BLUE;
    return {
      start: w => new Sim(spawn(0, w, r.start, team), w),
      legs: [...legs.there, ...legs.back],
    };
  };

/** Landfall's way round the wreck's tail, from the shallows to the raft and on to the other side's. */
const lagoon = (side: Side): Trip => {
  const f = (l: Leg) => (side === 'red' ? l : mirror(l, BEACH_ZED));
  const [x, z] = LAGOON.start;
  const z0 = side === 'red' ? z : BEACH_ZED - z;
  return {
    start: w => Sim.at(w).put(x, Math.max(ground(w, x, z0), 0), z0),
    legs: [
      ...LAGOON.out.map(f),
      ...LAGOON.in.map(l => (side === 'red' ? mirror(l, BEACH_ZED) : l)),
    ],
  };
};

/** The routes of each map in MAPS by its key; a map not here (Tranquility, ROOFTOPS) has none. */
export const ROUTES: Record<string, Routes> = {
  highline: { high: flown(HIGH, flip), middle: flown(MID, flip), low: flown(LOW, flip) },
  landfall: { lagoon },
  seraphfall: { halo: flown(HALO, twin), ribs: flown(RIBS, twin), chains: flown(CHAINS, twin) },
};

/** Where a leg aims: the point it ends standing on, its height the roof's. */
export const aimOf = (l: Leg): Vec3 => [l.to[0], l.y, l.to[1]];

/** One leg flown: where the feet ended, where it aims, and the distance between the two (m). */
export interface Landing {
  n: number;
  k: Leg['k'];
  at: Vec3;
  aim: Vec3;
  miss: number;
}

/** A trip flown: each leg's landing, the first that failed (-1: none) and the seconds it took. */
export interface Flown {
  landings: Landing[];
  failed: number;
  seconds: number;
}

/** Flies a trip in the world `w`, stopping at the first leg that does not end on its roof. */
export const flyTrip = (w: World, t: Trip): Flown => {
  const s = t.start(w);
  const landings: Landing[] = [];
  const f = fly(s, t.legs, (n, l) => {
    const at: Vec3 = [s.p.x, s.p.y, s.p.z];
    const aim = aimOf(l);
    landings.push({
      n,
      k: l.k,
      at,
      aim,
      miss: Math.hypot(at[0] - aim[0], at[1] - aim[1], at[2] - aim[2]),
    });
  });
  return { landings, failed: f.failed ? f.failed.n : -1, seconds: f.seconds };
};
