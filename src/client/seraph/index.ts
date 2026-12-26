// Seraphfall's sculpture (docs/SERAPH.md): every vertex of the fallen angel, built once when the
// map's chunk loads. First the mesh over each box a runner touches (fit.ts), then what nobody
// touches: red's wing, ribs and limbs and their mirror, and on the centre line the spine, the
// great ring and the seven chains to Heaven.
import { STRIDE } from '../mesh';
import { MID } from '../../shared/seraph/constants';
import type { Piece, Remains } from '../../shared/seraph/constants';
import { FRAME, LEVEL, TORSO } from '../../shared/seraph/frame';
import { LAYOUT } from '../../shared/seraph/level';
import { flank, lumbar } from './back';
import { heaven } from './chain';
import { river } from './hell';
import { sculpt } from './fit';
import { ring } from './halo';
import { BLOCKY, BONY, cast, FLESHY, IRONY } from './matter';
import { mirrored } from './mesh';
import { arches } from './rib';
import { shroud, spine } from './spine';
import { bodies, crossguard, strands, tinted } from './remains';
import { carriers } from './stair';
import { hangers, wing } from './wing';
import { GATE, HOLD, RINGS, RISE } from '../../shared/seraph/route';

/** How many vertices each family has, for the budget (docs/PERFORMANCE.md): filled by sculpture(). */
export const COUNT: Record<string, number> = {};

/** What a piece is made of, by its kind: bone if not here. */
const OF: Partial<Record<Piece['kind'], number>> = {
  heart: FLESHY,
  ruin: BLOCKY,
  terrace: BLOCKY,
  sinew: FLESHY,
  link: IRONY,
  stair: IRONY,
  sword: IRONY,
};

/** The map's own scenery: `land`, and `veil`, the feathers drawn see-through because nobody stands on them. */
export type Sculpture = { land: number[]; veil: number[] };

/**
 * A generated Seraphfall's scenery (WorldDef.remains, gen/seraph/): each piece's mesh, the chains
 * its floors hang from Heaven by, the broken ring over its back, the river, and what is left of
 * the body in the void beside the lanes (remains.ts); all in the palette's tints.
 */
function* remainsOf(r: Remains): Generator<undefined, Sculpture, undefined> {
  const o: number[] = [];
  const veil: number[] = [];
  for (const p of r.pieces) {
    const from = o.length;
    sculpt(o, p, veil);
    cast(o, from, OF[p.kind] ?? BONY);
  }
  const forged = o.length;
  for (const p of r.curtains) {
    strands(o, p);
  }
  if (r.guard) {
    crossguard(o, r.guard);
  }
  cast(o, forged, IRONY);
  yield;
  const chained = o.length;
  for (const a of r.chains) {
    heaven(o, a, GATE, RISE);
  }
  cast(o, chained, IRONY);
  ring(o, r.ring.at, r.ring.r, [-0.22, 1, 0.1], [2.5, 3.4]);
  river(o);
  yield;
  // Red's bodies, then their mirror.
  const body: number[] = [];
  bodies(body, r.bodies);
  const land = o.concat(body, mirrored(body, MID));
  tinted(land, r.tint);
  tinted(veil, r.tint);
  return { land, veil };
}

/**
 * The map's own scenery, a family at a time (a yield between two: tasks.ts drive()); a generated map's when `remains`.
 * With `nave`, Kazehime's (client/altar/), whose own chains hold it: without the three that would come up through its floor.
 */
export function* sculpture(
  remains?: Remains,
  nave = false,
): Generator<undefined, Sculpture, undefined> {
  if (remains) {
    return yield* remainsOf(remains);
  }
  const o: number[] = [];
  const trim: number[] = [];
  const tally = (name: string, from: number) => {
    COUNT[name] = (COUNT[name] ?? 0) + (o.length - from) / STRIDE;
  };
  for (const p of LAYOUT) {
    const from = o.length;
    sculpt(o, p, trim);
    cast(o, from, OF[p.kind] ?? BONY);
    if (o.length > from) {
      tally(p.kind, from);
    }
  }
  yield;
  // Red's half of what nobody touches, then its mirror.
  const half: number[] = [];
  const veil: number[] = [];
  wing(half, veil);
  COUNT.wing = (2 * half.length) / STRIDE;
  yield;
  let from = half.length;
  arches(half, MID, TORSO.half, LEVEL.high);
  // No legs and no arm hanging before the head (the user, 2026-12-06): the body ends at the shroud.
  // The flanks under the back's edge: either side of the Ribs' arcade, short of the Halo's landing.
  flank(half, MID + TORSO.half, TORSO.back[0] + 0.5, 34.5, LEVEL.high);
  flank(half, MID + TORSO.half, 45.5, TORSO.back[1] - 0.5, LEVEL.high);
  COUNT.body = (2 * (half.length - from)) / STRIDE;
  cast(half, 0, BONY);
  from = half.length;
  hangers(half);
  // Three a side (past the wrist, past the elbow, the shoulder blade): with the one at the base of the spine, the seven.
  if (!nave) {
    heaven(half, HOLD, GATE, RISE);
  }
  for (const ring of RINGS) {
    heaven(half, ring, GATE, RISE, false);
  }
  const bones: number[] = [];
  carriers(half, bones, MID);
  COUNT.chains = (2 * (half.length - from)) / STRIDE;
  cast(half, from, IRONY);
  cast(bones, 0, BONY);
  half.push(...bones);
  COUNT.body += (2 * bones.length) / STRIDE;
  yield;
  let all = o.concat(half, mirrored(half, MID));
  const line: number[] = [];
  spine(line, MID, TORSO.back, LEVEL.high);
  lumbar(line, MID, 4, TORSO.back[0] - 0.6, LEVEL.high);
  const tail: number[] = [];
  shroud(tail, MID, LEVEL.high);
  COUNT.body += line.length / STRIDE;
  cast(line, 0, BONY);
  from = line.length;
  if (!nave) {
    heaven(line, [9, LEVEL.high - 1.5, MID], GATE, RISE);
  }
  COUNT.chains += (line.length - from) / STRIDE;
  cast(line, from, IRONY);
  from = line.length;
  ring(line, [FRAME.head + 7, LEVEL.halo + 9.5, MID], 17, [-0.22, 1, 0.1], [2.5, 3.4]);
  COUNT.ring = (line.length - from) / STRIDE;
  from = line.length;
  river(line);
  COUNT.crust += (line.length - from) / STRIDE;
  all = all.concat(line);
  const soft = trim.concat(veil, mirrored(veil, MID), tail);
  COUNT.veil = soft.length / STRIDE;
  return { land: all, veil: soft };
}
