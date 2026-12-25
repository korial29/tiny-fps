// The Jarl's pieces on his bones: each triangle whose three corners follow one joint goes with it as
// a rigid piece, kept on the GPU; one across a bend follows two, worked out each frame.
import { STRIDE, add, mix, sub } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINTS, slerp, turn } from '../rig';
import type { Quat } from '../rig';
import { room } from '../verts';
import type { Out } from '../verts';
import type { Net } from './field';
import { BIND, inverse } from './rest';

/** The two joints a point follows, and the second's share. */
export type Hold = [a: number, b: number, w: number];
/** A colour (r, g, b) and its layer (mesh.ts). */
export type Tint = [rgb: number[], layer: number];

/** The points across a bend: each in both its joints' own frames, and its colour; three indices a triangle. */
interface Soft {
  /** 12 floats a point: place and normal on the first joint, then on the second. */
  v: Float32Array;
  /** Its two joints. */
  j: Uint8Array;
  w: Float32Array;
  /** r, g, layer, b. */
  c: Float32Array;
  t: Uint32Array;
}
/** A stiff piece hung between two joints: it turns `w` of the way from the first to the second. */
export interface Hung {
  hold: Hold;
  /** What it turns about, in each joint's own frame, and how far that goes with the second. */
  pivot: [Vec3, Vec3];
  share: number;
  /** Its vertices from the pivot, in the frame between the two joints. */
  v: number[];
}
export interface Suit {
  hung: Hung[];
  /** By joint: the vertices that follow it, in its own frame. */
  rigid: [joint: number, vertices: number[]][];
  soft: Soft;
}

const BACK: Quat[] = BIND.rot.map(inverse);
/** The frame a hung piece is in, the joints at `pos` turned `rot`. */
export const hungAt = (
  { hold: [a, b, w], pivot, share }: Omit<Hung, 'v'>,
  pos: Vec3[],
  rot: Quat[],
): [Vec3, Quat] => [
  mix(add(pos[a], turn(rot[a], pivot[0])), add(pos[b], turn(rot[b], pivot[1])), share) as Vec3,
  slerp(rot[a], rot[b], w),
];
const local = (j: number, p: Vec3): Vec3 => turn(BACK[j], sub(p, BIND.pos[j]));

/** Gathers a suit: nets of flesh and solids, each on its bones. */
export const tailor = () => {
  const rigid = new Map<number, number[]>();
  const hung: Hung[] = [];
  const [v, js, ws, c, t]: number[][] = [[], [], [], [], []];
  const on = (j: number) => {
    let o = rigid.get(j);
    if (!o) {
      rigid.set(j, (o = []));
    }
    return o;
  };
  const put = (j: number, p: Vec3, n: Vec3, rgb: ArrayLike<number>, l: number) =>
    on(j).push(...local(j, p), ...turn(BACK[j], n), rgb[0], rgb[1], l, rgb[2]);
  /** The points across a bend so far, by their place, normal, hold and paint: one is posed once. */
  const known = new Map<string, number>();
  const bent = (p: Vec3, n: Vec3, [a, b, w]: Hold, rgb: ArrayLike<number>, l: number) => {
    const key = [...p, ...n, w, rgb[0], rgb[1], rgb[2]].map(x => Math.round(x * 5000)).join();
    const old = known.get(key);
    if (old !== undefined) {
      return old;
    }
    known.set(key, ws.length);
    v.push(...local(a, p), ...turn(BACK[a], n), ...local(b, p), ...turn(BACK[b], n));
    js.push(a, b);
    ws.push(w);
    c.push(rgb[0], rgb[1], l, rgb[2]);
    return ws.length - 1;
  };
  /** The one joint all of `h` follow, or -1. */
  const sole = (h: Hold[]) => {
    const [first, ...rest] = h.map(([a, b, w]) => (w <= 0 ? a : w >= 1 ? b : -1));
    return rest.every(j => j === first) ? first : -1;
  };
  return {
    /** The net `m`, each point held by `hold` and painted by `paint`; the triangles `skip` takes left out. */
    flesh: (
      m: Net,
      hold: (p: Vec3) => Hold,
      paint: (p: Vec3, n: Vec3) => Tint,
      skip?: (p: Vec3) => boolean,
    ) => {
      const holds = m.p.map(hold);
      const tints = m.p.map((p, i) => paint(p, m.n[i]));
      const gone = m.p.map(p => !!skip?.(p));
      const own = new Map<number, number>();
      for (let i = 0; i < m.t.length; i += 3) {
        const q = [m.t[i], m.t[i + 1], m.t[i + 2]];
        if (q.every(k => gone[k])) {
          continue;
        }
        const j = sole(q.map(k => holds[k]));
        for (const k of q) {
          const [rgb, l] = tints[k];
          if (j >= 0) {
            put(j, m.p[k], m.n[k], rgb, l);
          } else {
            let o = own.get(k);
            if (o === undefined) {
              own.set(k, (o = bent(m.p[k], m.n[k], holds[k], rgb, l)));
            }
            t.push(o);
          }
        }
      }
    },
    /** The vertices `s` (STRIDE each), as he is sculpted, whole on one hold: a joint's, or two's. */
    solid: (s: number[], h: number | Hold) => {
      const hold: Hold = typeof h === 'number' ? [h, h, 0] : h;
      const j = sole([hold]);
      for (let i = 0; i < s.length; i += STRIDE) {
        const [p, n] = [s.slice(i, i + 3), s.slice(i + 3, i + 6)] as [Vec3, Vec3];
        const rgb = [s[i + 6], s[i + 7], s[i + 9]];
        if (j >= 0) {
          put(j, p, n, rgb, s[i + 8]);
        } else {
          t.push(bent(p, n, hold, rgb, s[i + 8]));
        }
      }
    },
    /**
     * The vertices `s`, stiff between two joints: turned about `pivot` (their middle without), which goes with
     * the second joint by `share`.
     */
    hang: (s: number[], hold: Hold, pivot?: Vec3, share = hold[2]) => {
      const n = s.length / STRIDE;
      const at =
        pivot ??
        ([0, 1, 2].map(c => {
          let sum = 0;
          for (let i = c; i < s.length; i += STRIDE) {
            sum += s[i];
          }
          return sum / n;
        }) as Vec3);
      const h = { hold, pivot: [local(hold[0], at), local(hold[1], at)] as [Vec3, Vec3], share };
      const back = inverse(hungAt(h, BIND.pos, BIND.rot)[1]);
      const v: number[] = [];
      for (let i = 0; i < s.length; i += STRIDE) {
        v.push(...turn(back, sub([s[i], s[i + 1], s[i + 2]], at)));
        v.push(...turn(back, [s[i + 3], s[i + 4], s[i + 5]]), ...s.slice(i + 6, i + STRIDE));
      }
      hung.push({ ...h, v });
    },
    /** The vertices `s` already in the joint `j`'s own frame. */
    own: (s: number[], j: number) => {
      const o = on(j);
      for (const x of s) {
        o.push(x);
      }
    },
    /** The vertices `s`, each held by `hold` at its own place: cloth, a plate that gives. */
    cloth: (s: number[], hold: (p: Vec3) => Hold) => {
      for (let i = 0; i < s.length; i += 3 * STRIDE) {
        const at = [0, 1, 2].map(k => s.slice(i + k * STRIDE, i + (k + 1) * STRIDE));
        const h = at.map(q => hold(q.slice(0, 3) as Vec3));
        const j = sole(h);
        at.forEach((q, k) => {
          const [p, n] = [q.slice(0, 3), q.slice(3, 6)] as [Vec3, Vec3];
          const rgb = [q[6], q[7], q[9]];
          if (j >= 0) {
            put(j, p, n, rgb, q[8]);
          } else {
            t.push(bent(p, n, h[k], rgb, q[8]));
          }
        });
      }
    },
    done: (): Suit => ({
      hung,
      rigid: [...rigid].sort(([a], [b]) => a - b),
      soft: {
        v: Float32Array.from(v),
        j: Uint8Array.from(js),
        w: Float32Array.from(ws),
        c: Float32Array.from(c),
        t: Uint32Array.from(t),
      },
    }),
  };
};
export type Tailor = ReturnType<typeof tailor>;

/** The joints' turns as matrices, by rows, then their places: reused. */
const M = new Float64Array(12 * JOINTS);
let posed = new Float32Array(0);

/** Draws what bends of `soft` on the joints `pos` turned `rot`. */
export const bend = (out: Out, soft: Soft, pos: Vec3[], rot: Quat[]): void => {
  for (let j = 0; j < JOINTS; j++) {
    const [x, y, z, w] = rot[j];
    const o = 12 * j;
    M[o] = 1 - 2 * (y * y + z * z);
    M[o + 1] = 2 * (x * y - w * z);
    M[o + 2] = 2 * (x * z + w * y);
    M[o + 3] = 2 * (x * y + w * z);
    M[o + 4] = 1 - 2 * (x * x + z * z);
    M[o + 5] = 2 * (y * z - w * x);
    M[o + 6] = 2 * (x * z - w * y);
    M[o + 7] = 2 * (y * z + w * x);
    M[o + 8] = 1 - 2 * (x * x + y * y);
    [M[o + 9], M[o + 10], M[o + 11]] = pos[j];
  }
  const { v, j, w, c, t } = soft;
  const n = w.length;
  if (posed.length < 6 * n) {
    posed = new Float32Array(6 * n);
  }
  for (let i = 0; i < n; i++) {
    const [a, b, k, h] = [12 * j[2 * i], 12 * j[2 * i + 1], w[i], 1 - w[i]];
    const [e, o] = [12 * i, 6 * i];
    for (let r = 0; r < 3; r++) {
      const [p, q] = [a + 3 * r, b + 3 * r];
      posed[o + r] =
        h * (M[p] * v[e] + M[p + 1] * v[e + 1] + M[p + 2] * v[e + 2] + M[a + 9 + r]) +
        k * (M[q] * v[e + 6] + M[q + 1] * v[e + 7] + M[q + 2] * v[e + 8] + M[b + 9 + r]);
      posed[o + 3 + r] =
        h * (M[p] * v[e + 3] + M[p + 1] * v[e + 4] + M[p + 2] * v[e + 5]) +
        k * (M[q] * v[e + 9] + M[q + 1] * v[e + 10] + M[q + 2] * v[e + 11]);
    }
    const [x, y, z] = [posed[o + 3], posed[o + 4], posed[o + 5]];
    const l = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
    [posed[o + 3], posed[o + 4], posed[o + 5]] = [x * l, y * l, z * l];
  }
  const dst = room(out, t.length * STRIDE);
  let at = out.length;
  for (let i = 0; i < t.length; i++) {
    const [o, e] = [6 * t[i], 4 * t[i]];
    dst[at] = posed[o];
    dst[at + 1] = posed[o + 1];
    dst[at + 2] = posed[o + 2];
    dst[at + 3] = posed[o + 3];
    dst[at + 4] = posed[o + 4];
    dst[at + 5] = posed[o + 5];
    dst[at + 6] = c[e];
    dst[at + 7] = c[e + 1];
    dst[at + 8] = c[e + 2];
    dst[at + 9] = c[e + 3];
    at += STRIDE;
  }
  out.length = at;
};
