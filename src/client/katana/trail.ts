// The swing trail: a ribbon of cyan light left behind a cutting blade, from its point to a third of
// the way down it, fading in LIFE seconds. One per sword, the samples taken as it is drawn. The blade
// goes over a metre between two frames of a strike: it is sampled again in between, and the ribbon
// curves through the samples. Nothing is blended, so a ribbon fades by narrowing toward the point's
// path and dimming. No DOM, no GL.
import { clamp } from '../../shared/maths/clamp';
import type { Vec3 } from '../mesh';
import type { Out } from '../verts';

/** Seconds a sample of the trail lasts. */
export const LIFE = 0.15;
/** Samples kept at most: the oldest goes. */
const MAX = 24;
/** The glow of the ribbon: unlit and above 1, so that the bloom picks it up. */
const GLOW = [0.5, 1.9, 2.3];
/** The samples of a whole sweep, the most a frame takes of them, and the pieces drawn from one to the next. */
const [SAMPLES, MOST, PIECES] = [8, 4, 3];
/** Metres of the point's way over which a ribbon opens from nothing: it starts on a point, not a square end. */
const OPENS = 0.35;

/** The blade: its root and its point. */
export type Blade = [base: Vec3, tip: Vec3];

/** A sample of the blade: the point `b`, the place a third down the blade `a`, how old it is, how far the ribbon is open there, and whether it begins here. */
interface Sample {
  a: Vec3;
  b: Vec3;
  age: number;
  open: number;
  start: boolean;
}

export interface Trail {
  /**
   * The blade as drawn, `at` along its stroke (a share of the cut, or seconds of a parry), of which
   * the part `span` leaves a ribbon; no `span`, no stroke. `between` poses the blade at another `at`
   * as of this frame, for the samples since the last one.
   */
  mark(
    base: Vec3,
    tip: Vec3,
    at: number,
    span?: readonly [number, number],
    between?: (at: number) => Blade,
  ): void;
  /** Ages the samples by dt seconds and drops the ones that are over. */
  update(dt: number): void;
  /** Appends the ribbon, in the vertex format of mesh.ts. */
  draw(out: Out): void;
  /** The samples alive now. */
  readonly count: number;
}

const blend = (a: Vec3, b: Vec3, u: number) => a.map((v, i) => v + (b[i] - v) * u) as Vec3;
/** From `b` to `c` at `u`, through its neighbours' slope (Catmull-Rom). */
const curve = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, u: number) =>
  b.map(
    (v, i) =>
      v +
      0.5 *
        u *
        (c[i] -
          a[i] +
          u * (2 * a[i] - 5 * v + 4 * c[i] - d[i] + u * (3 * (v - c[i]) + d[i] - a[i]))),
  ) as Vec3;

export const createTrail = (): Trail => {
  const samples: Sample[] = [];
  /** The last frame's blade, and whether the ribbon has come to it. */
  let last: { blade: Blade; at: number; from: number; age: number; live: boolean } | undefined;
  const add = ([base, tip]: Blade, age: number, start: boolean) => {
    const o = start ? undefined : samples.at(-1);
    const way = o ? Math.hypot(...tip.map((v, i) => v - o.b[i])) : 0;
    samples.push({
      ...{ a: blend(tip, base, 1 / 3), b: tip, age, start },
      open: o ? Math.min(o.open + way / OPENS, 1) : 0,
    });
    if (samples.length > MAX) {
      samples.shift();
    }
  };
  return {
    mark(base, tip, at, span, between) {
      const now: Blade = [base, tip];
      if (!span) {
        last = undefined;
        return;
      }
      const old = last;
      last = { blade: now, at, from: span[0], age: 0, live: false };
      // Another stroke, or the same one held.
      if (!old || old.from !== span[0] || at <= old.at) {
        last.live = !!old && old.from === span[0] && at === old.at && old.live;
        return;
      }
      const [a, b] = [Math.max(old.at, span[0]), Math.min(at, span[1])];
      if (a >= b) {
        return;
      }
      const n = between ? clamp(Math.ceil(((b - a) / (span[1] - span[0])) * SAMPLES), 1, MOST) : 1;
      // He has moved and turned since the last frame: what that takes from its blade wears off along the way.
      const was = between?.(old.at);
      const off = was?.map((v, k) => v.map((x, i) => old.blade[k][i] - x));
      const blade = (p: number): Blade => {
        const u = (p - old.at) / (at - old.at);
        return u <= 0
          ? old.blade
          : u >= 1
            ? now
            : between && off
              ? (between(p).map((v, k) => v.map((x, i) => x + off[k][i] * (1 - u))) as Blade)
              : [blend(old.blade[0], base, u), blend(old.blade[1], tip, u)];
      };
      const age = (p: number) => (old.age * (at - p)) / (at - old.at);
      if (!old.live) {
        add(blade(a), age(a), true);
      }
      for (let i = 1; i <= n; i++) {
        const p = i === n ? b : a + ((b - a) * i) / n;
        add(blade(p), age(p), false);
      }
      last.live = at <= span[1];
    },
    update(dt) {
      samples.forEach(s => (s.age += dt));
      if (last) {
        last.age += dt;
      }
      while (samples[0] && samples[0].age >= LIFE) {
        samples.shift();
      }
    },
    draw(out) {
      samples.forEach((s, i) => {
        const o = samples[i - 1];
        if (!o || s.start) {
          return;
        }
        const before = o.start ? o : (samples[i - 2] ?? o);
        const next = samples[i + 1];
        const after = !next || next.start ? s : next;
        // The width and the light go with the age: the older end of a piece is the narrower.
        const edge = (u: number): [Vec3, Vec3, number] => {
          const k = 1 - (o.age + (s.age - o.age) * u) / LIFE;
          const b = curve(before.b, o.b, s.b, after.b, u);
          const a = curve(before.a, o.a, s.a, after.a, u);
          return [b, blend(b, a, k * (o.open + (s.open - o.open) * u)), k];
        };
        let [o0, i0, k0] = edge(0);
        for (let j = 1; j <= PIECES; j++) {
          const [o1, i1, k1] = edge(j / PIECES);
          const c = GLOW.map(v => v * (0.4 + 0.6 * (k0 + k1) * 0.5));
          for (const v of [o0, o1, i1, o0, i1, i0]) {
            out.push(...v, 0, 1, 0, c[0], c[1], -2, c[2]);
          }
          [o0, i0, k0] = [o1, i1, k1];
        }
      });
    },
    get count() {
      return samples.length;
    },
  };
};
