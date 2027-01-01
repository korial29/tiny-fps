// The landing's barbed wire (shared/beachhead/wires.ts), as wide, as high and as long as what holds a
// body (strip.ts; the user, 2027-01-01: "one sees it better and avoids crossing it"): three rows of
// concertina coils side by side, and along every edge pickets with two barbed threads, a hazard tape and
// danger plates. In steps by distance (render/detail/steps.ts), its threads thicker as they go.
import type { WireRun } from '../../../shared/assault/types';
import { clamp } from '../../../shared/maths/clamp';
import { hash } from '../../../shared/maths/hash';
import { noise } from '../../../shared/maths/noise';
import { cross, sub, unit, type Vec3 } from '../../mesh';
import { pixelOn } from '../../options/pixel';
import { createSteps, laySteps, type Dressing, type Steps } from '../../render/detail/steps';
import { tri } from '../../flag/flag';
import { tube } from '../../shape/sweep';
import { along as move } from '../../shape/vec';
import {
  BARB,
  BLACK,
  BLADE,
  CLASSIC,
  COIL,
  FENCE,
  LOW,
  PLATE,
  POST,
  ROWS,
  RUST,
  STEEL,
  WIRE_LEVEL,
  YELLOW,
} from './data';
import { along, edges, inOther, spotAt, type Spot } from './strip';

const LEVELS = ['near', 'far', 'rough'] as const;

type Level = (typeof LEVELS)[number];

/** The thread's steel at a step, as the render drawn needs it. */
const shiny = (level: Level, [x, y, z]: Vec3) => {
  if (pixelOn()) {
    return STEEL.map(c => c * COIL[level].light);
  }
  const { each, share } = CLASSIC;
  const t = share * clamp(3 * noise((x + y) / each, (z - y) / each, 709) - 1.75);
  return STEEL.map((c, i) => c * CLASSIC[level] * (1 - t) + RUST[i] * t);
};

/** A triangle seen from both its sides. */
const both = (o: number[], a: Vec3, b: Vec3, c: Vec3, rgb: number[]) => {
  tri(o, a, b, c, rgb);
  tri(o, a, c, b, rgb);
};

/** Two crossed blades round the thread at `p`, which runs along `t`. */
const barb = (o: number[], p: Vec3, t: Vec3, turn: number) => {
  const u = unit(cross(t, [0.31, 0.9, 0.3]));
  const v = cross(t, u);
  for (const k of [0, 1]) {
    const a = turn + (k * Math.PI) / 2 + 0.4;
    const d = move(move([0, 0, 0], u, Math.cos(a)), v, Math.sin(a));
    const s = move(move([0, 0, 0], t, 0.8), cross(t, d), 0.6);
    both(
      o,
      move(p, d, -BARB.long),
      move(move(p, s, BARB.wide), d, BARB.long * 0.2),
      move(move(p, s, -BARB.wide), d, BARB.long),
      pixelOn() ? BLADE : BLADE.map(c => c * CLASSIC.blade),
    );
  }
};

/** The coils of one run: each row a thread, wound the other way from the next row's, on past the run's ends as far as it holds. */
const coils = (o: Steps, runs: readonly WireRun[], r: WireRun, seed: number) => {
  const [l, at] = along(r);
  ROWS.at.forEach((c, row) => {
    const past = Math.sqrt(Math.max(r.half ** 2 - (Math.abs(c) + 0.72 * ROWS.half) ** 2, 0));
    for (const level of LEVELS) {
      const { turn, points, thread, barbs } = COIL[level];
      const way = row % 2 ? 1 : -1;
      const n = Math.round((l + 2 * past) / turn);
      const s = 8 * seed + row;
      // A turn of few points still reaches its top and its foot.
      const up = (a: number) => clamp(Math.sin(a) / Math.cos(Math.PI / points), -1, 1);
      /** The thread at point k, and where the strip is there. */
      const place = (k: number): Vec3 | undefined => {
        const u = k / points;
        const a = way * 2 * Math.PI * u + (way > 0 ? 0 : 0.9) + row;
        const i = Math.floor(u);
        const uneven = (j: number) => 1 - ROWS.loose * hash(j, s, 701);
        const w = uneven(i) + (uneven(i + 1) - uneven(i)) * (u - i);
        const d = -past + ((l + 2 * past) * u) / n + 0.1 * turn * Math.sin(a);
        // Past an end the strip narrows round.
        const off = Math.max(-d, d - l, 0);
        const room = Math.sqrt(Math.max(r.half ** 2 - off ** 2, 0)) - Math.abs(c);
        const p = at(d, c + Math.min(ROWS.half, Math.max(room, 0.1)) * w * Math.cos(a));
        const spot = spotAt(r, p);
        if (!spot || inOther(runs, r, p, -0.05, true)) {
          return undefined;
        }
        const held = spot.top - spot.y;
        const h = Math.min(Math.max(held, LOW.coil), held + LOW.over);
        return [p[0], spot.y + 0.02 + (h - 0.02) * (0.5 + 0.5 * w * up(a)), p[1]];
      };
      const pts = Array.from({ length: n * points + 1 }, (_, k) => place(k));
      for (let k = 0; k < pts.length - 1;) {
        const path: Vec3[] = [];
        const from = k;
        while (k < pts.length && pts[k] && path.length <= points) {
          path.push(pts[k++]!);
        }
        if (path.length < 2) {
          k = Math.max(k, from + 1);
          continue;
        }
        // No loose end of a turn a bank of earth cuts short.
        if (!pts[from - 1] && !pts[k] && path.length < points / 2) {
          continue;
        }
        // The next piece starts on this one's last point.
        k--;
        const out = o.at(path[path.length >> 1][0], path[path.length >> 1][2])[level];
        tube(
          out,
          path,
          () => [thread],
          3,
          q => shiny(level, q),
          [r.b[0] - r.a[0] || 1e-3, 0, r.b[2] - r.a[2]],
        );
        for (let q = 1; q < path.length && barbs; q += points / barbs) {
          const j = Math.floor(q);
          barb(out, path[j], unit(sub(path[j], path[j - 1])), 3 * hash(from + j, s, 703));
        }
        if (pts[k + 1] === undefined) {
          k++;
        }
      }
    }
  });
};

/** What `make` pushes, the same at every distance, in the tile round (x, z): laid once, in no shadow map. */
const always = (o: Steps, x: number, z: number, make: (v: number[]) => void) => {
  make(o.at(x, z).bare);
};

/** A danger plate at `c` facing `n`: a black triangle, a yellow one over it, a barbed thread across. */
const plate = (o: number[], c: Vec3, n: Vec3) => {
  const x = unit(cross([0, 1, 0], n));
  const put = (u: number, v: number, out: number): Vec3 =>
    move([c[0] + x[0] * u, c[1] + v, c[2] + x[2] * u], n, out);
  const h = PLATE.side * 0.866;
  /** A triangle, its corners cut, `k` of the whole. */
  const shape = (k: number, out: number, rgb: number[], back = false) => {
    const [s, e, t] = [(PLATE.side / 2) * k, 0.045 * k, h * k];
    const [lo, hi] = [-h / 3 - (t - h) / 3, -h / 3 - (t - h) / 3 + t];
    const pts = [
      [-s + e, lo],
      [s - e, lo],
      [s - e / 2, lo + e * 0.87],
      [e / 2, hi - e * 0.87],
      [-e / 2, hi - e * 0.87],
      [-s + e / 2, lo + e * 0.87],
    ].map(([u, v]) => put(u, v, out));
    for (let i = 1; i < 5; i++) {
      tri(o, pts[0], pts[back ? i + 1 : i], pts[back ? i : i + 1], rgb);
    }
  };
  shape(1, PLATE.thick, BLACK);
  shape(1 - (3.4 * PLATE.border) / PLATE.side, PLATE.thick + 0.006, YELLOW);
  shape(1, 0, POST, true);
  const out = PLATE.thick + 0.012;
  const line = (a: [number, number], b: [number, number], w: number) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [p, q] = [((a[1] - b[1]) / l) * w, ((b[0] - a[0]) / l) * w];
    const [e, f, g, i] = [
      put(a[0] - p, a[1] - q, out),
      put(b[0] - p, b[1] - q, out),
      put(b[0] + p, b[1] + q, out),
      put(a[0] + p, a[1] + q, out),
    ];
    tri(o, e, f, g, BLACK);
    tri(o, e, g, i, BLACK);
  };
  line([-0.11, -0.055], [0.11, -0.055], 0.011);
  for (const u of [-0.05, 0.05]) {
    line([u - 0.032, -0.1], [u + 0.032, -0.01], 0.009);
    line([u - 0.032, -0.01], [u + 0.032, -0.1], 0.009);
  }
};

/** The height of a picket's coils, and so of its tape: over a bank that nearly buries the wire, where it is still seen. */
const markAt = ({ y, top }: Spot) => Math.max(top, y + LOW.mark);

/** The fence along one stretch of a strip's edge. `stood`: the pickets already there. */
const fence = (o: Steps, line: Spot[], stood: Vec3[]) => {
  const long = (line.length - 1) * 0.2;
  const spans = Math.max(Math.round(long / FENCE.each), 1);
  const at = Array.from({ length: spans + 1 }, (_, k) =>
    Math.round(((line.length - 1) * k) / spans),
  );
  at.forEach((i, k) => {
    const { x, y, z } = line[i];
    const top = markAt(line[i]);
    const [p, q] = [line[Math.max(i - 1, 0)], line[Math.min(i + 1, line.length - 1)]];
    // Out of the strip.
    const n = unit([q.z - p.z, 0, -(q.x - p.x)]);
    if (stood.every(s => Math.hypot(s[0] - x, s[2] - z) > 0.5)) {
      stood.push([x, y, z]);
      const lean = 0.03 * (hash(stood.length, 1, 705) - 0.5);
      const end = top + FENCE.over;
      const axis = (v: number): Vec3 => [x + lean * (v - y), v, z - lean * (v - y)];
      always(o, x, z, v => {
        const bar = (a: number, b: number, w: number, rgb: number[]) =>
          tube(
            v,
            [axis(a), axis(a), axis(b), axis(b)],
            j => [j % 3 ? w : 0],
            4,
            () => rgb,
            [1, 0, 0],
          );
        bar(y - FENCE.foot, end - FENCE.tip, FENCE.half, POST);
        bar(end - FENCE.tip, end, FENCE.half * 1.35, YELLOW);
      });
      if (k % PLATE.every === 1 || spans < 2) {
        const c = move([x, top - 0.38, z], n, FENCE.half * 1.3);
        always(o, x, z, v => plate(v, c, n));
      }
    }
    if (!k) {
      return;
    }
    const part = line.slice(at[k - 1], i + 1);
    const sag = (j: number) => 4 * (j / (part.length - 1)) * (1 - j / (part.length - 1));
    const mid = part[part.length >> 1];
    const tile = o.at(mid.x, mid.z);
    // Over a bank that leaves the wire low, one thread: two would lie on each other.
    const low = mid.top - mid.y < LOW.mark / 2;
    for (const share of low ? FENCE.strands.slice(1) : FENCE.strands) {
      const path = part
        .filter((_, j) => j % 5 === 0 || j === part.length - 1)
        .map((s): Vec3 => [s.x, s.y + (s.top - s.y) * share, s.z]);
      for (const level of LEVELS) {
        tube(
          tile[level],
          path,
          () => [COIL[level].thread],
          3,
          q => shiny(level, q),
        );
      }
      const step = FENCE.barb / 0.2;
      for (let j = 1; j < part.length - 1; j += step) {
        const s = part[Math.floor(j)];
        const t = unit([
          part[part.length - 1].x - part[0].x,
          0,
          part[part.length - 1].z - part[0].z,
        ]);
        barb(tile.near, [s.x, s.y + (s.top - s.y) * share, s.z], t, 3 * hash(j, k, 707));
      }
    }
    // The tape: slanted stripes, the same at every distance: it is what tells the strip's edge.
    always(o, mid.x, mid.z, v => {
      for (let j = 1; j < part.length; j++) {
        const [a, b] = [part[j - 1], part[j]];
        const y0 = markAt(a) - 0.03 - FENCE.sag * sag(j - 1);
        const y1 = markAt(b) - 0.03 - FENCE.sag * sag(j);
        const skew = (s: Spot, e: Spot, h: number, low: number): Vec3 => [
          s.x + (e.x - s.x) * low,
          h - (low ? FENCE.tape : 0),
          s.z + (e.z - s.z) * low,
        ];
        const next = part[j + 1] ?? b;
        const c = [
          skew(a, b, y0, 0),
          skew(b, next, y1, 0),
          skew(b, next, y1, 0.9),
          skew(a, b, y0, 0.9),
        ];
        const rgb = (at[k - 1] + j) % 2 ? YELLOW : BLACK;
        both(v, c[0], c[1], c[2], rgb);
        both(v, c[0], c[2], c[3], rgb);
      }
    });
  });
};

/** The wire's pieces by distance, in the steel of the render on when they are built: the map's next load takes a change of render. */
export const wireSteps = (runs: readonly WireRun[]): Steps => {
  const o = createSteps(WIRE_LEVEL.tile);
  runs.forEach((r, i) => coils(o, runs, r, i));
  const stood: Vec3[] = [];
  for (const line of edges(runs)) {
    fence(o, line, stood);
  }
  return o;
};

/** The wire, laid out. */
export const wires = (runs: readonly WireRun[]): Dressing => laySteps(wireSteps(runs), WIRE_LEVEL);

/** Two dressings as one. */
export const together = (a: Dressing, b: Dressing): Dressing => ({
  v: [a.v, b.v].flat(),
  drawer: (gl, from) => {
    const [p, q] = [a.drawer(gl, from), b.drawer(gl, from + a.v.length / 10)];
    return (...at) => {
      p(...at);
      q(...at);
    };
  },
});
