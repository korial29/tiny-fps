// The guard's cape and tabard (guards/data.ts Hung): a grid of cloth hung from a joint and let down a row
// at a time, streaming after him as he runs, put off every limb it would cross and laid on the floor.
// Worked out each frame from the solved skeleton alone, but for how he moved a moment before.
import { GILT, STRIDE, WOOL, WOOL_LINING, WOOL_SHADE, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, turn } from '../rig';
import type { Quat } from '../rig';
import type { Runner } from '../soldier/types';
import { room } from '../verts';
import type { Out } from '../verts';
import { REST_AT } from '../dictator/wear';
import { FLUNG, FOLLOW } from './data/cloth';
import type { Hung } from './data/cloth';
import { COLOR } from './data/look';
import { LAID } from './wool';

type Solved = { pos: Vec3[]; rot: Quat[] };

/** How he moves, as his cloth's top and its foot have it so far, and when. */
interface Stream {
  t: number;
  top: Vec3;
  foot: Vec3;
}
const streams = new WeakMap<Runner, Stream>();

/** His stream a frame on (once a frame, whatever is drawn of him). */
export const streamOf = (r: Runner): Stream => {
  const { p } = r;
  const now: Vec3 = p.down > 0 ? [0, 0, 0] : [p.vx, p.vy, p.vz];
  let s = streams.get(r);
  const dt = s ? r.t - s.t : Infinity;
  if (!s || dt < 0 || dt > 0.5) {
    streams.set(r, (s = { t: r.t, top: [...now], foot: [...now] }));
    return s;
  }
  const [a, b] = [1 - Math.exp(-dt / FOLLOW.top), 1 - Math.exp(-dt / FOLLOW.foot)];
  for (let i = 0; i < 3; i++) {
    s.top[i] += (now[i] - s.top[i]) * a;
    s.foot[i] += (now[i] - s.foot[i]) * b;
  }
  s.t = r.t;
  return s;
};

const FLIES: Pick<Stream, 'top' | 'foot'> = { top: [0, 0, 0], foot: [0, 0, 0] };
/** The stream of `H` on him: in his specials his cape stands off his back a little, and
 * as he turns round in his whirl both cloths do, trailing his turn (data/cloth.ts FLUNG). */
export const flying = (H: Hung, r: Runner): Pick<Stream, 'top' | 'foot'> => {
  const s = streamOf(r);
  const { w: own = 0, whirl = 0 } = r.bearing?.own ?? {};
  const w = Math.min(1, Math.max(whirl, H.way > 0 ? FLUNG.blow * own : 0));
  if (w < 0.01) {
    return s;
  }
  const { yaw } = r.p;
  const [c, n] = [Math.cos(yaw), Math.sin(yaw)];
  for (const [k, most] of [
    ['top', FLUNG.top],
    ['foot', FLUNG.foot],
  ] as const) {
    const [out, after] = [w * most * H.way, w * FLUNG.after * H.way * +(k === 'foot')];
    // It goes the way opposite to a speed: ahead of him for his cape; his turn takes his back to his right.
    FLIES[k][0] = s[k][0] - n * out + c * after;
    FLIES[k][1] = s[k][1] * (1 - w);
    FLIES[k][2] = s[k][2] - c * out - n * after;
  }
  return FLIES;
};

/** The grid's points and normals, from frame to frame. */
const [P, N] = [new Float64Array(1200), new Float64Array(1200)];

/** How light the cloth is at each point: darker in a fold's hollow. */
const S = new Float64Array(400).fill(1);
/** How far down the cloth each of its rows is, 0 to 1. */
const V = new Float64Array(32);
/** How far each point was put off along the cloth's back, less what lies on the floor. */
const E = new Float64Array(400);

/** The cells of `H` across and down at level `lod`. */
export const cellsAt = (H: Hung, lod: number): [number, number] =>
  H.cells.map(n => Math.max(3, Math.round(n * (lod > 2 ? 1 : lod ? 0.7 : 0.45)))) as [
    number,
    number,
  ];

/**
 * How much it hangs, by his trunk's way `down`: all of it while he is on his feet (a crouch leans his
 * chest by 56 degrees), and as he falls flat it goes with him.
 */
const hanging = (down: Vec3): number => Math.min(1, Math.max(0, (-down[1] - 0.12) / 0.3));

/** The way the cloth `H` lies away from the body posed as `s`: level while he is up, however he leans. */
export const away = (H: Hung, { rot }: Pick<Solved, 'rot'>): Vec3 => {
  const q = rot[H.joint];
  const b = turn(q, [0, 0, H.way]);
  return unit([b[0], b[1] * (1 - hanging(turn(q, [0, -1, 0]))), b[2]]);
};

/** The radii of the limbs of the cloth hung now, two each: a bent knee's more (`Hung.bent`). */
const R = new Float64Array(32);
const measure = ({ limbs, bent }: Hung, { pos }: Solved): void => {
  const bend = (j: number) => {
    const [h, k, f] = [pos[j - 1], pos[j], pos[j + 1]];
    const [a, b] = [
      unit([k[0] - h[0], k[1] - h[1], k[2] - h[2]]),
      unit([f[0] - k[0], f[1] - k[1], f[2] - k[2]]),
    ];
    return Math.min(1, 1 - (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
  };
  const more = (j: number) =>
    bent && (j === J.SHIN_R || j === J.SHIN_L) ? bent * Math.sqrt(bend(j)) : 0;
  limbs.forEach(([i, j, ra, rb], k) => {
    R[2 * k] = ra + more(i);
    R[2 * k + 1] = rb + more(j);
  });
};

/** The share of a limb's radius its round is followed to. */
const ROUND = 3 / Math.sqrt(10);

/**
 * How far along `b` (his back, or his front) the limbs of `H` reach at (x, y, z): the round of each, then
 * a slope down from its side as cloth over it would lie.
 */
const reach = (H: Hung, { pos }: Solved, b: Vec3, x: number, y: number, z: number): number => {
  let most = -Infinity;
  const on = x * b[0] + y * b[1] + z * b[2];
  const [qx, qy, qz] = [x - on * b[0], y - on * b[1], z - on * b[2]];
  for (let n = 0; n < H.limbs.length; n++) {
    const [i, j] = H.limbs[n];
    const [ra, rb] = [R[2 * n], R[2 * n + 1]];
    const [A, B] = [pos[i], pos[j]];
    const [ha, hb] = [
      A[0] * b[0] + A[1] * b[1] + A[2] * b[2],
      B[0] * b[0] + B[1] * b[1] + B[2] * b[2],
    ];
    const [ax, ay, az] = [A[0] - ha * b[0], A[1] - ha * b[1], A[2] - ha * b[2]];
    const [ex, ey, ez] = [B[0] - hb * b[0] - ax, B[1] - hb * b[1] - ay, B[2] - hb * b[2] - az];
    const l = ex * ex + ey * ey + ez * ez;
    const near = l > 1e-9 ? ((qx - ax) * ex + (qy - ay) * ey + (qz - az) * ez) / l : 0;
    // The nearest place on it as seen along `b`, and its two ends: one that points at the cloth.
    for (let k = 0; k < 3; k++) {
      const t = k ? k - 1 : Math.min(1, Math.max(0, near));
      const d = Math.hypot(qx - ax - ex * t, qy - ay - ey * t, qz - az - ez * t);
      const r = ra + (rb - ra) * t;
      // The round to where it falls as 3 in 1, then down at that: as far as that side lets it.
      const up = d < r * ROUND ? Math.sqrt(r * r - d * d) : 3 * (r * ROUND - d) + (r * ROUND) / 3;
      most = Math.max(most, ha + (hb - ha) * t + up);
    }
  }
  return most + FOLLOW.gap;
};

/**
 * The cloth drawn tight from its top edge to where a limb holds it off, not laid on it as on a shelf:
 * each point goes out along `b` to the line from the row `from`, its top, to every one under it, and to its neighbours'.
 */
const taut = (nu: number, nv: number, b: Vec3, from: number): void => {
  const row = nu + 1;
  for (let i = 0; i <= nu; i++) {
    for (let j = nv, slope = -Infinity; j > from; j--) {
      const k = j * row + i;
      const down = V[j] - V[from];
      slope = Math.max(slope, E[k] / down);
      const more = slope * down - E[k];
      E[k] += more;
      for (let c = 0; c < 3; c++) {
        P[k * 3 + c] += b[c] * more;
      }
    }
  }
  for (let j = from + 1; j <= nv; j++) {
    for (const way of [1, -1]) {
      for (let i = 1; i < nu; i++) {
        const k = j * row + (way > 0 ? i : nu - i);
        const more = (E[k - 1] + E[k + 1]) / 2 - E[k];
        if (more > 0) {
          E[k] += more;
          for (let c = 0; c < 3; c++) {
            P[k * 3 + c] += b[c] * more;
          }
        }
      }
    }
  }
};

/** The rows of the yoke of `H` drawn at `nv` cells down: all of them, or its first and its last far off. */
const yokeOf = ({ yoke }: Hung, nv: number) =>
  yoke && nv < 7 ? [yoke[0], yoke[yoke.length - 1]] : yoke;

/** How far down each row of `H` is, into V: its yoke's by their own lengths, the rest in even steps. The yoke's last row. */
const rows = (H: Hung, nv: number): number => {
  const yoke = yokeOf(H, nv);
  const last = yoke ? yoke.length - 1 : 0;
  V[0] = 0;
  for (let j = 1; j <= last; j++) {
    const [a, b] = [yoke![j - 1], yoke![j]];
    V[j] = V[j - 1] + Math.hypot(b[0] - a[0], b[2] - a[2]) / H.long;
  }
  for (let j = last + 1; j <= nv; j++) {
    V[j] = V[last] + ((1 - V[last]) * (j - last)) / (nv - last);
  }
  return last;
};

/** The places of the cloth `H` at `[across, down]` cells into `P`, on the skeleton `s`, its feet's floor at `floor`. */
export const hang = (
  H: Hung,
  s: Solved,
  { top, foot }: Pick<Stream, 'top' | 'foot'>,
  t: number,
  floor: number,
  [nu, nv]: readonly [number, number],
): Float64Array => {
  const [at, q, o] = [s.pos[H.joint], s.rot[H.joint], REST_AT[H.joint]];
  const b = away(H, s);
  measure(H, s);
  const [down, side] = [turn(q, [0, -1, 0]), turn(q, [1, 0, 0])];
  const g = hanging(down);
  // On his face, it sinks on him and on the floor at his sides.
  const lies = (1 - g) * Math.max(0, b[1]);
  const last = rows(H, nv);
  const step = (H.long * (1 - V[last])) / (nv - last);
  const yoke = yokeOf(H, nv);
  // How far each shoulder is from its place at rest on the chest: the yoke's ends go with it.
  const back = turn(q, [0, 0, H.way]);
  const moved =
    yoke &&
    [J.ARM_L, J.ARM_R].map(j => {
      const c = REST_AT[j];
      const a = turn(q, [c[0] - o[0], c[1] - o[1], c[2] - o[2]]);
      const m = a.map((v, k) => s.pos[j][k] - at[k] - v);
      // A little ahead alone: his back stays behind it. Past that, inwards, beside the plate that has left it.
      const ahead = Math.min(0, m[0] * back[0] + m[1] * back[1] + m[2] * back[2] + FOLLOW.ahead);
      const inner = Math.sign(c[0]) * ahead * FOLLOW.inwards;
      return m.map((v, k) => v - back[k] * ahead + side[k] * inner);
    });
  const pace = Math.min(1, Math.hypot(foot[0], foot[2]) / 6);
  const low = floor + FOLLOW.floor;
  const row = nu + 1;
  for (let i = 0; i <= nu; i++) {
    const u = (2 * i) / nu - 1;
    // Flat over his back, then in to his shoulders.
    const bow = H.yoke ? Math.abs(u) ** 2.6 : u * u;
    let [x, y, z] = [0, 0, 0];
    let k = 0;
    for (let j = 0; j <= last; j++) {
      const [up, half, middle, end] = yoke ? yoke[j] : [H.y, H.half, H.z, H.z - H.curl];
      const a = turn(q, [
        half * u - o[0],
        up - o[1],
        H.way * (middle + (end - middle) * bow) - o[2],
      ]);
      const m = moved?.[u > 0 ? 1 : 0];
      const w = u * u;
      [x, y, z] = [0, 1, 2].map(c => at[c] + a[c] + (m ? m[c] * w : 0));
      k = (j * row + i) * 3;
      [P[k], P[k + 1], P[k + 2]] = [x, y, z];
      E[j * row + i] = 0;
    }
    // Where it would be with nobody under it, along `b`.
    let free = x * b[0] + y * b[1] + z * b[2];
    for (let j = last + 1; j <= nv; j++) {
      const v = V[j];
      // The way down from here: his own as he lies, the ground's as he stands, and after him.
      let [dx, dy, dz] = [0, 0, 0];
      const wind = [0, 1, 2].map(c => -H.drag * (top[c] + (foot[c] - top[c]) * v));
      const l = Math.hypot(...wind);
      const w = l > FOLLOW.most ? FOLLOW.most / l : 1;
      dx = down[0] * (1 - g) + wind[0] * w;
      dy = down[1] * (1 - g) - g + wind[1] * w;
      dz = down[2] * (1 - g) + wind[2] * w;
      const spread = (H.flare * u) / H.long;
      const n = step / (Math.hypot(dx, dy, dz) || 1);
      let [nx, ny, nz] = [
        x + dx * n + side[0] * spread * step,
        y + dy * n + side[1] * spread * step,
        z + dz * n + side[2] * spread * step,
      ];
      free += (nx - x) * b[0] + (ny - y) * b[1] + (nz - z) * b[2];
      if (lies > 0.05) {
        const over = nx * b[0] + ny * b[1] + nz * b[2] - reach(H, s, b, nx, ny, nz);
        const sink =
          lies * Math.min(step * FOLLOW.sink, Math.max(0, Math.min(over, (ny - low) / b[1])));
        [nx, ny, nz] = [nx - b[0] * sink, ny - b[1] * sink, nz - b[2] * sink];
      }
      // Off his limbs, its length kept, then off them for good.
      for (let e = 0; e < 2; e++) {
        const need = reach(H, s, b, nx, ny, nz) - (nx * b[0] + ny * b[1] + nz * b[2]);
        if (need > 0) {
          [nx, ny, nz] = [nx + b[0] * need, ny + b[1] * need, nz + b[2] * need];
          if (!e) {
            const m = step / (Math.hypot(nx - x, ny - y, nz - z) || 1);
            [nx, ny, nz] = [x + (nx - x) * m, y + (ny - y) * m, z + (nz - z) * m];
          }
        }
      }
      E[j * row + i] = nx * b[0] + ny * b[1] + nz * b[2] - free;
      if (ny < low) {
        E[j * row + i] = Math.min(0, E[j * row + i]);
        // On the floor: what is left of the step goes along it, away from him.
        const left = Math.sqrt(Math.max(0, step * step - (y - low) ** 2));
        const [hx, hz] = [nx - x + b[0] * 0.02, nz - z + b[2] * 0.02];
        const m = Math.hypot(hx, hz);
        const f = m > 1e-6 && left > m ? left / m : 1;
        [nx, ny, nz] = [x + hx * f, low, z + hz * f];
      }
      [x, y, z] = [nx, ny, nz];
      k = (j * row + i) * 3;
      [P[k], P[k + 1], P[k + 2]] = [x, y, z];
    }
  }
  taut(nu, nv, b, last);
  for (let i = 0; i <= nu; i++) {
    const u = (2 * i) / nu - 1;
    for (let j = 1; j <= nv; j++) {
      const v = V[j];
      // The folds, always outwards, none at the ends of a yoke, which are under the plates; in a run they travel down it.
      const wave =
        0.5 + 0.5 * Math.sin(H.folds * Math.PI * u * 0.5 + 1.1 + 0.6 * Math.sin(3 * v + u));
      const flap =
        pace * H.flutter * (1 + Math.sin(11.3 * t - 7 * v + 2.1 * u) * Math.sin(4.7 * t + 1.7 * u));
      const out = v ** 0.7 * (H.deep * wave + flap) * (j > last ? 1 : 1 - u * u);
      const k = (j * row + i) * 3;
      P[k] += b[0] * out;
      P[k + 1] = Math.max(low, P[k + 1] + b[1] * out);
      P[k + 2] += b[2] * out;
      S[j * row + i] = 1 - FOLLOW.shade * (1 - wave) * v ** 0.4;
    }
  }
  return P;
};

/** How many vertices `H` has at `[across, down]` cells: both faces, and both of its hem. */
export const sewn = (H: Hung, [nu, nv]: readonly number[]): number =>
  12 * (nu * nv + (H.hem ? nu + 2 * nv : 0));

/** The cloth `H` on the runner `r` posed as `s`, into `out`: its face, and its lining under it. Its floor goes down with a body that sinks away, by `sink`. */
export const cloth = (out: Out, H: Hung, s: Solved, r: Runner, lod: number, sink = 0): void => {
  const [nu, nv] = cellsAt(H, lod);
  hang(H, s, flying(H, r), r.t, r.p.y - sink, [nu, nv]);
  const row = nu + 1;
  const b = away(H, s);
  const low = r.p.y - sink + FOLLOW.floor + 1e-4;
  for (let j = 0; j <= nv; j++) {
    for (let i = 0; i <= nu; i++) {
      const k = (j * row + i) * 3;
      const [l, m] = [k - (i ? 3 : 0), k + (i < nu ? 3 : 0)];
      const [d, e] = [k - (j ? row * 3 : 0), k + (j < nv ? row * 3 : 0)];
      const [ax, ay, az] = [P[m] - P[l], P[m + 1] - P[l + 1], P[m + 2] - P[l + 2]];
      const [cx, cy, cz] = [P[e] - P[d], P[e + 1] - P[d + 1], P[e + 2] - P[d + 2]];
      const [x, y, z] = [ay * cz - az * cy, az * cx - ax * cz, ax * cy - ay * cx];
      const n = (Math.sign(H.way) * -1) / (Math.hypot(x, y, z) || 1);
      [N[k], N[k + 1], N[k + 2]] = [x * n, y * n, z * n];
    }
  }
  const a = room(out, sewn(H, [nu, nv]) * STRIDE);
  let w = out.length;
  const put = (k: number, face: number) => {
    const c = face > 0 ? COLOR.purple : COLOR.lining;
    const under = face > 0 ? 0 : FOLLOW.thick;
    for (let e = 0; e < 3; e++) {
      a[w + e] = P[k + e] - b[e] * under;
      a[w + 3 + e] = N[k + e] * face;
    }
    // Laid on the floor, its face is over its lining, not beside it.
    a[w + 1] -= P[k + 1] < low ? under : 0;
    // Where it is on the cloth, for the shader's weave (laid() in wool.ts, written out): the layer has its shade.
    const i = (k / 3) % row;
    const v = V[(k / 3 - i) / row];
    const u = (2 * i) / nu - 1;
    const half = H.half + H.flare * v;
    a[w + 6] = c[0] * (1 + LAID * half * u);
    a[w + 7] = c[1] * (1 + LAID * H.long * (1 - v));
    a[w + 8] = (face > 0 ? WOOL : WOOL_LINING) + WOOL_SHADE * S[k / 3];
    a[w + 9] = c[2] * (1 + LAID * half * (1 - Math.abs(u)));
    w += STRIDE;
  };
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      const k = (j * row + i) * 3;
      const [q1, q2, q3] = [k + 3, k + row * 3 + 3, k + row * 3];
      // Wound to face away from him: the order turns with the side it hangs on.
      const [f, g] = H.way > 0 ? [q3, q1] : [q1, q3];
      for (const c of [k, f, q2, k, q2, g]) {
        put(c, 1);
      }
      for (const c of [k, q2, f, k, g, q2]) {
        put(c, -1);
      }
    }
  }
  if (H.hem) {
    // Its gold hem: a strip on each face along its two sides and its foot, from the edge in.
    const strip = (k: number, l: number, into: number) => {
      const [p, q] = [k, l].map(e => {
        const d = [0, 1, 2].map(c => P[e + into + c] - P[e + c]);
        const m = Math.min(0.5, H.hem / (Math.hypot(d[0], d[1], d[2]) || 1));
        return d.map((v, c) => P[e + c] + v * m);
      });
      const [r, t] = [k, l].map(e => [P[e], P[e + 1], P[e + 2]]);
      const u = [0, 1, 2].map(c => t[c] - r[c]);
      const v = [0, 1, 2].map(c => p[c] - r[c]);
      const x =
        (u[1] * v[2] - u[2] * v[1]) * N[k] +
        (u[2] * v[0] - u[0] * v[2]) * N[k + 1] +
        (u[0] * v[1] - u[1] * v[0]) * N[k + 2];
      for (const face of [1, -1]) {
        const lift = face > 0 ? FOLLOW.hem : -FOLLOW.thick - FOLLOW.hem;
        const order = x * face > 0 ? [r, t, q, r, q, p] : [r, q, t, r, p, q];
        for (const s of order) {
          for (let e = 0; e < 3; e++) {
            a[w + e] = s[e] + b[e] * lift;
            a[w + 3 + e] = N[k + e] * face;
          }
          [a[w + 6], a[w + 7], a[w + 8], a[w + 9]] = [
            ...COLOR.gold.slice(0, 2),
            GILT,
            COLOR.gold[2],
          ];
          w += STRIDE;
        }
      }
    };
    for (let j = 0; j < nv; j++) {
      const k = j * row * 3;
      strip(k, k + row * 3, 3);
      strip(k + nu * 3, k + (row + nu) * 3, -3);
    }
    for (let i = 0; i < nu; i++) {
      const k = (nv * row + i) * 3;
      strip(k, k + 3, -row * 3);
    }
  }
  out.length = w;
};
