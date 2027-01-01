// The special attack the guards' chief is in (shared/caves/chief/), its ticks run on between two snapshots: what his moves
// (guards/attack.ts), what flies (pass.ts) and its sounds (sfx/halberd/chief/) go by. Told each frame by the caves' stage (caves/scene.ts),
// in the palace by the frame itself (play/frame/camera.ts).
import type { Duel } from '../../../shared/caves/chief/state';
import { TICK_HZ } from '../../../shared/constants/core';
import { tellBlades } from './bursts';

/** How fast it goes to the snapshot's own ticks, a second, and ticks off from which it is there at once. */
const [FOLLOW, OFF] = [5, 12];

export interface Clocked {
  t: number;
  /** The snapshot's own, as last read. */
  wire: number;
}
/** Of a ring or a crescent, known by where it left from. */
interface Flying extends Clocked {
  x: number;
  z: number;
}

const FREE = (): Flying => ({ x: NaN, z: NaN, t: 0, wire: 0 });
const main: Clocked & { act: number; low: boolean } = { act: 0, low: false, t: 0, wire: 0 };
const flying = Array.from({ length: 6 }, FREE);
let now: Duel | undefined;

const run = (c: Clocked, wire: number, dt: number, fresh: boolean): void => {
  c.t += dt * TICK_HZ;
  // Told again, it is drawn to it; not told since, it goes on.
  if (fresh || Math.abs(wire - c.t) > OFF) {
    c.t = wire;
  } else if (wire !== c.wire) {
    c.t += (wire - c.t) * Math.min(1, dt * FOLLOW * 3);
  }
  c.wire = wire;
};

/** This frame's, `dt` seconds after the last; undefined while he does not fight alone. */
export const tellDuel = (d: Duel | undefined, dt: number): void => {
  now = d;
  if (!d) {
    main.act = 0;
    tellBlades(undefined, flownTicks, dt);
    return;
  }
  run(main, d.t, dt, main.act !== d.act || d.t < main.wire);
  [main.act, main.low] = [d.act, d.low];
  let k = 0;
  for (const list of [d.rings, d.blades]) {
    for (const r of list) {
      const f = flying[k++];
      if (f) {
        run(f, r.t, dt, f.x !== r.x || f.z !== r.z || r.t < f.wire);
        [f.x, f.z] = [r.x, r.z];
      }
    }
  }
  tellBlades(d.blades, bladeTicks, dt);
};

/** What he fights with, as last told. */
export const duelNow = (): Duel | undefined => now;
/** The special he is in and its ticks (SPECIAL), 0 for none. */
export const special = (): Readonly<typeof main> => main;
/** The ticks of the `k`th of the rings, then of the crescents. */
export const flownTicks = (k: number): number => flying[k]?.t ?? 0;
const bladeTicks = (k: number): number => flownTicks((now?.rings.length ?? 0) + k);
