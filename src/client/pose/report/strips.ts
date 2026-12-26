// How deep the strips and the tassets under the Hunter's belt go into his thighs over a move, as they
// are drawn near and close (the user, 2026-12-26: "the leather straps pass through the thighs").
// Each strip's faces are sampled closely, not its corners alone (a thigh comes through the middle of a
// face), against his posed skin raised by what is worn on it: the thigh net and the leg straps.
import { STRIDE, sub } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { hunterPose, hunterRig } from '../../hunter/animation';
import { stripSwing, stripTurns } from '../../hunter/strip';
import type { Hung as Kept } from '../../hunter/strip';
import type { HunterPiece } from '../../hunter/animation';
import { hunter } from '../../hunter/model';
import { HUNTER_REST } from '../../hunter/rest';
import { JOINT as J, turn } from '../../rig';
import type { Quat } from '../../rig';
import { signed, spheresOf } from './clearance';
import type { Patch } from './clearance';
import { replay } from './run';
import type { Options } from './run';

/** Where each strip hangs: its hinge and its turn, in the order of `pieces`. */
export type Hang = (pieces: HunterPiece[], pos: Vec3[], rot: Quat[]) => [Vec3, Quat][];

/** The strips as soldier() hangs them, from frame to frame at `fps`. */
export const drawn = (fps = 60): Hang => {
  let [kept, t]: [Kept | undefined, number] = [undefined, 0];
  return (pieces, pos, rot) => {
    const { strips: all, thighs } = hunterRig(1).skirt!;
    kept = stripTurns(all, thighs, rot, (t += 1 / fps), kept);
    return pieces.map(p => stripSwing(p.strip!, pos[J.PELVIS], rot[J.PELVIS], kept!));
  };
};

/** Samples along a strip face's side, and how far under a strip's hinge they start: the belt hides over it, metres. */
const [FINE, UNDER] = [4, 0.045];

/** The strips' samples from their hinges, of the pieces `strips`: every face cut in FINE each way. */
const samplesOf = (strips: HunterPiece[]) =>
  strips.map(({ vertices: v }) => {
    const out: Vec3[] = [];
    const seen = new Set<string>();
    for (let i = 0; i < v.length; i += 3 * STRIDE) {
      for (let a = 0; a <= FINE; a++) {
        for (let b = 0; b <= FINE - a; b++) {
          const w = [a / FINE, b / FINE, 1 - (a + b) / FINE];
          const p = [0, 1, 2].map(k =>
            w.reduce((s, x, n) => s + x * v[i + n * STRIDE + k], 0),
          ) as Vec3;
          const key = p.map(x => x.toFixed(4)).join();
          if (p[1] < -UNDER && !seen.has(key)) {
            seen.add(key);
            out.push(p);
          }
        }
      }
    }
    return out;
  });

/** His skin round the hips: each vertex at rest with its bones and share, raised by what is worn there. */
const hipsOf = () => {
  const parts = hunter(1);
  const v: number[] = [];
  const [a, b, w]: [number[], number[], number[]] = [[], [], []];
  const rig = hunterRig(1);
  const bones = [J.PELVIS, J.THIGH_L, J.THIGH_R] as number[];
  const skin = new Set<string>();
  const key = (p: ArrayLike<number>, i: number, o: ArrayLike<number> = [0, 0, 0]) =>
    [0, 1, 2].map(k => (p[i + k] + o[k]).toFixed(5)).join();
  const flesh = parts['Marine anatomy'];
  for (let i = 0; i < flesh.length; i += STRIDE) {
    skin.add(key(flesh, i));
  }
  const add = (
    from: ArrayLike<number>,
    o: ArrayLike<number>,
    [ja, jb]: [number, number],
    share?: Float32Array,
  ) => {
    for (let i = 0; i < from.length; i += 3 * STRIDE) {
      if ([0, 1, 2].every(n => skin.has(key(from, i + n * STRIDE, o)))) {
        for (let n = 0; n < 3; n++) {
          const at = i + n * STRIDE;
          v.push(from[at] + o[0], from[at + 1] + o[1], from[at + 2] + o[2]);
          v.push(from[at + 3], from[at + 4], from[at + 5]);
          a.push(ja);
          b.push(jb);
          w.push(share ? share[at / STRIDE] : 0);
        }
      }
    }
  };
  for (const band of rig.bands) {
    if (bones.includes(band.a) && !band.gilt) {
      add(band.vertices, [0, 0, 0], [band.a, band.b], band.w);
    }
  }
  for (const p of rig.pieces) {
    if (bones.includes(p.joint) && !p.strip) {
      add(p.vertices, HUNTER_REST[p.joint], [p.joint, p.joint]);
    }
  }
  const at = Float64Array.from(v);
  const patch: Patch = {
    verts: [],
    tris: Array.from(a, (_, i) => i),
    rimVerts: new Set(),
    rimEdges: new Set(),
  };
  // What is worn stands off the skin by its height alone: the most over each centimetre.
  const worn = new Map<number, number>();
  const spheres = spheresOf(at, patch);
  for (const side of [-1, 1]) {
    for (const name of ['Thigh net ', 'Leg straps ']) {
      const m = parts[name + side];
      const one = new Float64Array(at.length + 6);
      one.set(at);
      for (let i = 0; i < m.length; i += STRIDE) {
        if (m[i + 1] > 0.8) {
          one.set(m.slice(i, i + 3), at.length);
          const d = signed(one, at.length / 6, patch, spheres, { t: 0 });
          const row = Math.round(m[i + 1] * 100);
          for (const y of [row - 1, row, row + 1]) {
            worn.set(y, Math.max(worn.get(y) ?? 0, d));
          }
        }
      }
    }
  }
  const lift = a.map((ja, i) =>
    ja == J.PELVIS && b[i] == J.PELVIS ? 0 : (worn.get(Math.round(v[i * 6 + 1] * 100)) ?? 0),
  );
  const leg = a.map((ja, i) => (ja == J.PELVIS && w[i] < 0.02 ? 0 : 1));
  return { v: at, a, b, w, patch, lift, leg };
};

let made: ReturnType<typeof hipsOf> | undefined;

/** One frame's strips: each one's deepest, metres (0 clear), and its turn from hanging as modelled, radians. */
export interface Hung {
  i: number;
  deep: number[];
  turned: number[];
}

/** The strips over the move `o`, hung by `hang`, measured on every `every`th frame (their turns on all). */
export const strips = (o: Options, hang: Hang, every = 1): Hung[] => {
  const pieces = hunterRig(1)
    .pieces.filter(p => p.strip)
    .sort((x, y) => x.strip!.i - y.strip!.i);
  const samples = samplesOf(pieces);
  const hips = (made ??= hipsOf());
  const n = hips.a.length;
  const P = new Float64Array((n + 1) * 6);
  const out: Hung[] = [];
  replay(o, ({ i, p, s }) => {
    const pos = hunterPose(s.pos, s.rot, [p.x, p.y, p.z], p.yaw);
    const rot = s.rot as Quat[];
    const hung = hang(pieces, pos, rot);
    const back = [-rot[0][0], -rot[0][1], -rot[0][2], rot[0][3]] as Quat;
    const turned = hung.map(([, q], k) => {
      const d = turn(back, turn(q, [0, -1, 0]));
      const { axis } = pieces[k].strip!;
      return Math.atan2(d[0] * -axis[2] + d[2] * axis[0], -d[1]) * -1;
    });
    const frame: Hung = { i, deep: pieces.map(() => 0), turned };
    out.push(frame);
    if (i % every) {
      return;
    }
    for (let k = 0; k < n; k++) {
      const at = [hips.v[k * 6], hips.v[k * 6 + 1], hips.v[k * 6 + 2]] as Vec3;
      const normal = [hips.v[k * 6 + 3], hips.v[k * 6 + 4], hips.v[k * 6 + 5]] as Vec3;
      for (let c = 0; c < 6; c++) {
        P[k * 6 + c] = 0;
      }
      for (const [j, h] of [
        [hips.a[k], 1 - hips.w[k]],
        [hips.b[k], hips.w[k]],
      ]) {
        if (h) {
          const [x, m] = [turn(rot[j], sub(at, HUNTER_REST[j])), turn(rot[j], normal)];
          for (let c = 0; c < 3; c++) {
            P[k * 6 + c] += h * (x[c] + pos[j][c]);
            P[k * 6 + 3 + c] += h * m[c];
          }
        }
      }
    }
    const spheres = spheresOf(P, hips.patch);
    const last = { t: 0 };
    samples.forEach((list, k) => {
      const [at, q] = hung[k];
      for (const x of list) {
        const w = turn(q, x);
        P.set([at[0] + w[0], at[1] + w[1], at[2] + w[2]], n * 6);
        const d = signed(P, n, hips.patch, spheres, last);
        if (hips.leg[last.t]) {
          frame.deep[k] = Math.max(frame.deep[k], hips.lift[last.t] - d);
        }
      }
    });
  });
  return out;
};

/** What the strips did over a move: the deepest, metres, which strip and when, and the largest change of turn between two frames and its change (a shiver), radians. */
export const summary = (hung: Hung[]) => {
  const s = { deep: 0, strip: -1, frame: -1, step: 0, shiver: 0, most: 0 };
  hung.forEach((h, f) => {
    h.deep.forEach((d, k) => {
      if (d > s.deep) {
        [s.deep, s.strip, s.frame] = [d, k, h.i];
      }
      s.most = Math.max(s.most, h.turned[k]);
      if (f > 0) {
        const step = h.turned[k] - hung[f - 1].turned[k];
        s.step = Math.max(s.step, Math.abs(step));
        if (f > 1) {
          const was = hung[f - 1].turned[k] - hung[f - 2].turned[k];
          if (step * was < 0) {
            s.shiver = Math.max(s.shiver, Math.min(Math.abs(step), Math.abs(was)));
          }
        }
      }
    });
  });
  return s;
};
