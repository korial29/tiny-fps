// The chief's bare face (data/chief.ts) over the marine's: his colours and traits, then what no other face has, laid just off
// its skin and moved by its expressions as it is (face/features.ts shift()): the scar, the dead eye behind still lids, the lines of
// his age, his white brows. Far, where the skin has no expressions, flat marks for the same.
import { TRAITS, KIND, iris, lid, lipLine, shift, white, socket } from '../../face/features';
import { clamp } from '../../../shared/maths/clamp';
import { HAIR_ROOT, HAIR_SPAN, STRIDE, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import type { Quat } from '../../rig';
import { REST_AT } from '../../dictator/wear';
import { JOINT as J } from '../../rig';
import { quad } from '../../shape/emit';
import { blend } from '../../shape/vec';
import { REGION, browAt, onHead, palette, section } from '../../skin/head';
import * as region from '../../skin/head';
import { JAW_TURN } from '../../skin/data/lips';
import { onJaw } from '../../skin/lips';
import { room } from '../../verts';
import type { Out } from '../../verts';
import { BROWS, DEAD, HEAD, LINES, SCAR, TRAIT } from '../data/chief';

/** His skin, hair and eyes over the palette `c`, and his traits on the face's weights `w`. */
export const own = (c: number[][], w: Float32Array): void => {
  const mine = palette(HEAD.skin, HEAD.hair, HEAD.iris, true, HEAD.skin, HEAD.beard);
  for (const k of [
    ...[REGION.FLESH, REGION.HAIR, region.WHITE, region.IRIS, region.LIP, region.SHADE],
    ...[region.STUBBLE, region.LINE, region.PUPIL, region.LASH, region.BLUSH, region.INNER],
  ]) {
    c[k] = mine[k];
  }
  // His hair is a piece of its own (hair.ts), root and all: under it and at its edge the scalp is skin.
  c[REGION.HAIR] = HEAD.skin;
  c[region.BROW] = HEAD.brow;
  c[region.LASH] = blend(HEAD.skin, [0.05, 0.04, 0.04], 0.75);
  for (const [ch, k] of TRAIT) {
    w[ch] = k;
  }
};

/** A vertex laid on the face: at rest under his traits, and what each expression moves it by. */
interface Spot {
  p: Vec3;
  n: Vec3;
  rgb: number[];
  layer: number;
  /** [channel, x, y, z] each. */
  d: number[][];
}
const known = new Map<string, number>();
const surf = (x: number, y: number): number => {
  const k = `${Math.abs(x).toFixed(5)},${y.toFixed(5)}`;
  let z = known.get(k);
  if (z === undefined) {
    known.set(k, (z = onHead(Math.abs(x), y)));
  }
  return z;
};
/** The far head's front, a plain egg (skin/shape/face.ts marks()). */
const egg = (x: number, y: number): number => {
  const [rx, zf] = section(y);
  const e = 1.9 + 0.45 * clamp((y - 1.59) / 0.07);
  return -zf * (1 - Math.min(Math.abs(x) / rx, 0.99) ** e) ** (1 / e);
};

/** The place `p` of a face's vertex of the kind `kind`, under his traits, with what moves it from the channel `from` on. */
const spot = (p: Vec3, n: Vec3, rgb: number[], kind: number, layer = -1, from = 0): Spot => {
  const q: Vec3 = [...p];
  for (const [ch, k] of TRAIT) {
    // His own lids and his hair are not the living ones'.
    const by =
      kind === KIND.HEAD || kind === KIND.WHITE
        ? shift(ch, p, kind, [0, 0, 0], n, surf)
        : undefined;
    by?.forEach((v, i) => (q[i] += v * k));
  }
  const d: number[][] = [];
  if (kind === KIND.HEAD) {
    // The feet of the lines round his mouth go down with the jaw, as the skin there does (skin/shape/head.ts).
    const ax = Math.abs(p[0]);
    const uv = [JAW_TURN * onJaw(ax, p[1] - lipLine(ax)), 0, 0];
    for (let ch = from; ch < TRAITS; ch++) {
      const by = shift(ch, p, kind, uv, n, surf);
      if (by && Math.hypot(...by) > 2e-5) {
        d.push([ch, ...by]);
      }
    }
  }
  return { p: q, n, rgb, layer, d };
};
/** On the skin at x, y, `off` proud of it. */
const laid = (x: number, y: number, off: number, rgb: number[], far: boolean, layer = -1): Spot => {
  const z = far ? egg : surf;
  const e = 0.0015;
  const n = unit([
    (z(x + e, y) - z(x - e, y)) / (2 * e),
    (z(x, y + e) - z(x, y - e)) / (2 * e),
    -1,
  ]);
  const p: Vec3 = [x + n[0] * off, y + n[1] * off, z(x, y) + n[2] * off];
  return spot(p, n, rgb, far ? KIND.MARK : KIND.HEAD, layer);
};

/** The cells of a grid of spots into `o`, those `skip` says left out. */
const weave = (o: Spot[], g: Spot[][], skip?: (i: number, j: number) => boolean) => {
  for (let i = 0; i + 1 < g.length; i++) {
    for (let j = 0; j + 1 < g[i].length; j++) {
      if (skip?.(i, j)) {
        continue;
      }
      const c = [g[i][j], g[i][j + 1], g[i + 1][j + 1], g[i + 1][j]];
      // A corner shared, at a disc's middle or a ribbon's point, leaves one triangle.
      const same = c.findIndex((q, k) => Math.hypot(...sub(q.p, c[(k + 1) % 4].p)) < 1e-7);
      const at = same < 0 ? 0 : same;
      const from = o.length;
      const r = [0, 1, 2, 3].map(k => c[(k + at + 1) % 4]);
      quad(
        r.map(s => s.p),
        () => [0, 0, -1],
        k => o.push(r[k]),
      );
      if (same >= 0) {
        o.length = from + 3;
      }
    }
  }
};

/** `n` + 1 points along a path of any numbers, smooth through its own. */
const smooth = (path: readonly (readonly number[])[], n: number): number[][] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const s = (i / n) * (path.length - 1);
    const k = Math.min(Math.floor(s), path.length - 2);
    const f = s - k;
    const at = (j: number) => path[clamp(j, 0, path.length - 1)];
    const [a, b, c, d] = [at(k - 1), at(k), at(k + 1), at(k + 2)];
    return b.map(
      (v, r) =>
        v +
        0.5 *
          f *
          (c[r] -
            a[r] +
            f * (2 * a[r] - 5 * v + 4 * c[r] - d[r] + f * (3 * (v - c[r]) + d[r] - a[r]))),
    );
  });
/** The scar's x and half-width at the height `y`. */
const trail = smooth(SCAR.path, 60);
const scarAt = (y: number): number[] =>
  trail.reduce((a, b) => (Math.abs(b[1] - y) < Math.abs(a[1] - y) ? b : a));

const scar = (o: Spot[], lod: number) => {
  const far = !lod;
  const lift = far ? 0.0045 : lod < 3 ? 0.0009 : 0.0004;
  const path = smooth(SCAR.path, far ? 9 : 14);
  const wide = far ? 1.3 : 1;
  const g = path.map(([x, y, w], i) => {
    const [a, b] = [path[Math.max(i - 1, 0)], path[Math.min(i + 1, path.length - 1)]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [cx, cy] = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    // Never a ruled line.
    const wob = lod ? 0.0004 * Math.sin(i * 2.1) + 0.0003 * Math.sin(i * 4.7 + 1) : 0;
    return SCAR.across.map(([k, off, t]) =>
      laid(
        x + (k * w * wide + wob) * cx,
        y + (k * w * wide + wob) * cy,
        off + lift,
        t < 0 ? HEAD.over : blend(SCAR.edge, SCAR.pale, t),
        far,
      ),
    );
  });
  // Lit nearly as one, over the ridges it crosses: it is the paleness that tells it.
  for (const q of g.flat()) {
    q.n = unit([q.n[0] * 0.5, q.n[1] * 0.4, q.n[2]]);
  }
  weave(o, g, i => !far && socket(Math.abs(path[i][0]), (path[i][1] + path[i + 1][1]) / 2) > 0.55);
};

/** The dead eye on his left: a milky ball before the living one's place, a ghost of an iris on it, and lids that never move. */
const eye = (o: Spot[], lod: number) => {
  if (!lod) {
    const [x, y] = [-0.0325, 1.689];
    weave(
      o,
      [-1, 1].map(j =>
        [-1, 1].map(i => laid(x + 0.0135 * i, y + 0.0065 * j, 0.0048, DEAD.milk, true)),
      ),
    );
    return;
  }
  const flip = ([x, y, z]: number[], dz: number): Vec3 => [-x, y, z - dz];
  const n = lod > 2 ? 12 : 8;
  const up = (p: Vec3): Vec3 => unit([(p[0] + 0.032) * 20, Math.abs(p[1] - 1.6895) * 12, -1]);
  const put = (p: Vec3, rgb: number[], kind: number = KIND.WHITE) => spot(p, up(p), rgb, kind);
  const disc = (
    at: (r: number, a: number) => number[],
    R: number[],
    dz: number,
    dye: (r: number) => number[],
  ) =>
    weave(
      o,
      R.map(r =>
        Array.from({ length: n + 1 }, (_, i) =>
          put(flip(at(r, (i / n) * Math.PI * 2), dz), dye(r)),
        ),
      ),
    );
  disc(white, [0, 0.75, 1], DEAD.proud, r => blend(DEAD.milk, DEAD.rim, r ** 5 * 0.8));
  disc(
    (r, a) => iris(r, a),
    [0, 0.35, 0.8, 1],
    DEAD.proud,
    r => blend(DEAD.ghost, DEAD.milk, r < 0.5 ? 0.75 : r < 0.9 ? 0.25 : 1),
  );
  const S = lod > 2 ? [0, 0.45, 0.9, 1] : [0, 0.6, 1];
  const cols = lod > 2 ? 11 : 7;
  for (const upper of [true, false]) {
    weave(
      o,
      S.map(s =>
        Array.from({ length: cols }, (_, i) => {
          const t = (2 * i) / (cols - 1) - 1;
          const p = flip(
            lid(upper, t, s, DEAD.shut[+!upper], surf),
            0.0002 + (DEAD.lid - 0.0002) * clamp(s * 2.5),
          );
          const [x, , w] = scarAt(p[1]);
          const k = Math.abs(p[0] - x) / w;
          const skin = blend(HEAD.over, s === 1 ? DEAD.rim : SCAR.edge, s === 1 ? 0.8 : 0.08);
          return put(
            p,
            k < 0.7 ? SCAR.pale : k < 1.5 ? blend(SCAR.edge, HEAD.over, 0.4) : skin,
            KIND.LID_U,
          );
        }),
      ),
    );
  }
};

const lines = (o: Spot[], lod: number) => {
  for (const { at, w, k, both } of LINES) {
    const path = smooth(at, at.length > 3 ? at.length + (lod > 2 ? 1 : 0) : 2);
    for (const m of both ? [1, -1] : [1]) {
      const g = path.map(([x, y], i) => {
        const [a, b] = [path[Math.max(i - 1, 0)], path[Math.min(i + 1, path.length - 1)]];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const [cx, cy] = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
        const thin = Math.sin((Math.PI * (i + 0.35)) / (path.length - 0.3)) ** 0.5;
        return [-1, 0, 1].map(e =>
          laid(
            m * (x + e * w * cx),
            y + e * w * cy,
            lod > 2 ? 0.0004 : 0.0009,
            e ? HEAD.over : HEAD.over.map(c => c * (1 - k * thin)),
            false,
          ),
        );
      });
      weave(o, g);
    }
  }
};

const brows = (o: Spot[], lod: number) => {
  for (const m of [1, -1]) {
    const n = lod ? BROWS.cols : 3;
    const g = Array.from({ length: n + 1 }, (_, i) => {
      const x = 0.0085 + (0.052 - 0.0085) * (i / n);
      const [y, h] = browAt(x);
      const tuft = lod > 2 ? 0.0006 * Math.sin(i * 2.4 + m) : 0;
      const half = Math.max(h, 0.0012) * BROWS.tall;
      return [-1, 0, 1].map(e =>
        laid(
          m * x,
          y + e * half + tuft,
          e ? (lod ? 0.0001 : 0.0035) : BROWS.thick * (lod ? 1 : 2) + tuft,
          e < 0 ? blend(HEAD.brow, HEAD.groove, 0.5) : HEAD.brow,
          !lod,
          lod ? HAIR_ROOT - HAIR_SPAN * (0.1 + 0.6 * (i / n)) : -1,
        ),
      );
    });
    // Bare where the scar crosses it.
    weave(o, g, i => {
      const [p, q] = [g[i][1].p, g[i + 1][1].p];
      const [x, , w] = scarAt((p[1] + q[1]) / 2);
      return m < 0 && Math.abs((p[0] + q[0]) / 2 - x) < w * 1.35;
    });
  }
};

/** What his face has of its own; his lines are too fine to be seen far. */
const PIECES = [brows, scar, eye, lines];
const made = new Map<string, Spot[]>();
/** The piece `i` of his face at `lod`: its spots, three a triangle, made the first time. */
const pieceOf = (lod: number, i: number): Spot[] => {
  const key = `${lod} ${i}`;
  let o = made.get(key);
  if (!o) {
    made.set(key, (o = []));
    if (lod || PIECES[i] !== lines) {
      PIECES[i](o, lod);
    }
  }
  return o;
};
/** Each piece's making at `lod`, for the match's load. */
export const stepsOf = (lod: number) => PIECES.map((_, i) => () => void pieceOf(lod, i));
const whole = new Map<number, Spot[]>();
/** All of them at `lod`. */
export const spotsOf = (lod: number): Spot[] => {
  let o = whole.get(lod);
  if (!o) {
    whole.set(lod, (o = PIECES.flatMap((_, i) => pieceOf(lod, i))));
  }
  return o;
};

/** His face's own pieces into `out`, on the head at `at` turned by `q`, bent as its skin is by the expressions `w`. */
export const face = (out: Out, lod: number, at: Vec3, q: Quat, w: ArrayLike<number>): void => {
  const spots = spotsOf(lod);
  const [ox, oy, oz] = REST_AT[J.HEAD];
  const dst = room(out, spots.length * STRIDE);
  const [qx, qy, qz, qw] = q;
  let o = out.length;
  const put = (x: number, y: number, z: number, ax: number, ay: number, az: number) => {
    const tx = 2 * (qy * z - qz * y);
    const ty = 2 * (qz * x - qx * z);
    const tz = 2 * (qx * y - qy * x);
    dst[o++] = ax + x + qw * tx + qy * tz - qz * ty;
    dst[o++] = ay + y + qw * ty + qz * tx - qx * tz;
    dst[o++] = az + z + qw * tz + qx * ty - qy * tx;
  };
  for (const { p, n, rgb, layer, d } of spots) {
    let [x, y, z] = p;
    for (const e of d) {
      const k = w[e[0]];
      x += k * e[1];
      y += k * e[2];
      z += k * e[3];
    }
    put(x - ox, y - oy, z - oz, at[0], at[1], at[2]);
    put(n[0], n[1], n[2], 0, 0, 0);
    dst[o++] = rgb[0];
    dst[o++] = rgb[1];
    dst[o++] = layer;
    dst[o++] = rgb[2];
  }
  out.length = o;
};
