// The laser rifle's stock against the body as it is drawn: how far the skin and the armour worn over
// it are from the stock over a reload, negative where they go into it.
import { JOINT as J, turn } from '../rig';
import type { solve } from '../rig';
import type { Vec3 } from '../mesh';
import { STRIDE, dot, sub } from '../mesh';
import { axes, grip } from '../gun/reload';
import { cell } from '../gun/ammo';
import { rifle } from '../gun/rifle';
import { RIFLE_RELOAD } from '../../shared/constants/guns';
import type { Choice, PlayerState } from '../../shared/types';
import { animate } from './animate';
import { soldier } from './draw';
import { DT, man } from './kit.setup';
import type { Runner } from './types';

/** The stock ends this far behind the grip (forward, metres): ahead of it is the hand's. */
const STOCK_END = -0.06;
/** A drawn triangle is sampled at most this far apart, metres. */
const STEP = 0.008;

/** The planes of the stock's faces in the gun's space (its normal, its distance): the body's tube behind the grip, which is convex. */
const planes = (() => {
  const v = rifle(1);
  const out: number[][] = [];
  for (let i = 0; i < v.length; i += 3 * STRIDE) {
    const [a, b, c] = [0, 1, 2].map(k => v.slice(i + k * STRIDE, i + k * STRIDE + 3) as Vec3);
    // The tube comes first in the model; it is whole once its end at the lens is passed.
    if (i > 0 && Math.max(-a[2], -b[2], -c[2]) > 0.5) {
      break;
    }
    if (Math.min(-a[2], -b[2], -c[2]) < STOCK_END) {
      const [p, q] = [sub(b, a), sub(c, a)];
      const n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
      const l = Math.hypot(...n) || 1;
      const m = n.map(x => x / l) as Vec3;
      // Outward: the model's own normal says which side.
      const s = Math.sign(dot(m, v.slice(i + 3, i + 6) as Vec3)) || 1;
      out.push([...m.map(x => x * s), s * dot(m, a)]);
    }
  }
  return [...out, [0, 0, -1, -STOCK_END]];
})();

/** The signed distance from a point of the gun's space to the stock: exact inside, at most the true one outside. */
export const toStock = (x: number, y: number, z: number): number => {
  let d = -Infinity;
  for (const p of planes) {
    d = Math.max(d, p[0] * x + p[1] * y + p[2] * z - p[3]);
  }
  return d;
};

/** The parts of him told apart, each by the bone nearest to it: from a joint to the next one or, past the wrist, along the fingers. */
const BONES: [string, number, number][] = [
  ['shoulder and upper arm', J.ARM_R, J.FOREARM_R],
  ['forearm', J.FOREARM_R, J.HAND_R],
  ['hand', J.HAND_R, J.HAND_R],
  ['chest', J.CLAVICLE_R, J.SPINE],
  ['chest', J.CLAVICLE_L, J.SPINE],
  ['shoulder and upper arm', J.CLAVICLE_R, J.ARM_R],
  ['head', J.NECK, J.HEAD],
  ['head', J.HEAD, J.HEAD],
  ['left arm', J.ARM_L, J.FOREARM_L],
  ['left arm', J.FOREARM_L, J.HAND_L],
  ['left hand', J.HAND_L, J.HAND_L],
];

/** The least signed distance of each part of him to the stock, metres. */
export type Gaps = Record<string, number>;

/** How far each part of the runner, drawn close as `helmets` and `armored` dress him, is from the stock he holds. */
export const gaps = (r: Runner, helmets = false, armored = true): Gaps => {
  const out: number[] = [];
  const s = soldier(out, r, [1, 0, 0], 3, helmets, armored)!;
  return gapsOf(out, s);
};

/** The same of the vertices `out` drawn on the solved skeleton `s`, the rifle and its cell among them: the own view's too. */
export const gapsOf = (out: number[], s: ReturnType<typeof solve>): Gaps => {
  const q = s.rot[J.HAND_R];
  const [at, ax] = [grip(s.pos[J.HAND_R], q, 3), axes(q, 3)];
  const into = (p: ArrayLike<number>, i = 0): Vec3 => {
    const d: Vec3 = [p[i] - at[0], p[i + 1] - at[1], p[i + 2] - at[2]];
    return [dot(d, ax[0]), dot(d, ax[1]), -dot(d, ax[2])];
  };
  const bones = BONES.map(([name, a, b]): [string, Vec3, Vec3] => {
    const end =
      a == b
        ? (s.pos[a].map((v, i) => v + turn(s.rot[a], [0, a == J.HEAD ? 0.2 : -0.18, 0])[i]) as Vec3)
        : s.pos[b];
    return [name, into(s.pos[a]), into(end)];
  });
  const part = (p: Vec3) => {
    let [best, name, along] = [Infinity, '', 0];
    for (const [n, a, b] of bones) {
      const [d, v] = [sub(b, a), sub(p, a)];
      const t = Math.min(Math.max(dot(v, d) / dot(d, d), 0), 1);
      const far = Math.hypot(...v.map((x, i) => x - t * d[i]));
      [best, name, along] = far < best ? [far, n, t] : [best, name, along];
    }
    return name == 'forearm' ? name + ' ' + Math.min(5, Math.floor((1 - along) * 10)) : name;
  };
  // The gun itself is drawn among the rest: its run of vertices is left out.
  const gun = rifle(1);
  const same = (i: number, j: number) =>
    into(out, i).every((v, k) => Math.abs(v - gun[j + k]) < 1e-4);
  let from = 0;
  while (
    from < out.length &&
    !(same(from, 0) && same(from + gun.length - STRIDE, gun.length - STRIDE))
  ) {
    from += STRIDE;
  }
  if (from >= out.length) {
    throw new Error('no rifle drawn in his hands');
  }
  // The cell is drawn just before it, in the well or in the left hand: told by its shape.
  const load = cell(1);
  const span = (v: ArrayLike<number>, i: number) =>
    Math.hypot(v[i] - v[i + STRIDE], v[i + 1] - v[i + STRIDE + 1], v[i + 2] - v[i + STRIDE + 2]);
  const start = from - load.length;
  const loaded = [0, 1, 4, 7].every(
    k => Math.abs(span(load, k * STRIDE) - span(out, start + k * STRIDE)) < 1e-4,
  );
  out.splice(loaded ? start : from, gun.length + (loaded ? load.length : 0));
  const least: Gaps = {};
  for (let i = 0; i < out.length; i += 3 * STRIDE) {
    const t = [0, 1, 2].map(k => into(out, i + k * STRIDE));
    const size = Math.max(...t.map((v, k) => Math.hypot(...sub(v, t[(k + 1) % 3]))));
    if (Math.min(...t.map(v => toStock(...v))) > size + 0.05) {
      continue;
    }
    const n = Math.max(1, Math.ceil(size / STEP));
    for (let a = 0; a <= n; a++) {
      for (let b = 0; a + b <= n; b++) {
        const p = [0, 1, 2].map(
          k => (t[0][k] * a + t[1][k] * b + t[2][k] * (n - a - b)) / n,
        ) as Vec3;
        const d = toStock(...p);
        if (d < 0.05) {
          const name = part(p);
          least[name] = Math.min(least[name] ?? Infinity, d);
        }
      }
    }
  }
  return least;
};

/** His rifle's reload, a tick a frame, in the state `o` and the `look` and `build` given: the aim before it, each tick of it, and the aim after. */
export const reloading = (
  o: Partial<PlayerState>,
  look: Choice,
  build: number,
  visit: (r: Runner, frame: number) => void,
) => {
  const book = new Map<number, Runner>();
  const [looks, builds] = [new Map([[1, look]]), new Map([[1, build]])];
  let z = -3;
  const step = (reload: number) => {
    z += (o.vz ?? 0) * DT;
    const p = man({ rifled: true, rifle: 60, clip: 5, ...o, z, reload });
    animate(book, [p], DT, undefined, undefined, undefined, builds, looks);
    return book.get(1)!;
  };
  for (let i = 0; i < 90; i++) {
    step(0);
  }
  visit(step(0), -1);
  for (let t = RIFLE_RELOAD; t >= 0; t--) {
    visit(step(t), RIFLE_RELOAD - t);
  }
  for (let i = 1; i <= 10; i++) {
    visit(step(0), RIFLE_RELOAD + i);
  }
};
