// The xeno's forearms in its own eyes (the user, 2026-12-30: "améliorer le rendu des bras du xeno"): its
// skin's forearm made again finer, with a muscle's belly, overlapping plates and long sinews worked
// into it. On the skin's own joints and weights, so the relief bends at the elbow and twists at the
// wrist with the arm (a rigid shell over it showed a rim at both ends). Its own view's alone, made
// once a skin; numbers in data/forearm.ts.
import { TAU } from '../../shared/physics';
import { clamp } from '../../shared/maths/clamp';
import { cross, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, SKELETON } from '../rig';
import { REGION } from '../skin/head';
import type { Skin } from '../skin/lofts';
import { bindOf } from '../skin/pose';
import { wet } from './data/common';
import { BANDS, BELLY, PLATES, PLATE_ROWS, SINEWS, SINEW_TONE, SPAN, TONES } from './data/forearm';

const ease = (x: number) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};

/**
 * How far the relief stands out of the skin `down` metres under the elbow and `a` round, and its tone
 * there, -1 a groove's to 1 a crest's.
 */
export const relief = (down: number, a: number): [out: number, tone: number] => {
  const shown = ease((down - SPAN.from) / SPAN.rise) * ease((SPAN.to - down) / SPAN.fall);
  const belly =
    BELLY.out *
    Math.exp(-(((down - BELLY.at) / BELLY.wide) ** 2)) *
    (BELLY.inside + (1 - BELLY.inside) * (0.5 + 0.5 * Math.cos(a)));
  const m = Math.cos(a - PLATES.turn);
  const back = ease((m - PLATES.from) / (PLATES.full - PLATES.from));
  // A plate rises to its edge, then falls onto the next one's root; its middle runs on to the hand.
  const u = clamp((down - PLATES.point * m - SPAN.from) / (SPAN.to - SPAN.from));
  const f = (u ** (1 / PLATES.crowd) * PLATES.n + 1e-6) % 1;
  const lip = 1 - PLATES.edge;
  const step = f < lip ? (f / lip) ** 0.7 : 1 - ease((f - lip) / PLATES.edge);
  return [shown * (belly + back * PLATES.out * step), shown * back * (2 * step - 1)];
};

/** A skin's arm round the elbow and down to the hand: its rings, the vertices of each in the same order round. */
interface Ring {
  down: number;
  at: number[];
}
/** The joints down the arm, whose blend at a vertex is one number: 1 the forearm's alone, 1.5 half the hand's. */
const chainOf = (right: boolean): number[] =>
  right ? [J.ARM_R, J.FOREARM_R, J.HAND_R] : [J.ARM_L, J.FOREARM_L, J.HAND_L];
const ringsOf = (s: Skin, right: boolean): Ring[] => {
  const fore = chainOf(right)[1];
  const y0 = bindOf(SKELETON.XENO)[fore][1];
  const rings = new Map<number, number[]>();
  for (let i = 0; i < s.w.length; i++) {
    if (s.j[2 * i] === fore || s.j[2 * i + 1] === fore) {
      const y = Math.round((y0 - s.v[i * 6 + 1]) * 1e4);
      const ring = rings.get(y);
      if (ring) {
        ring.push(i);
      } else {
        rings.set(y, [i]);
      }
    }
  }
  return [...rings]
    .filter(([, at]) => at.length > 8)
    .sort((a, b) => a[0] - b[0])
    .map(([down, at]) => ({ down: down / 1e4, at }));
};

const MADE = new WeakMap<Skin, Skin>();
/** The own skin `s` with its forearms' relief, made once a skin (at the renderer's warm-up, render/shots.ts). */
export const forearmed = (s: Skin): Skin => {
  let made = MADE.get(s);
  if (!made) {
    MADE.set(s, (made = make(s)));
  }
  return made;
};

const make = (s: Skin): Skin => {
  const n0 = s.w.length;
  /** The new vertices, after the skin's own: place and normal, joints, weight, light, tone. */
  const [v, j, w, o, g]: number[][] = [[], [], [], [], []];
  const tone: number[] = Array.from({ length: n0 }, () => 0);
  const gone = new Set<number>();
  const tris: number[] = [];
  const limbs: number[] = [];
  for (const right of [true, false]) {
    const chain = chainOf(right);
    const side = right ? 1 : -1;
    const [x0, , z0] = bindOf(SKELETON.XENO)[chain[1]];
    const rings = ringsOf(s, right);
    const sides = rings[0].at.length;
    const first = rings.findIndex(r => r.down > SPAN.from);
    let last = rings.findIndex(r => r.down > SPAN.to);
    last = (last < 0 ? rings.length : last) - 1;
    // Its triangles between the two rings go, for finer ones. An arm shot off keeps its vertices in the
    // skin (gash()), but no triangle: nothing to make again.
    const inside = new Set(rings.slice(first, last + 1).flatMap(r => r.at));
    const old: number[] = [];
    for (let t = 0; t < s.t.length; t += 3) {
      if (inside.has(s.t[t]) && inside.has(s.t[t + 1]) && inside.has(s.t[t + 2])) {
        old.push(t);
      }
    }
    if (!old.length) {
      continue;
    }
    old.forEach(t => gone.add(t));
    const pos = (i: number, d: number) => s.v[i * 6 + d];
    /** Where along the chain vertex `i` hangs. */
    const hung = (i: number) =>
      chain.indexOf(s.j[2 * i]) < 0
        ? s.w[i]
        : chain.indexOf(s.j[2 * i]) * (1 - s.w[i]) +
          Math.max(chain.indexOf(s.j[2 * i + 1]), 0) * s.w[i];
    /** The skin at `down` on its line `k`: a smooth curve through its rings (d a coordinate, or more). */
    const along = (down: number, k: number, of: (i: number) => number, smooth = true) => {
      const h = clamp(
        rings.findIndex(r => r.down >= down),
        1,
        rings.length - 1,
      );
      const [a, b] = [rings[h - 1], rings[h]];
      const t = clamp((down - a.down) / (b.down - a.down));
      const [p, q] = [of(a.at[k]), of(b.at[k])];
      if (!smooth) {
        return p + (q - p) * t;
      }
      const c = b.down - a.down;
      const slope = (r: number) => {
        const [l, m] = [rings[Math.max(r - 1, 0)], rings[Math.min(r + 1, rings.length - 1)]];
        return ((of(m.at[k]) - of(l.at[k])) / (m.down - l.down)) * c;
      };
      const [t2, t3] = [t * t, t * t * t];
      return (
        p * (2 * t3 - 3 * t2 + 1) +
        slope(h - 1) * (t3 - 2 * t2 + t) +
        q * (3 * t2 - 2 * t3) +
        slope(h) * (t3 - t2)
      );
    };
    /** The angle round its ring of the skin's line `k`, from the back of the hand toward the thumb. */
    const ref = rings[Math.floor((first + last) / 2)];
    const mid = [0, 2].map(d => ref.at.reduce((t, i) => t + pos(i, d), 0) / sides);
    const round = ref.at.map(i => Math.atan2(mid[1] - pos(i, 2), (pos(i, 0) - mid[0]) * side));
    /** The line nearest to each sinew's angle. */
    const lines = new Map(
      SINEWS.map(([a, out]) => {
        const off = round.map(r => Math.abs(((r - a + 5 * Math.PI) % TAU) - Math.PI));
        return [off.indexOf(Math.min(...off)), out];
      }),
    );
    /** A band's height at the line `k`, `down`: out of the line between its neighbours'. */
    const band = (down: number, k: number) => {
      const r = (q: number) => {
        const at = (k + q + sides) % sides;
        return Math.hypot(
          along(down, at, i => pos(i, 0), false) - x0,
          along(down, at, i => pos(i, 2), false) - z0,
        );
      };
      const h = r(0) - (r(BANDS.side) + r(-BANDS.side)) / 2;
      return (
        clamp(h / BANDS.high, -1, 1) *
        ease((down - BANDS.from) / BANDS.ease) *
        ease((BANDS.to - down) / BANDS.ease)
      );
    };
    const [d0, d1] = [rings[first].down, rings[last].down];
    // A row at each of the plates' roots, backs and edges, between the skin's own first and last ring.
    const rows = Array.from({ length: PLATES.n }, (_, i) =>
      PLATE_ROWS.map(f => ({ f, u: (i + f) / PLATES.n })),
    )
      .flat()
      .map(({ f, u }) => ({ f, d: SPAN.from + (SPAN.to - SPAN.from) * u ** PLATES.crowd }))
      .filter(({ d }) => d > d0 + 0.003 && d < d1 - 0.003);
    const grid: number[][] = [
      rings[first].at,
      ...rows.map(({ d: row }) =>
        ref.at.map((_, k) => {
          // Each row bent as the plates' edges are, so an edge runs along it.
          const free = ease((row - d0) / 0.02) * ease((d1 - row) / 0.02);
          const down = row + PLATES.point * Math.cos(round[k] - PLATES.turn) * free;
          const [out, lit] = relief(down, round[k]);
          const sinew =
            (lines.get(k) ?? 0) *
            ease((down - SPAN.from) / SPAN.rise) *
            ease((SPAN.to - down) / SPAN.fall);
          const p = [0, 1, 2].map(d => along(down, k, i => pos(i, d)));
          const n = unit(
            [0, 1, 2].map(d => along(down, k, i => s.v[i * 6 + 3 + d], false)) as Vec3,
          );
          v.push(...p.map((c, d) => c + n[d] * (out + sinew)), ...n);
          const c = along(down, k, hung, false);
          const e = Math.min(Math.floor(c), 1);
          j.push(chain[e], chain[e + 1]);
          w.push(c - e);
          o.push(along(down, k, i => s.o[i], false));
          g.push(s.g[rings[first].at[k]]);
          const hide = Math.max(1 - out / 0.002, 0);
          tone.push(
            clamp(lit + band(down, k) * hide + (sinew ? SINEW_TONE * (sinew / 0.003) : 0), -1, 1),
          );
          return tone.length - 1;
        }),
      ),
      rings[last].at,
    ];
    for (const { down, at } of rings) {
      at.forEach((i, k) => (tone[i] = band(down, k)));
    }
    // The new rows' normals, off the grid: the skin's own rings at its two ends keep theirs.
    const place = (i: number): Vec3 =>
      i < n0
        ? [pos(i, 0), pos(i, 1), pos(i, 2)]
        : [v[(i - n0) * 6], v[(i - n0) * 6 + 1], v[(i - n0) * 6 + 2]];
    const part = (r: number) => rows[r - 1]?.f;
    const edged = (r: number) => part(r) === PLATE_ROWS[PLATE_ROWS.length - 1];
    const rooted = (r: number) => part(r) === 0;
    for (let r = 1; r < grid.length - 1; r++) {
      for (let k = 0; k < sides; k++) {
        const at = (grid[r][k] - n0) * 6 + 3;
        const n = unit(
          cross(
            sub(place(grid[r][(k + 1) % sides]), place(grid[r][(k + sides - 1) % sides])),
            // A plate's edge and root each lit as the plate they are of: a crisp step, not a swell.
            sub(place(grid[edged(r) ? r : r + 1][k]), place(grid[rooted(r) ? r : r - 1][k])),
          ),
        );
        const out = n[0] * v[at] + n[1] * v[at + 1] + n[2] * v[at + 2] < 0 ? -1 : 1;
        [v[at], v[at + 1], v[at + 2]] = n.map(c => c * out);
      }
    }
    // The grid's triangles, all wound the way the skin's own were along the first ring: judged one by
    // one, those of a plate's steep edge turned over.
    const limb = s.l?.[old[0] / 3] ?? 0;
    const [e0, e1] = rings[first].at;
    const same = old.some(t =>
      [0, 1, 2].some(k => s.t[t + k] === e0 && s.t[t + ((k + 1) % 3)] === e1),
    );
    for (let r = 1; r < grid.length; r++) {
      for (let k = 0; k < sides; k++) {
        const e = (k + 1) % sides;
        const [a, b, c, d] = [grid[r - 1][k], grid[r - 1][e], grid[r][e], grid[r][k]];
        tris.push(...(same ? [a, b, c, a, c, d] : [a, c, b, a, d, c]));
        limbs.push(limb, limb);
      }
    }
  }
  const keep = Array.from({ length: s.t.length / 3 }, (_, i) => i * 3).filter(t => !gone.has(t));
  const corners = keep.flatMap(t => [t, t + 1, t + 2]);
  const t = Uint16Array.from([...corners.map(h => s.t[h]), ...tris]);
  const more = Array.from(tris, () => 0);
  const [c, c2, cm] = [
    Uint8Array.from([...corners.map(h => s.c[h]), ...more.map(() => REGION.JACKET)]),
    Uint8Array.from([...corners.map(h => s.c2[h]), ...more]),
    Float32Array.from([...corners.map(h => s.cm[h]), ...more]),
  ];
  t.forEach((i, h) => {
    if (tone[i]) {
      // Dark in REGION.HAIR, light in REGION.STRIPE (armTones()): the xeno's skin has none of either.
      c2[h] = tone[i] < 0 ? REGION.HAIR : REGION.STRIPE;
      cm[h] = Math.abs(tone[i]);
    }
  });
  return {
    ...s,
    v: Float32Array.from([...s.v, ...v]),
    j: Uint8Array.from([...s.j, ...j]),
    w: Float32Array.from([...s.w, ...w]),
    o: Float32Array.from([...s.o, ...o]),
    g: Uint8Array.from([...s.g, ...g]),
    t,
    c,
    c2,
    cm,
    l: s.l && Uint8Array.from([...keep.map(h => s.l![h / 3]), ...limbs]),
  };
};
/** The two colours forearmed() takes, in the palette `colors`. */
export const armTones = (colors: number[][]): void => {
  [colors[REGION.HAIR], colors[REGION.STRIPE]] = TONES.map(k => wet(k));
};
