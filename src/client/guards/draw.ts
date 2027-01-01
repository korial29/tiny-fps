// The guards' outfit on a marine's posed body (guards/data/): the helmet, the plates and the
// cloth over it, and their chief's, made by the same builders. In the guards' chunk (index.ts), reached
// through `guardsKit.guard`; who wears it is state.ts's, what is their chief's alone led.ts's.
import { LIVERY } from '../dictator/look';
import type { Livery } from '../deathmatch/livery';
import { LIMB } from '../../shared/types';
import type { Vec3 } from '../mesh';
import { ID, ORIGIN, mesh } from '../render/store';
import type { Pieces } from '../render/store';
import type { Out } from '../verts';
import type { Step } from '../render/shots';
import { JOINT as J, slerp } from '../rig';
import type { Quat } from '../rig';
import { REST_AT } from '../dictator/wear';
import { mirrorX } from '../shape/mirror';
import { REGION } from '../skin/head';
import { swing } from '../skin/pose';
import type { Dress, Runner } from '../soldier/types';
import { STRIDE } from '../mesh';
import { arms } from '../weapons/kit';
import { poled } from './attack';
import { cellsAt, cloth, sewn } from './cloth';
import { CLOTHS } from './data/cloth';
import { LASER } from './data/laser';
import { PAULDRON } from './data/limbs';
import { COLOR, LOOKS, RANKED } from './data/look';
import type { Look } from './data/look';
import { bear } from './bearing';
import { lies } from './drop';
import { spent } from './forge';
import { halberd, inFist, inHand } from './halberd';
import { helmet } from './helmet';
import { light, powerAt } from './laser/lit';
import { chief } from './led';
import { limp } from './limp';
import { special } from './specials/clock';
import { foldIn } from './going/fold';
import { partOf } from './stage';
import {
  bracer,
  elbow,
  fauld,
  gauntlet,
  greave,
  heel,
  knee,
  lameOf,
  pauldron,
  tasset,
  toe,
} from './limbs';
import { borne } from './move';
import type { Make } from './plate';
import { CHIEF_MANNEQUIN, MANNEQUIN, halberdOf, isChief } from './state';
import { belt, cuirass, scarf, waist } from './trunk';

/** His master's livery, the plates black: for what of the marine's kit still asks it. */
const livery: Livery = { ...LIVERY, plate: COLOR.plate };

/** His regions over the palette `c` made for the marine: black all over; of their chief `r` alone the head is seen, his own. */
const dye = (c: number[][], r: Runner): void => {
  const R = REGION;
  for (const k of [R.JACKET, R.TRIM, R.PANTS, R.GLOVE, R.UPPER, R.STRIPE, R.STRIPE_LOW, R.BELT]) {
    c[k] = COLOR.under;
  }
  c[R.SOLE] = COLOR.sole;
  if (isChief(r.p.id)) {
    chief.bare?.(c, r.face.w);
  }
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
  make: Make;
  left?: boolean;
}
/** The right side's piece and the left's. */
const pair = (
  key: string,
  [r, l]: number[],
  make: Make,
  rot: (j: number) => Turned = own,
): Part[] => [
  { key: `${key}.R`, joint: r, rot: rot(r), make },
  { key: `${key}.L`, joint: l, rot: rot(l), make, left: true },
];

/** Every plate but the helmet, on its joint. */
const PARTS: Part[] = [
  { key: 'cuirass', joint: J.CHEST, rot: own(J.CHEST), make: cuirass },
  { key: 'waist', joint: J.SPINE, rot: own(J.SPINE), make: waist },
  { key: 'scarf', joint: J.CHEST, rot: own(J.CHEST), make: scarf },
  { key: 'belt', joint: J.PELVIS, rot: own(J.PELVIS), make: belt },
  ...pair('fauld', [J.PELVIS, J.PELVIS], fauld),
  ...pair('tasset', [J.THIGH_R, J.THIGH_L], tasset),
  ...pair('knee', [J.SHIN_R, J.SHIN_L], knee, j => half(j - 1, j)),
  ...pair('greave', [J.SHIN_R, J.SHIN_L], greave),
  ...pair('heel', [J.FOOT_R, J.FOOT_L], heel),
  ...pair('toe', [J.TOE_R, J.TOE_L], toe),
  ...pair('elbow', [J.FOREARM_R, J.FOREARM_L], elbow, j => half(j - 1, j)),
  ...pair('bracer', [J.FOREARM_R, J.FOREARM_L], bracer),
  ...pair('gauntlet', [J.HAND_R, J.HAND_L], gauntlet),
  ...pair('pauldron', [J.ARM_R, J.ARM_L], pauldron, j => share(j, PAULDRON.ride)),
  ...PAULDRON.lames.flatMap((l, i) =>
    pair(`lame${i}`, [J.ARM_R, J.ARM_L], lameOf(i), j => share(j, l[6])),
  ),
];
const HELMET: Part = { key: 'helmet', joint: J.HEAD, rot: own(J.HEAD), make: helmet };
/** Their chief wears none (the user, 2026-12-30): his hair and face are drawn in the frame (chief/). */
const partsOf = (look: Look): Part[] => (look.key === 'chief' ? PARTS : [...PARTS, HELMET]);

const made = new Map<string, number[]>();
const nameOf = (p: Part, look: Look, lod: number) => `${look.key} ${p.key} ${lod}`;
/** The vertices of the part `p` of `look` at `lod`, round its joint, made the first time. */
const pieceOf = (p: Part, look: Look, lod: number): number[] => {
  const k = nameOf(p, look, lod);
  let v = made.get(k);
  if (!v) {
    // The left's is the right's in a mirror: a shared pelvis's lies on the middle line.
    v = p.make(lod, look);
    const o = p.left ? REST_AT[p.joint].map((c, i) => (i ? c : -c)) : REST_AT[p.joint];
    for (let i = 0; i < v.length; i += STRIDE) {
      [v[i], v[i + 1], v[i + 2]] = [v[i] - o[0], v[i + 1] - o[1], v[i + 2] - o[2]];
    }
    v = p.left ? mirrorX(v) : v;
    made.set(k, v);
  }
  return v;
};
const poles = new Map<string, number[]>();
const POLES = ['halberd', 'halberd out'] as const;
/** The halberd's vertices at `lod`, lit or gone out, made the first time one is held. */
const poleOf = (key: (typeof POLES)[number], lod: number): number[] => {
  let v = poles.get(`${key} ${lod}`);
  if (!v) {
    v = key === 'halberd' ? halberd(lod) : spent(poleOf('halberd', lod));
    poles.set(`${key} ${lod}`, v);
  }
  return v;
};

/** The levels a runner is drawn at: far, near and close. */
export const LODS = [0, 1, 3];

/** The outfit over the posed body of `d`, sunk by `sink` as a body that fades is. */
const draw = (d: Dress, sink: number): void => {
  const { out, r, s, rigid, k, burnt } = d;
  const from = out.length;
  const lod = d.lod > 2 ? 3 : Math.min(d.lod, 1);
  const look = LOOKS[isChief(r.p.id) ? 'chief' : 'guard'];
  const cuts = r.cut ? [r.cut, ...(r.rest ?? [])] : [];
  const put = (p: Part, { pos, rot }: { pos: Vec3[]; rot: Quat[] }) =>
    rigid(nameOf(p, look, lod), pos[p.joint], p.rot(rot), (o, at, q) =>
      arms.placeHunterPart(o, pieceOf(p, look, lod), at, q),
    );
  for (const p of PARTS) {
    // A plate goes with the limb a cut takes (as the Dictator's, dictator/draw.ts).
    if (!cuts.some(c => c.limb !== LIMB.NONE && arms.ofLimb(p.joint, c.limb))) {
      put(p, s);
    }
  }
  // On the head, wherever that lies.
  const head = cuts.find(c => c.limb === LIMB.HEAD);
  if (!head?.eaten) {
    const on = head ? arms.placed(head, sink) : s;
    if (look.key === 'chief') {
      chief.hair?.(out, lod, on, !!head);
      chief.face?.(out, lod, on.pos[J.HEAD], on.rot[J.HEAD], r.face.w);
    } else {
      put(HELMET, on);
    }
  }
  const told = halberdOf(r.p.id);
  const b = r.bearing;
  const where = told
    ? inHand(told, s.pos[J.HAND_L], s.rot[J.HAND_L])
    : poled(r.p) && b
      ? inFist(1, s.pos[J.HAND_R], s.rot[J.HAND_R], b.grip, b.roll)
      : b?.loose && lies(b.loose, Math.max(0, sink - 0.2));
  if (where) {
    const [at, q] = where;
    // Let go of, it fails; in his hands again, it is lit, unless a scene has him put it out.
    const { act, t, low } = special();
    const his = act && !told && isChief(r.p.id) && poled(r.p);
    const power = his
      ? chief.lightAt!(act, t)
      : told || poled(r.p) || !b?.loose
        ? (partOf(r.p.id)?.power ?? 1)
        : powerAt(b.loose.t);
    const key = POLES[+(power < LASER.seams)];
    rigid(`${key} ${lod}`, at, q, (o, a, b) => arms.placeHunterPart(o, poleOf(key, lod), a, b));
    // Its blades of energy, over the finished frame.
    // It is drawn in first: it goes out as he starts to fold.
    const lit = power * Math.max(0, 1 - 2.5 * (partOf(r.p.id)?.folds ?? 0));
    light(at, q, lit * (1 - burnt), his ? chief.chargeAt!(act, t, low) : 0);
    if (his) {
      chief.seeHim!(r.p, at, q);
    }
  }
  for (const H of CLOTHS[look.key]) {
    cloth(out, H, s, r, lod, sink);
  }
  if (k > 0) {
    arms.dissolve(out, from, k);
  }
};

/** What was drawn of him, `out` from `from` on and `pieces` from `first` on, folded as a scene has it (going/fold.ts). */
const fold = (id: number, out: Out, from: number, pieces: Pieces | undefined, first: number) => {
  const part = partOf(id);
  if (part?.folds && part.heart) {
    foldIn(out, from, pieces, first, part.heart, part.folds);
  }
};

/**
 * Builds all of it, a piece a step, into the store, then a guard whole at every level, his body in black too; and their chief once he is given (led.ts). `dead`: their hands as they go limp too,
 * but in the caves, which keep their own dead's (caves/cast/bodies.ts).
 */
const steps = (helmets: boolean, armor: boolean, dead = false, his = !!chief.face): Step[] => [
  ...(his ? Object.values(LOOKS) : [LOOKS.guard]).flatMap(look =>
    LODS.flatMap(lod =>
      partsOf(look).map(p => () => {
        const v = pieceOf(p, look, lod);
        mesh(nameOf(p, look, lod), o => arms.placeHunterPart(o, v, ORIGIN, ID));
      }),
    ),
  ),
  ...(his ? LODS : []).flatMap(lod => [() => void chief.hairOf!(lod), ...chief.stepsOf!(lod)]),
  ...LODS.map(lod => () => {
    for (const key of POLES) {
      const v = poleOf(key, lod);
      mesh(`${key} ${lod}`, o => arms.placeHunterPart(o, v, ORIGIN, ID));
    }
  }),
  ...(his ? [MANNEQUIN, CHIEF_MANNEQUIN] : [MANNEQUIN]).flatMap(id =>
    arms.fitting(id, 0, { role: 0, body: 0 }, [1, 1, 1], helmets, armor),
  ),
  ...(dead ? limp(helmets, armor) : []),
];

/** How many vertices each piece of `look` has at `lod`, those of the frame last: the cloths, and the chief's face. */
export const counted = (lod: number, look: Look = LOOKS.guard): [key: string, n: number][] => [
  ...partsOf(look).map((p): [string, number] => [p.key, pieceOf(p, look, lod).length / STRIDE]),
  ...CLOTHS[look.key].map((H, i): [string, number] => [
    ['cape', 'tabard'][i],
    sewn(H, cellsAt(H, lod)),
  ]),
  ...(look.key === 'chief'
    ? ([
        ['hair', chief.hairOf!(lod).length / STRIDE],
        ['face', chief.spotsOf!(lod).length],
      ] as [string, number][])
    : []),
];

/** What the renderer asks of the outfit (soldier/draw.ts). */
export const guard = { livery, ranked: RANKED, dye, draw, fold, steps, bear, borne };
