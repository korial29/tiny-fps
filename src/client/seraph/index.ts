// Seraphfall's sculpture (docs/SERAPH.md): every vertex of the fallen angel, built once when the
// map's chunk loads. First the mesh over each box a runner touches (fit.ts), then what nobody
// touches: red's wing, ribs and limbs and their mirror, and on the centre line the spine, the
// great ring and the seven chains to Heaven.
import type { Vec3 } from '../mesh';
import { STRIDE } from '../mesh';
import { MID } from '../../shared/seraph/constants';
import { FRAME, LEVEL, TORSO } from '../../shared/seraph/frame';
import { LAYOUT } from '../../shared/seraph/level';
import { heaven } from './chain';
import { sculpt } from './fit';
import { ring } from './halo';
import { mirrored } from './mesh';
import { arches } from './rib';
import { limbs, shroud, spine } from './spine';
import { hangers, HOLDS, SHOULDER, wing } from './wing';

/** Where the seven chains lead: a point far over the body, so that they draw together as they rise. */
const HEAVEN: Vec3 = [FRAME.chest, 900, MID];
/** How high over its hold a chain is drawn, metres: past that it is out of every view. */
const RISE = 170;

/** How many vertices each family has, for the budget (docs/PERFORMANCE.md): filled by sculpture(). */
export const COUNT: Record<string, number> = {};

/** The map's own scenery, a family at a time (a yield between two: tasks.ts drive()). */
export function* sculpture(): Generator<undefined, number[], undefined> {
  const o: number[] = [];
  const tally = (name: string, from: number) => {
    COUNT[name] = (COUNT[name] ?? 0) + (o.length - from) / STRIDE;
  };
  for (const p of LAYOUT) {
    const from = o.length;
    sculpt(o, p);
    tally(p.kind, from);
  }
  yield;
  // Red's half of what nobody touches, then its mirror.
  const half: number[] = [];
  wing(half);
  COUNT.wing = (2 * half.length) / STRIDE;
  yield;
  let from = half.length;
  arches(half, MID, TORSO.half, LEVEL.high);
  limbs(half, MID, SHOULDER);
  COUNT.body = (2 * (half.length - from)) / STRIDE;
  from = half.length;
  hangers(half);
  for (const hold of HOLDS) {
    heaven(half, hold, HEAVEN, RISE);
  }
  // Two more, off the ankles: with the spine's, the seven.
  heaven(half, [-33, -11, MID + 8], HEAVEN, RISE);
  COUNT.chains = (2 * (half.length - from)) / STRIDE;
  yield;
  let all = o.concat(half, mirrored(half, MID));
  const line: number[] = [];
  spine(line, MID, TORSO.back, LEVEL.high);
  shroud(line, MID, LEVEL.high);
  COUNT.body += line.length / STRIDE;
  from = line.length;
  heaven(line, [9, LEVEL.high - 1.5, MID], HEAVEN, RISE);
  COUNT.chains += (line.length - from) / STRIDE;
  from = line.length;
  ring(line, [FRAME.head + 7, LEVEL.halo + 9.5, MID], 17, [-0.22, 1, 0.1], [2.5, 3.4]);
  COUNT.ring = (line.length - from) / STRIDE;
  all = all.concat(line);
  return all;
}
