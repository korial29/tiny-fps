// The guards' outfit on a marine's posed body (guards/data.ts): his suit of plates in black, then the
// helmet, the plates in gold and the cloth over it. In the caves' chunk (caves/caves.ts), reached
// through `cavesKit.guard`; who wears it is state.ts's.
import { LIVERY } from '../dictator/look';
import type { Livery } from '../deathmatch/livery';
import { LIMB } from '../../shared/types';
import type { Vec3 } from '../mesh';
import { ID, ORIGIN, mesh } from '../render/store';
import type { Step } from '../render/shots';
import { JOINT as J, slerp } from '../rig';
import type { Quat } from '../rig';
import { REST_AT } from '../dictator/wear';
import { mirrorX } from '../shape/mirror';
import { REGION } from '../skin/head';
import { swing } from '../skin/pose';
import type { Dress } from '../soldier/types';
import { STRIDE } from '../mesh';
import { arms } from '../weapons/kit';
import { cellsAt, cloth } from './cloth';
import { CAPE, COLOR, PAULDRON, RANKED, TABARD } from './data';
import { helmet } from './helmet';
import {
  belt,
  bracer,
  cuirass,
  elbow,
  fauld,
  greave,
  knee,
  pauldron,
  scarf,
  tasset,
} from './plates';
import { MANNEQUIN } from './state';

/** The suit of plates under it: his master's livery, the plates black. */
const livery: Livery = { ...LIVERY, plate: COLOR.plate };

/** His regions over the palette `c` made for the marine: black all over, no skin and no hair to be seen. */
const dye = (c: number[][]): void => {
  const R = REGION;
  for (const k of [R.JACKET, R.TRIM, R.PANTS, R.GLOVE, R.UPPER, R.STRIPE, R.STRIPE_LOW, R.BELT]) {
    c[k] = COLOR.under;
  }
  c[R.SOLE] = COLOR.sole;
};

type Turned = (rot: Quat[]) => Quat;
/** A joint's own turn; a joint's halfway between two bones'. */
const own =
  (j: number): Turned =>
  rot =>
    rot[j];
const half =
  (a: number, b: number): Turned =>
  rot =>
    slerp(rot[a], rot[b], 0.5);
/** The arm's swing from the chest, a share of it. */
const share =
  (arm: number, k: number): Turned =>
  rot =>
    slerp(rot[J.CHEST], swing(rot, arm), k);

interface Part {
  key: string;
  joint: number;
  rot: Turned;
  make: (lod: number) => number[];
  left?: boolean;
}
/** The right side's piece and the left's. */
const pair = (
  key: string,
  [r, l]: number[],
  make: (lod: number) => number[],
  rot: (j: number) => Turned = own,
): Part[] => [
  { key: `${key}.R`, joint: r, rot: rot(r), make },
  { key: `${key}.L`, joint: l, rot: rot(l), make, left: true },
];

/** Every plate but the helmet, on its joint. */
const PARTS: Part[] = [
  { key: 'cuirass', joint: J.CHEST, rot: own(J.CHEST), make: cuirass },
  { key: 'scarf', joint: J.CHEST, rot: own(J.CHEST), make: scarf },
  { key: 'belt', joint: J.PELVIS, rot: own(J.PELVIS), make: belt },
  ...pair('fauld', [J.PELVIS, J.PELVIS], fauld),
  ...pair('tasset', [J.THIGH_R, J.THIGH_L], tasset),
  ...pair('knee', [J.SHIN_R, J.SHIN_L], knee, j => half(j - 1, j)),
  ...pair('greave', [J.SHIN_R, J.SHIN_L], greave),
  ...pair('elbow', [J.FOREARM_R, J.FOREARM_L], elbow, j => half(j - 1, j)),
  ...pair('bracer', [J.FOREARM_R, J.FOREARM_L], bracer),
  ...PAULDRON.lames.flatMap(({ ride }, i) =>
    pair(
      `pauldron${i}`,
      [J.ARM_R, J.ARM_L],
      lod => pauldron(i, lod),
      j => share(j, ride),
    ),
  ),
];
const HELMET: Part = { key: 'helmet', joint: J.HEAD, rot: own(J.HEAD), make: helmet };

const made = new Map<string, number[]>();
/** The vertices of the part `p` at `lod`, round its joint, made the first time. */
const pieceOf = ({ key, joint, make, left }: Part, lod: number): number[] => {
  const k = `${key} ${lod}`;
  let v = made.get(k);
  if (!v) {
    // The left's is the right's in a mirror: a shared pelvis's lies on the middle line.
    v = make(lod);
    const o = left ? REST_AT[joint].map((c, i) => (i ? c : -c)) : REST_AT[joint];
    for (let i = 0; i < v.length; i += STRIDE) {
      [v[i], v[i + 1], v[i + 2]] = [v[i] - o[0], v[i + 1] - o[1], v[i + 2] - o[2]];
    }
    v = left ? mirrorX(v) : v;
    made.set(k, v);
  }
  return v;
};
const nameOf = (p: Part, lod: number) => `guard ${p.key} ${lod}`;

/** The levels a runner is drawn at: far, near and close. */
export const LODS = [0, 1, 3];

/** The outfit over the posed body of `d`, sunk by `sink` as a body that fades is. */
const draw = (d: Dress, sink: number): void => {
  const { out, r, s, rigid, k } = d;
  const from = out.length;
  const lod = d.lod > 2 ? 3 : Math.min(d.lod, 1);
  const cuts = r.cut ? [r.cut, ...(r.rest ?? [])] : [];
  const put = (p: Part, { pos, rot }: { pos: Vec3[]; rot: Quat[] }) =>
    rigid(nameOf(p, lod), pos[p.joint], p.rot(rot), (o, at, q) =>
      arms.placeHunterPart(o, pieceOf(p, lod), at, q),
    );
  for (const p of PARTS) {
    // A plate goes with the limb a cut takes (as the Dictator's, dictator/draw.ts).
    if (!cuts.some(c => c.limb !== LIMB.NONE && arms.ofLimb(p.joint, c.limb))) {
      put(p, s);
    }
  }
  // No face under it: it stays on the head, wherever that lies.
  const head = cuts.find(c => c.limb === LIMB.HEAD);
  if (!head?.eaten) {
    put(HELMET, head ? arms.placed(head, sink) : s);
  }
  cloth(out, CAPE, s, r, lod);
  cloth(out, TABARD, s, r, lod);
  if (k > 0) {
    arms.dissolve(out, from, k);
  }
};

/** Builds all of it, a piece a step, into the store, then a guard whole at every level: his body in black too. */
const steps = (helmets: boolean, armor: boolean): Step[] => [
  ...LODS.flatMap(lod =>
    [...PARTS, HELMET].map(p => () => {
      const v = pieceOf(p, lod);
      mesh(nameOf(p, lod), o => arms.placeHunterPart(o, v, ORIGIN, ID));
    }),
  ),
  ...arms.fitting(MANNEQUIN, 0, { role: 0, body: 0 }, [1, 1, 1], helmets, armor),
];

/** How many vertices each piece has at `lod`, the cloths last. */
export const counted = (lod: number): [key: string, n: number][] => [
  ...[...PARTS, HELMET].map((p): [string, number] => [p.key, pieceOf(p, lod).length / STRIDE]),
  ...[CAPE, TABARD].map((H, i): [string, number] => {
    const [nu, nv] = cellsAt(H, lod);
    return [['cape', 'tabard'][i], nu * nv * 12];
  }),
];

/** What the renderer asks of the outfit (soldier/draw.ts). */
export const guard = { livery, ranked: RANKED, dye, draw, steps };
