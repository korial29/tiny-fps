// The Dreadnought drawn on a runner: rigid pieces on its own joints (pose.ts), by its look (state.ts), and
// the rams that slide between them.
import { STRIDE, cross, dot, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { placeHunterPart } from '../soldier/hunter';
import { ID, ORIGIN, mesh } from '../render/store';
import type { Dress } from '../soldier/types';
import { quatOf } from '../shape/vec';
import { turn } from '../rig';
import type { Quat } from '../rig';
import { gun, shoulders } from './arms';
import { fist } from './fist';
import { breast, front, stubs } from './front';
import type { Build } from './bench';
import { FRONT } from './data/hull';
import { JOINTS, RAMS } from './data/joints';
import { GUNMETAL, STEEL } from './data/paint';
import { cage, core, eye, flaps, heart, louvres, reactor } from './heat';
import { pelvis, trunk } from './hull';
import { head, racks } from './racks';
import { legs } from './legs';
import { drum, shifted } from './forge';
import { metal } from './paint';
import type { State } from './paint';
import { carried, solveDread, standing } from './pose';
import { drawn, poseOf } from './state';
import type { DreadLook } from './state';

/** A piece: when it is seen, and which of the states change it (its paint burnt in CORE, its lights out). */
interface Part {
  key: string;
  when?: (l: DreadLook) => boolean;
  by?: 'core' | 'dead' | 'both';
  build: Build;
}
const PARTS: readonly Part[] = [
  { key: 'trunk', by: 'both', build: trunk },
  { key: 'front', when: l => !l.core, build: front },
  { key: 'stubs', when: l => l.core, by: 'dead', build: stubs },
  { key: 'pelvis', build: pelvis },
  { key: 'head', build: head },
  { key: 'racks', build: racks },
  { key: 'reactor', by: 'both', build: reactor },
  { key: 'core', by: 'dead', build: core },
  { key: 'flaps', by: 'dead', build: flaps },
  { key: 'louvres', when: l => !l.open, build: louvres(false) },
  { key: 'louvres hot', when: l => l.open, build: louvres(true) },
  { key: 'cage', when: l => l.core, by: 'dead', build: cage },
  { key: 'heart', when: l => l.core, by: 'dead', build: heart },
  { key: 'eye', by: 'dead', build: eye },
  { key: 'legs', build: legs },
  { key: 'shoulders', by: 'core', build: shoulders },
  { key: 'gun', build: gun },
  { key: 'fist', build: fist },
];
/** The levels a runner is drawn at: far, near and close. */
export const LODS = [0, 1, 3];
const levelOf = (lod: number) => (lod > 2 ? 2 : Math.min(lod, 1));

/** The state a part is built in: what does not change it is left out, so that it is built once. */
const stateOf = (p: Part, l: DreadLook, q: number): State => ({
  q,
  core: l.core && (p.by === 'core' || p.by === 'both' || !!p.when?.({ ...l, core: true })),
  dead: l.dead && (p.by === 'dead' || p.by === 'both'),
});

type Pieces = [j: number, key: string, v: number[]][];
const built = new Map<string, Pieces>();
const pieces = (p: Part, l: DreadLook, q: number): Pieces => {
  const s = stateOf(p, l, q);
  const key = `dread ${p.key} ${+s.core}${+s.dead} ${q}`;
  let had = built.get(key);
  if (!had) {
    const on = new Map<number, number[]>();
    const list = (j: number) => {
      let v = on.get(j);
      if (!v) {
        on.set(j, (v = []));
      }
      return v;
    };
    p.build({ ...s, on: list });
    had = [...on].map(([j, v]) => {
      const [x, y, z] = JOINTS[j].at;
      return [j, `${key} ${j}`, shifted(v, [-x, -y, -z])];
    });
    built.set(key, had);
  }
  return had;
};

/** A ram's sleeve or its rod along -z, `r` its half width, `full` the ram's length as it stands: the rod slides up the sleeve. */
const ram = (q: number, r: number, full: number, rod: boolean): number[] => {
  const key = `dread ram ${q} ${r} ${full} ${rod}`;
  let had = built.get(key);
  if (!had) {
    const v: number[] = [];
    const s = { q, core: false, dead: false };
    const k = rod ? r * 0.6 : r;
    const long = full * (rod ? 0.55 : 0.62);
    // Built where the paint has no burn: its colours are its own.
    const sleeve = [
      [k * 0.8, -0.02],
      [k, 0.02],
      [k, long - 0.09],
      [k * 1.2, long - 0.08],
      [k * 1.2, long],
      [k * 0.7, long],
    ] as const;
    drum(
      v,
      [0, 0, 0],
      [0, 0, -1],
      rod || !q
        ? [
            [k, 0],
            [k, long],
          ]
        : sleeve,
      [4, 6, 9][q],
      metal(rod ? STEEL : GUNMETAL, s, true),
      [0, +!rod],
    );
    if (q > 1) {
      // The eye it turns on.
      drum(
        v,
        [-k * 1.3, 0, 0],
        [1, 0, 0],
        [
          [r * 1.15, 0],
          [r * 1.15, k * 2.6],
        ],
        [4, 6, 8][q],
        metal(STEEL, s, true),
      );
    }
    built.set(key, (had = [[0, key, v]]));
  }
  return had[0][2];
};
/** The turn that carries -z onto the way from `a` to `b`. */
const toward = (a: Vec3, b: Vec3, side: Vec3): Quat => {
  const f = unit(sub(b, a));
  const r = unit(sub(side, f.map(v => v * dot(side, f)) as Vec3));
  return quatOf([r, cross(r, f), f]);
};
const left = ([x, y, z]: Vec3): Vec3 => [-x, y, z];
const RODS = RAMS.map(m => ({ ...m, full: Math.hypot(...sub(m.to, m.from)) })).flatMap(m =>
  m.both ? [m, { ...m, a: m.a + 3, b: m.b + 3, from: left(m.from), to: left(m.to) }] : [m],
);

/** Their names in the store. */
const ramKey = (q: number, r: number, full: number, rod: boolean) =>
  `dread ${rod ? 'rod' : 'sleeve'} ${q} ${r} ${full}`;
const tornKey = (plate: number, q: number) => `dread torn ${plate} ${q}`;

/** Draws it in the look `told` on the runner `d`, facing `yaw`, in the pose it was given or as it stands. */
export const drawDread = (d: Dress, told: DreadLook, yaw: number): void => {
  const q = levelOf(d.lod);
  const { x, y, z } = d.r.p;
  // Pinned (setDread()), as its acts have it, or as it stands.
  const on = poseOf() ? undefined : d.r.machine;
  const l = on?.look ?? told;
  const pose = poseOf() ?? on?.pose ?? standing(l.open);
  const s = solveDread(pose, [x, y, z], yaw);
  drawn.at = s;
  for (const p of PARTS) {
    if (!p.when || p.when(l)) {
      for (const [j, key, v] of pieces(p, l, q)) {
        // The coat takes the armour's fine wear (Draw.w).
        d.rigid(key, s.pos[j], s.rot[j], (o, at, r) => placeHunterPart(o, v, at, r), 1, true);
      }
    }
  }
  // Its front plates off it, where the pose has them.
  for (const { plate, at, rot } of pose.shed ?? []) {
    d.rigid(
      tornKey(plate, q),
      at,
      rot,
      (o, p, r) => placeHunterPart(o, torn(plate, q), p, r),
      1,
      true,
    );
  }
  const side = turn(s.rot[0], [1, 0, 0]);
  for (const { a, from, b, to, r, full } of RODS) {
    const [p, e] = [carried(s, a, from), carried(s, b, to)];
    d.rigid(ramKey(q, r, full, false), p, toward(p, e, side), (o, at, t) =>
      placeHunterPart(o, ram(q, r, full, false), at, t),
    );
    d.rigid(ramKey(q, r, full, true), e, toward(e, p, side), (o, at, t) =>
      placeHunterPart(o, ram(q, r, full, true), at, t),
    );
  }
};

const ALL: readonly DreadLook[] = [
  { open: false, core: false, dead: false },
  { open: true, core: false, dead: false },
  { open: true, core: true, dead: false },
  { open: false, core: true, dead: true },
];
/** Builds every piece of every look, a part and a level at a time, into the store too: to run behind the loading screen. */
export const dreadSteps = (): (() => void)[] =>
  LODS.map(levelOf).flatMap(q => [
    ...ALL.flatMap(l =>
      PARTS.filter(p => !p.when || p.when(l)).map(p => () => {
        for (const [, key, v] of pieces(p, l, q)) {
          mesh(key, o => placeHunterPart(o, v, ORIGIN, ID));
        }
      }),
    ),
    ...FRONT.map(
      (_, i) => () => void mesh(tornKey(i, q), o => placeHunterPart(o, torn(i, q), ORIGIN, ID)),
    ),
    () =>
      RODS.forEach(({ r, full }) =>
        [true, false].forEach(rod =>
          mesh(ramKey(q, r, full, rod), o => placeHunterPart(o, ram(q, r, full, rod), ORIGIN, ID)),
        ),
      ),
  ]);

const loose = new Map<string, number[]>();
/** The front plate `i` (data/hull.ts FRONT) torn off, round its own middle, at the level `q` (0 far, 1 near, 2 close); tornAt() is where it was. */
export const torn = (i: number, q: number): number[] => {
  const key = `${i} ${q}`;
  let v = loose.get(key);
  if (!v) {
    v = [];
    breast({ q, core: true, dead: true, on: () => [] }, i, v, true);
    const [x, y, z] = tornAt(i);
    loose.set(key, shifted(v, [-x, -y, -z]));
  }
  return v;
};
/** The middle of the front plate `i` as it stands, on the hull. */
export const tornAt = (i: number): Vec3 => TORN[i];
const TORN: readonly Vec3[] = [
  [0.4, 2.72, -0.86],
  [-0.4, 2.72, -0.86],
  [0, 2.28, -0.9],
];

/** Vertices of each piece in the look `l` at the level `q`. */
export const counted = (l: DreadLook, q: number): [key: string, n: number][] => [
  ...PARTS.filter(p => !p.when || p.when(l)).map((p): [string, number] => [
    p.key,
    pieces(p, l, q).reduce((n, [, , v]) => n + v.length / STRIDE, 0),
  ]),
  [
    'rams',
    RODS.reduce(
      (n, { r, full }) =>
        n + (ram(q, r, full, true).length + ram(q, r, full, false).length) / STRIDE,
      0,
    ),
  ],
];
