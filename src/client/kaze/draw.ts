// Kazehime drawn on a runner: pieces on her own joints (pose.ts), rigid or bent round one by the shader's
// bell (armor/bell/bend.ts, mode 7), by her look (state.ts); her shrines, whole; her blades.
import { STRIDE, cross, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { bendTo } from '../armor/bell/bend';
import type { Bend } from '../armor/bell/bend';
import { shifted } from '../dread/forge';
import { ID, ORIGIN, mesh } from '../render/store';
import type { Pieces } from '../render/store';
import { axis, mul, turn } from '../rig';
import type { Quat } from '../rig';
import { quatOf } from '../shape/vec';
import { placeHunterPart } from '../soldier/hunter';
import type { Dress } from '../soldier/types';
import { room } from '../verts';
import type { Out } from '../verts';
import type { Build, State } from './bench';
import { BLADES, blade } from './blade';
import { circle, gusts } from './circle';
import { BENT, GRASP, JOINT as J, JOINTS } from './data/joints';
import { FAN, FAN_FACE } from './data/shape';
import { STEP, TORN, hands, leaf } from './hands';
import { crown, locks, mane } from './hair';
import { head, neck } from './head';
import { ghosted } from './ghost';
import { panel, ribbons, sash, sleeve, trunk, under } from './robe';
import { SHRINES, shrine } from './shrine';
import { solveKaze, standing } from './pose';
import { drawn, poseOf } from './state';
import type { KazeLook } from './state';

/** A piece, and which of the states change it. */
interface Part {
  key: string;
  by?: 'torn' | 'dead' | 'both';
  /** Too fine for a shadow. */
  thin?: boolean;
  build: Build;
}
const PARTS: readonly Part[] = [
  { key: 'trunk', build: trunk },
  { key: 'sash', build: sash },
  { key: 'under', by: 'torn', build: under },
  ...[0, 1, 2, 3, 4, 5].map((n): Part => ({ key: `panel${n}`, by: 'both', build: panel(n) })),
  ...[0, 1].map((n): Part => ({ key: `sleeve${n}`, by: 'both', build: sleeve(n) })),
  { key: 'ribbons', by: 'torn', thin: true, build: ribbons },
  { key: 'hands', build: hands },
  { key: 'neck', build: neck },
  { key: 'head', by: 'both', build: head },
  { key: 'crown', build: crown },
  ...[0, 1, 2].map((n): Part => ({ key: `mane${n}`, by: 'torn', build: mane(n) })),
  { key: 'locks', by: 'torn', build: locks },
  { key: 'circle', by: 'torn', build: circle },
  { key: 'gusts', by: 'both', thin: true, build: gusts },
];
/** The levels a runner is drawn at: far, near and close. */
export const LODS = [0, 1, 3];
const levelOf = (lod: number) => (lod > 2 ? 2 : Math.min(lod, 1));
/** A spirit is seen no closer than near: what shows through her is no fine work. */
const fineOf = (l: KazeLook, q: number) => (l.spirit ? Math.min(q, 1) : q);

/** The state a part is built in: what does not change it is left out, so that it is built once. */
const stateOf = (p: Part, l: KazeLook, q: number): State => ({
  q,
  torn: l.torn && (p.by === 'torn' || p.by === 'both'),
  dead: l.dead && (p.by === 'dead' || p.by === 'both'),
});

/** How a joint bends what hangs round it: the frame whose +y runs back along its chain, and how far on each side it is spread. */
const FRAMES = new Map(
  BENT.flatMap(({ j, pts }) =>
    j.map((joint, i): [number, { q: Quat; back: Quat; a: number }] => {
      const y = unit(sub(pts[Math.max(0, i - 1)], pts[i + 1]));
      const x = unit(cross(y, Math.abs(y[2]) > 0.8 ? [1, 0, 0] : [0, 0, 1]));
      const z = cross(x, y);
      const q = quatOf([x, y, [-z[0], -z[1], -z[2]]]);
      const long = Math.min(
        ...[i - 1, i].filter(k => k >= 0).map(k => Math.hypot(...sub(pts[k + 1], pts[k]))),
      );
      return [joint, { q, back: [-q[0], -q[1], -q[2], q[3]], a: 0.32 * long }];
    }),
  ),
);
const WHOLE: Vec3 = [0, 0, 0];
const X: [number, number] = [-1e3, -999];
/** The bend of what hangs round the joint `j`, turned by `rot` from its rest. */
const bendOf = (j: number, rot: Quat | undefined): Bend => {
  const { back, a } = FRAMES.get(j)!;
  const [x, y, z, w] = rot ?? ID;
  const s = Math.hypot(x, y, z);
  return {
    axis: s > 1e-9 ? turn(back, [x / s, y / s, z / s]) : [1, 0, 0],
    angle: 2 * Math.atan2(s, w),
    ...{ side: 1, lag: WHOLE, hang: { y: [a, -a], x: X, tilt: 0, ride: 0 } },
  };
};

interface Piece {
  j: number;
  bent: boolean;
  key: string;
  v: number[];
}
const built = new Map<string, Piece[]>();
const pieces = (p: Part, l: KazeLook, level: number): Piece[] => {
  const q = fineOf(l, level);
  const s = stateOf(p, l, q);
  const key = `kaze ${p.key} ${+s.torn}${+s.dead}${+l.spirit} ${q}`;
  let had = built.get(key);
  if (!had) {
    if (l.spirit) {
      had = pieces(p, { ...l, spirit: false }, q).map(o => ({
        ...o,
        key: `${key} ${o.j}${+o.bent}`,
        v: ghosted(o.v, p.key),
      }));
    } else {
      const on = new Map<string, Piece>();
      p.build({
        ...s,
        on: (j, bent = false) => {
          const name = `${key} ${j}${+bent}`;
          let o = on.get(name);
          if (!o) {
            on.set(name, (o = { j, bent, key: name, v: [] }));
          }
          return o.v;
        },
      });
      had = [...on.values()].filter(o => o.v.length > 0);
      for (const o of had) {
        const [x, y, z] = JOINTS[o.j].at;
        shifted(o.v, [-x, -y, -z]);
        if (o.bent) {
          const v: number[] = [];
          placeHunterPart(v, o.v, ORIGIN, FRAMES.get(o.j)!.back);
          o.v = v;
        }
      }
    }
    built.set(key, had);
  }
  return had;
};

const tmp = new Float64Array(6);
/** `v` bent by `e`, turned by `q` and moved to `t`: what the shader's mode 7 does, for a runner drawn on the CPU. */
const placeBent = (out: Out, v: number[], t: Vec3, q: Quat, e: Bend) => {
  const a = room(out, v.length);
  let w = out.length;
  for (let i = 0; i < v.length; i += STRIDE) {
    bendTo(tmp, 0, v[i], v[i + 1], v[i + 2], v[i + 3], v[i + 4], v[i + 5], e);
    const p = turn(q, [tmp[0], tmp[1], tmp[2]]);
    const n = turn(q, [tmp[3], tmp[4], tmp[5]]);
    for (let k = 0; k < 3; k++) {
      a[w + k] = p[k] + t[k];
      a[w + 3 + k] = n[k];
    }
    for (let k = 6; k < STRIDE; k++) {
      a[w + k] = v[i + k];
    }
    w += STRIDE;
  }
  out.length = w;
};

/** A leaf's way of being torn, by its place in the fan and the hand: whole but in the eye. */
const wayOf = (l: KazeLook, i: number, left: boolean) =>
  l.torn && i > 0 && i < FAN.leaves - 1 ? (i * 5 + 3 * +left) % (TORN + 1) : 0;
const leafKey = (how: number, guard: boolean, spirit: boolean, q: number) =>
  `kaze leaf ${how}${+guard}${+spirit} ${q}`;
const leaves = new Map<string, number[]>();
const leafOf = (how: number, guard: boolean, spirit: boolean, q: number) => {
  const key = leafKey(how, guard, spirit, q);
  let v = leaves.get(key);
  if (!v) {
    const plain = leaf({ q, torn: how > 0, dead: false }, how, guard);
    leaves.set(key, (v = spirit ? ghosted(plain, 'fan') : plain));
  }
  return v;
};
/** A fan's frame at rest: across it, along it and the way it faces; the left's in a mirror. */
const FANS = [1, -1].map((s): Quat => {
  const y: Vec3 = [GRASP[0] * s, GRASP[1], GRASP[2]];
  const n: Vec3 = [FAN_FACE[0] * s, FAN_FACE[1], FAN_FACE[2]];
  const x = unit(cross(y, n));
  const z = cross(x, y);
  return quatOf([x, y, [-z[0], -z[1], -z[2]]]);
});

/** Draws her in the look `seen` on the runner `d`, facing `yaw`: in the pose she was given, as her fight has her (acts/), or at rest. */
export const drawKaze = (d: Dress, seen: KazeLook, yaw: number): void => {
  const on = poseOf() ? undefined : d.r.goddess;
  const l = on?.look ?? seen;
  const level = levelOf(d.lod);
  const { x, y, z } = d.r.p;
  const pose = poseOf() ?? on?.pose ?? standing();
  const s = solveKaze(pose, [x, y, z], yaw);
  drawn.at = s;
  const place = (v: number[]) => (o: Out, at: Vec3, r: Quat) => placeHunterPart(o, v, at, r);
  for (const p of PARTS) {
    for (const { j, bent, key, v } of pieces(p, l, level)) {
      if (!bent) {
        d.rigid(key, s.pos[j], s.rot[j], place(v), 1, false, p.thin);
        continue;
      }
      // Bent between what carries the joint and the joint.
      const q = mul(s.rot[JOINTS[j].parent], FRAMES.get(j)!.q);
      const e = bendOf(j, pose.rot[j]);
      if (d.gpu) {
        const m = mesh(key, o => placeHunterPart(o, v, ORIGIN, ID));
        d.gpu.push({ m, q, t: s.pos[j], k: 1, s: p.thin, e });
      } else {
        placeBent(d.out, v, s.pos[j], q, e);
      }
    }
  }
  const q = fineOf(l, level);
  [J.FAN_R, J.FAN_L].forEach((j, hand) => {
    const open = pose.fan?.[hand] ?? 1;
    const at = mul(s.rot[j], FANS[hand]);
    for (let i = 0; i < FAN.leaves; i++) {
      const guard = i === 0 || i === FAN.leaves - 1;
      const how = wayOf(l, i, hand > 0);
      const a = (i - (FAN.leaves - 1) / 2) * STEP * open;
      const turned = mul(at, axis([0, 0, 1], a));
      // One leaf over the next: shut, they stack.
      const off = turn(at, [0, 0, (i - (FAN.leaves - 1) / 2) * -0.0046]);
      const [px, py, pz] = s.pos[j];
      d.rigid(
        leafKey(how, guard, l.spirit, q),
        [px + off[0], py + off[1], pz + off[2]],
        turned,
        place(leafOf(how, guard, l.spirit, q)),
      );
    }
  });
};

const shrines = new Map<string, number[]>();
const shrineKey = (n: number, q: number) => `kaze shrine ${n} ${q}`;
const shrineAt = (n: number, q: number) => {
  const key = shrineKey(n, q);
  let v = shrines.get(key);
  if (!v) {
    shrines.set(key, (v = shrine(n, q)));
  }
  return v;
};
/** Draws a shrine in its look `n` (shrine.ts SHRINE) where the runner `d` stands, its open side to `yaw`. */
export const drawShrine = (d: Dress, n: number, yaw: number): void => {
  const q = levelOf(d.lod);
  const { x, y, z } = d.r.p;
  d.rigid(shrineKey(n, q), [x, y, z], axis([0, 1, 0], yaw), (o, at, r) =>
    placeHunterPart(o, shrineAt(n, q), at, r),
  );
};

const blades = new Map<string, number[]>();
const bladeKey = (kind: number, q: number) => `kaze blade ${kind} ${q}`;
const bladeAt = (kind: number, q: number) => {
  const key = bladeKey(kind, q);
  let v = blades.get(key);
  if (!v) {
    blades.set(key, (v = blade(kind, q)));
  }
  return v;
};
/** Lays a blade of `kind` (GALE; none for the wheel) at `at`, its foot's middle, running to `yaw`, `k` its size, into the frame's pieces. */
export const placeBlade = (
  list: Pieces,
  kind: number,
  at: Vec3,
  yaw: number,
  lod: number,
  k = 1,
): void => {
  const q = levelOf(lod);
  list.push({
    m: mesh(bladeKey(kind, q), o => placeHunterPart(o, bladeAt(kind, q), ORIGIN, ID)),
    q: axis([0, 1, 0], yaw),
    t: at,
    k,
    s: true,
  });
};

/** The numbers of a blade of `kind`, as placeBlade() lays it whole: for one a cover has cut (boss/kaze/blades.ts). */
export const bladeOf = (kind: number, lod: number): readonly number[] =>
  bladeAt(kind, levelOf(lod));

/** Lays a shrine in its look `n` at `at`, its open side to `yaw`, into the frame's pieces: what is left of one the room has no more. */
export const placeShrine = (list: Pieces, n: number, at: Vec3, yaw: number, lod: number): void => {
  const q = levelOf(lod);
  list.push({
    m: mesh(shrineKey(n, q), o => placeHunterPart(o, shrineAt(n, q), ORIGIN, ID)),
    q: axis([0, 1, 0], yaw),
    t: at,
    k: 1,
  });
};

/** Her looks whose pieces differ from one another's. */
const ALL: readonly KazeLook[] = [
  { spirit: false, torn: false, dead: false },
  { spirit: false, torn: true, dead: false },
  { spirit: false, torn: true, dead: true },
  { spirit: true, torn: false, dead: false },
];
/** Builds every piece of every look, a part and a level at a time, into the store too: to run behind the loading screen. */
export const kazeSteps = (): (() => void)[] => {
  const keep = (key: string, v: number[]) => void mesh(key, o => placeHunterPart(o, v, ORIGIN, ID));
  return LODS.map(levelOf).flatMap(q => [
    ...ALL.filter(l => fineOf(l, q) === q).flatMap(l =>
      PARTS.map(p => () => {
        for (const { key, v } of pieces(p, l, q)) {
          keep(key, v);
        }
      }),
    ),
    () => {
      for (const spirit of [false, true]) {
        for (const guard of [false, true]) {
          keep(leafKey(0, guard, spirit, q), leafOf(0, guard, spirit, q));
        }
      }
      for (let how = 1; how <= TORN; how++) {
        keep(leafKey(how, false, false, q), leafOf(how, false, false, q));
      }
      for (const kind of BLADES) {
        keep(bladeKey(kind, q), bladeAt(kind, q));
      }
    },
    ...Array.from({ length: SHRINES }, (_, n) => () => keep(shrineKey(n, q), shrineAt(n, q))),
  ]);
};

/** Vertices of each piece in the look `l` at the level `q`; a shrine's and a blade's. */
export const counted = (l: KazeLook, q: number): [key: string, n: number][] => [
  ...PARTS.map((p): [string, number] => [
    p.key,
    pieces(p, l, q).reduce((n, { v }) => n + v.length / STRIDE, 0),
  ]),
  [
    'fans',
    [0, 1].reduce(
      (n, hand) =>
        n +
        Array.from({ length: FAN.leaves }, (_, i) =>
          leafOf(wayOf(l, i, hand > 0), i === 0 || i === FAN.leaves - 1, l.spirit, fineOf(l, q)),
        ).reduce((t, v) => t + v.length / STRIDE, 0),
      0,
    ),
  ],
];
export const shrineCount = (n: number, q: number) => shrineAt(n, q).length / STRIDE;
export const bladeCount = (kind: number, q: number) => bladeAt(kind, q).length / STRIDE;
