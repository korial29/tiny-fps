// What lies round the sanctuary's floor, drawn only and out of reach: the lake of lava under it and
// its chasms, the crater's wall that closes the view, and what is left of the angel in the lake:
// a ribcage off each long side, a broken wing off each end, two of its chains up to Heaven, the
// broken halo (the pieces are the generated maps', ../remains.ts). The two sides are each other's half turn.
import { LAVA } from '../../../shared/gen/open/seraph/data';
import type { Vec3 } from '../../mesh';
import { grid } from '../../shape/grid';
import { ease } from '../../shape/ease';
import { lerp } from '../../shape/vec';
import { basalt, cast, IRONY, MOLTEN } from '../matter';
import { heaven } from '../chain';
import { ring } from '../halo';
import { noise, soften, tone } from '../mesh';
import { bodies } from '../remains';
import { RISE } from '../../../shared/seraph/route';
import { CHAIN, CRATER, LAKE } from './data';

/** The lake, under the map and past it to the crater's wall. */
const lake = (o: number[], w: number, l: number) => {
  const { past, tone: k } = LAKE;
  const n = 20;
  grid(
    o,
    n,
    n,
    (i, j) => {
      const p: Vec3 = [lerp(-past, w + past, i / n), LAVA, lerp(-past, l + past, j / n)];
      const v = k * (0.7 + 0.6 * noise(p, 0.03));
      return [p, [0, 1, 0], [v, v, v]];
    },
    MOLTEN,
  );
};

/** The crater's wall: rings of basalt climbing out of the lake to a broken crest, hot at its foot. */
const crater = (o: number[], w: number, l: number) => {
  const { from, wide, low, high, round, rings } = CRATER;
  const at = (i: number, j: number): { p: Vec3; h: number } => {
    const a = ((j % round) / round) * 2 * Math.PI;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const t = i / rings;
    // A rounded rectangle round the map, ragged.
    const k = (Math.abs(c) ** 4 + Math.abs(s) ** 4) ** -0.25;
    const rag = 26 * (noise([c * 3 + 5, 0.4 * i, s * 3 + 5], 1) - 0.5);
    const out = from + wide * t + rag * (0.4 + t);
    const crest = lerp(low, high, noise([c * 5 + 9, 2.5, s * 5 + 9], 1) ** 1.3);
    const step =
      0.5 * ease(t) + 0.5 * Math.min(1, Math.floor(t * 4 + noise([c * 9, i, s * 9], 1)) / 4);
    const y =
      LAVA - 2 + (i ? 4 + crest * step + 7 * (noise([c * 14, i * 1.3, s * 14], 1) - 0.5) : 0);
    return { p: [w / 2 + c * k * (w / 2 + out), y, l / 2 + s * k * (l / 2 + out)], h: t };
  };
  const start = o.length;
  grid(o, rings, round, (i, j) => {
    const { p, h } = at(i, j);
    const rgb = tone([0.15, 0.125, 0.12], (0.65 + 0.7 * noise(p, 0.08)) * (1 - 0.3 * h));
    return [p, [0, 1, 0], rgb];
  });
  soften(o, start);
  cast(o, start, p => basalt(0.75 - (p[1] - LAVA) / 14));
};

/** All of it into `o`, round a map `w` by `l`. */
export const around = (o: number[], w: number, l: number) => {
  lake(o, w, l);
  crater(o, w, l);
  const turn = ([x, y, z]: Vec3): Vec3 => [w - x, y, l - z];
  const rib: Vec3 = [-20, LAVA, l * 0.36];
  const wing: Vec3 = [-14, LAVA, l * 0.82];
  bodies(o, [
    { kind: 'ribs', at: rib, side: -1 },
    { kind: 'ribs', at: turn(rib), side: 1 },
    { kind: 'wing', at: wing, side: -1 },
    { kind: 'wing', at: turn(wing), side: 1 },
  ]);
  const from = o.length;
  // Out by the crater and leaning away from the map: nearer, their shadow crossed the courts.
  const { at, lean } = CHAIN;
  const chain: Vec3 = [-at, LAVA + 1, l * 0.1];
  const top: Vec3 = [-at - lean[0], RISE, l * 0.1 - lean[1]];
  heaven(o, chain, top, RISE);
  heaven(o, turn(chain), turn(top), RISE);
  cast(o, from, IRONY);
  ring(o, [w + 34, LAVA + 4, l * 0.62], 17, [-0.5, 0.8, 0.25], [2.5, 3.4]);
};
