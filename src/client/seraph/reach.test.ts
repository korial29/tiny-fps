// What is seen is what is run on (docs/SERAPH.md, "Pieces"): no drawn surface a runner can reach
// stands far from every box. A mesh past its box over a floor is walked through; a lip at a floor's
// edge is stepped onto and fallen through. Each such spot gets a box (shared/seraph/fill.ts) or
// its mesh is trimmed.
import { expect, test } from 'vitest';
import { PLAYER_R } from '../../shared/constants/core';
import { MID, ZED, type Piece, type Vec3 } from '../../shared/seraph/constants';
import { LAYOUT, SERAPH } from '../../shared/seraph/level';
import type { Brush } from '../../shared/world';
import { STRIDE } from '../mesh';
import { touched } from './fit';
import { sculpture } from './index';

/** Over a floor, from its top to the head of a runner at the top of a jump: nothing drawn more than this past every box. */
const BODY = { above: 3.2, most: 0.3 };
/**
 * Round a floor's edge, `side` metres out from it, from `under` its top to a little over it: what
 * is read as the floor's own edge. A bone's round falls away under its ledge, so a little more.
 */
const EDGE = { side: 1.5, under: 1.3, over: 0.3, most: 0.6 };
/** A surface this far under a box, over its footprint, is its underside: nobody stands there. */
const UNDERSIDE = 2;

/**
 * Known exceptions, red's (blue's are their mirror): within the box, drawn surfaces may stand up to
 * `most` metres past every brush.
 */
const ALLOW: { min: Vec3; max: Vec3; most: number; why: string }[] = [
  {
    // wing.ts RINGS: the great links of the chains to the Gate round the arm, past its elbow and its wrist.
    why: 'a runner on the arm goes through the great links round it',
    min: [70, 11, 133],
    max: [80, 18, 142],
    most: 4,
  },
  {
    why: 'a runner on the arm goes through the great links round it',
    min: [70, 11, 162],
    max: [80, 18, 170],
    most: 4,
  },
  {
    // heart.ts, the sternum's and the spine's knuckles: under the routes' floors, under the back.
    why: "the heart's rim and the knuckles of the sternum and of the spine's stair, under the back",
    min: [43, -5, 95],
    max: [60, 12.5, 114],
    most: 2,
  },
  {
    // wing.ts SHOULDER: no box there, the drop from the arm's root to the basin's
    // rim (stairs.test.ts) goes over them.
    why: "the shoulder's ball, under the arm's start",
    min: [59, 10, 106],
    max: [66, 16, 112],
    most: 1.8,
  },
  {
    // feather.ts step(): the barbs lean past the tip and the fringe hangs under the ledge.
    why: "the feather steps' barbs past their tips and their fringe, the Quill's ledge's too",
    min: [34, 12, 126],
    max: [60, 22, 174],
    most: 1,
  },
  {
    // The perch's front edge is the routes' start: its lip is left as it is (perch.ts).
    why: "the perch's front lip",
    min: [22, 14, 174.5],
    max: [62, 16, 176],
    most: 0.7,
  },
  {
    // limb.ts: the bone's round under its top, 1.34 m out from its middle (more at a joint) over boxes 0.8 to 1.05 m wide.
    why: "the round of the arm's bone under its top, its joints' and its hand's",
    min: [60, 10, 112],
    max: [80, 15, 193],
    most: 0.8,
  },
  {
    // stair.ts carriers: the stringers along the chains' stair, under its landing's lip.
    why: "the chains' stair's stringers round its steps",
    min: [24, -7, 146],
    max: [31, 15, 177],
    most: 1.6,
  },
  {
    // hell.ts and curtain.ts: what hangs over Hell's crust and the river's banks.
    why: "the islets' and the curtain's undersides over Hell's crust, the river's banks",
    min: [0, -16, 110],
    max: [80, -7.5, 198],
    most: 3.2,
  },
  {
    // hell.ts: an islet's rock round its top.
    why: "the islets' rock under their edges",
    min: [0, -8.5, 110],
    max: [80, -4.5, 198],
    most: 0.9,
  },
  {
    // rib.ts bone(): a knuckle under each end of a slab, under its ledge.
    why: 'the knuckles under the ends of the sternum, the collarbone and the shoulder',
    min: [31, 9, 95],
    max: [50, 11.5, 154],
    most: 0.7,
  },
  {
    // skull.ts: its two faces, one toward each wing, under the top a runner walks.
    why: "the skull's faces, under its top, beside the back's head end",
    min: [58, 15, 106],
    max: [80, 24, 112],
    most: 1.2,
  },
  {
    // halo.ts CREST: its top arches 2.6 m over its box and ends round, out of every hand's reach
    // (shared/seraph/halo.ts): a runner kicks off its flank toward the ring, never stands on it.
    why: "the crest's arched top and its ends, out of reach",
    min: [59, 33, 99],
    max: [73, 37.5, 101],
    most: 2.8,
  },
];

const allow = (c: number[]) => {
  const q = c[2] < MID ? [c[0], c[1], ZED - c[2]] : c;
  return ALLOW.filter(a => q.every((v, i) => v >= a.min[i] && v <= a.max[i]));
};

/** The floors: every piece whose top a runner touches (fit.ts), and the ribs', landed on off the back. */
const FLOORS = LAYOUT.filter(
  (p: Piece) => p.kind == 'rib' || touched(p).some(f => f.a == 1 && f.s > 0),
);
const BRUSHES: Brush[] = SERAPH.brushes;

const past = (c: number[], b: Brush) =>
  Math.hypot(...[0, 1, 2].map(i => Math.max(b.min[i] - c[i], 0, c[i] - b.max[i])));
const over = (c: number[], b: { min: Vec3; max: Vec3 }, m: number) =>
  c[0] > b.min[0] - m && c[0] < b.max[0] + m && c[2] > b.min[2] - m && c[2] < b.max[2] + m;

test('nothing drawn within reach stands far past every box', () => {
  const g = sculpture();
  let n = g.next();
  while (!n.done) {
    n = g.next();
  }
  // The see-through feathers (veil) are drawn so that nobody takes them for a floor or a wall.
  const v = n.value.land;
  const far = new Map<string, string>();
  for (let i = 0; i + 3 * STRIDE <= v.length; i += 3 * STRIDE) {
    const c = [0, 1, 2].map(k => (v[i + k] + v[i + STRIDE + k] + v[i + 2 * STRIDE + k]) / 3);
    const body = FLOORS.find(
      b => c[1] >= b.max[1] && c[1] < b.max[1] + BODY.above && over(c, b, PLAYER_R),
    );
    const edge = FLOORS.find(
      b => c[1] > b.max[1] - EDGE.under && c[1] < b.max[1] + EDGE.over && over(c, b, EDGE.side),
    );
    if (!body && !edge) {
      continue;
    }
    // An underside: over another box's footprint, a little under it.
    if (BRUSHES.some(b => over(c, b, 0) && c[1] < b.min[1] && c[1] > b.min[1] - UNDERSIDE)) {
      continue;
    }
    const most = Math.max(body ? BODY.most : EDGE.most, ...allow(c).map(a => a.most));
    if (BRUSHES.some(b => past(c, b) <= most)) {
      continue;
    }
    const d = Math.min(...BRUSHES.map(b => past(c, b)));
    const key = c.map(x => Math.floor(x / 2) * 2).join(',');
    far.set(
      key,
      `${body ? 'over' : 'beside'} ${(body ?? edge)!.kind} ${(body ?? edge)!.min}: ${d.toFixed(2)} m`,
    );
  }
  expect([...far].map(([k, s]) => `${k} ${s}`)).toEqual([]);
});
