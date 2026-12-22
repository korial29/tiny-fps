// The revetments on the trenches' walls (the user, 2026-12-22; the main session: varied along the runs, modern,
// no sandbag): boards between posts, corrugated steel sheets, geotextile behind wire mesh and pickets, and
// gabion cells, a kind to a stretch and one to each round zone; bare earth behind them.
import { gy } from '../../../shared/beachhead/ground';
import { ROUNDS } from '../../../shared/beachhead/trenches';
import { hash } from '../../../shared/maths/hash';
import type { Vec3 } from '../../mesh';
import { grid } from '../../shape/grid';
import { along, blend } from '../../shape/vec';
import { gabion } from '../barrier';
import { walk } from '../line';
import { flat } from '../paint';
import { GABION } from '../data';
import { REVET, SHEET, SOIL, TIMBER } from './data';
import { bar, face, muddied, plank, wire } from './kit';
import type { Run } from './outline';
import { spoilAt } from './field';

type Kind = 'boards' | 'sheets' | 'cloth' | 'cells';
/** Each round's own, whatever the stretch: ROUNDS' kinds. */
const OWN: Record<(typeof ROUNDS)[number]['kind'], Kind> = {
  mortar: 'sheets',
  ammo: 'boards',
  radio: 'boards',
  gun: 'cells',
  aid: 'cloth',
};
/** The kinds of a stretch, by its hash. */
const DEAL: Kind[] = ['boards', 'sheets', 'boards', 'cloth', 'sheets', 'boards', 'cells', 'cloth'];

/** A length of wall: from `a` to `b`, `n` toward the floor, its foot and its height at each end. */
interface Panel {
  a: [number, number];
  b: [number, number];
  t: Vec3;
  n: Vec3;
  l: number;
  foot: [number, number];
  high: [number, number];
  s: number;
}

const panel = (a: [number, number], b: [number, number], s: number): Panel => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const t: Vec3 = [(b[0] - a[0]) / l, 0, (b[1] - a[1]) / l];
  const foot = [a, b].map(([x, z]) => gy(x, z)) as [number, number];
  const high = [a, b].map(([x, z], k) => spoilAt(x, z)[0] - foot[k]) as [number, number];
  return { a, b, t, n: [t[2], 0, -t[0]], l, foot, high, s };
};
/** The point `u` m along the panel, `v` m up its wall and `out` m from it toward the floor. */
const on = (p: Panel, u: number, v: number, out: number): Vec3 => {
  const k = u / p.l;
  return [
    p.a[0] + p.t[0] * u + p.n[0] * out,
    p.foot[0] + (p.foot[1] - p.foot[0]) * k + v,
    p.a[1] + p.t[2] * u + p.n[2] * out,
  ];
};
const highAt = (p: Panel, u: number) => p.high[0] + ((p.high[1] - p.high[0]) * u) / p.l;

/** The earth itself, behind everything: up to the bank's lip. */
const soil = (o: number[], p: Panel) =>
  face(
    o,
    [on(p, 0, -0.15, 0), on(p, p.l, -0.15, 0), on(p, p.l, p.high[1], 0), on(p, 0, p.high[0], 0)],
    p.n,
    muddied(SOIL, p.foot[0], 1.8, 0.6),
  );

/** A post `u` m along, standing `out` m off the wall, up over the bank. */
const post = (o: number[], p: Panel, u: number, out: number, s: number) => {
  const { half, over } = REVET.post;
  const h = (k: number) => hash(p.s, s, 360 + k);
  const top = highAt(p, u) + over[0] + (over[1] - over[0]) * h(0);
  const [lu, lo] = [0.05 * (h(1) - 0.5), 0.03 * (h(2) - 0.5)];
  plank(
    o,
    on(p, u, -0.1, out),
    on(p, Math.min(Math.max(u + lu, 0), p.l), top, out + lo),
    p.t,
    half,
    half,
    TIMBER.post,
    p.s * 7 + s,
    0.03,
    p.n,
  );
};
/** A steel picket, a plate and its rib. */
const picket = (o: number[], p: Panel, u: number, out: number, s: number) => {
  const h = hash(p.s, s, 367);
  const top = highAt(p, u) + 0.05 + 0.2 * h;
  const [a, b] = [on(p, u, -0.1, out), on(p, u + 0.02 * (h - 0.5), top, out)];
  bar(o, a, b, p.t, 0.03, 0.008, flat(SHEET.picket), 0, p.n);
  bar(
    o,
    on(p, u, -0.1, out + 0.02),
    on(p, u, top, out + 0.02),
    p.t,
    0.008,
    0.02,
    flat(SHEET.picket),
    0,
    p.n,
  );
};

const boards = (o: number[], p: Panel) => {
  const { pitch, gap, thick } = REVET.board;
  const h = Math.min(...p.high);
  const n = Math.max(1, Math.round(Math.max(...p.high) / pitch));
  for (let j = 0; j < n; j++) {
    const v = (j + 0.5) * pitch;
    // The last under the lip where the ground falls along it.
    if (v > h + 0.3) {
      break;
    }
    const k = (c: number) => hash(p.s * 31 + j, c, 371) - 0.5;
    const e = 0.012;
    plank(
      o,
      on(p, e, v + 0.02 * k(0), 0.014 + 0.012 * k(1)),
      on(p, p.l - e, v + 0.02 * k(2), 0.014 + 0.012 * k(3)),
      [0, 1, 0],
      (pitch - gap) / 2,
      thick / 2,
      TIMBER.board * (1 + TIMBER.wander * k(4)),
      p.s * 31 + j,
      0.01,
      p.n,
      false,
    );
  }
  post(o, p, 0.06, 0.035, 0);
  if (p.l > REVET.post.each) {
    post(o, p, p.l / 2, 0.035, 1);
  }
};

const sheets = (o: number[], p: Panel) => {
  const { wide, rib, deep } = REVET.sheet;
  const n = Math.max(1, Math.round(p.l / wide));
  const w = p.l / n;
  for (let i = 0; i < n; i++) {
    const h = (k: number) => hash(p.s * 13 + i, k, 377);
    const out = 0.026 + 0.014 * (i % 2);
    const m = 4 * Math.max(1, Math.round((w + 0.06) / rib));
    const lift = 0.07 * (h(0) - 0.4);
    const rusty = 0.2 + 0.8 * h(1) * h(1);
    const U = (j: number) => Math.min(i * w - 0.03 + ((w + 0.06) * j) / m, p.l);
    grid(o, m, 2, (j, r) => {
      const u = Math.max(U(j), 0);
      const v = -0.1 + (highAt(p, u) + 0.05 + lift) * (r / 2) + 0.1 * (r / 2);
      const a = (j * Math.PI) / 2;
      const at = on(p, u, v, out + deep * Math.cos(a));
      const slope = (deep * Math.sin(a) * 2 * Math.PI) / rib;
      const k = Math.hypot(1, slope);
      const nn: Vec3 = [(p.n[0] + p.t[0] * slope) / k, 0, (p.n[2] + p.t[2] * slope) / k];
      // Rust from the foot and the top edge, in runs down the ribs.
      const run = hash(p.s * 13 + i, j, 379);
      const rust = Math.min(rusty * ([1, 0.2, 0.75][r] + 0.5 * (run - 0.4)), 1);
      const c = blend(SHEET.zinc, SHEET.rust, Math.max(rust, 0));
      const dark = (0.62 + 0.38 * (r / 2)) * (0.86 + 0.14 * Math.cos(a));
      return [at, nn, c.map(x => x * dark)];
    });
    if (i || n === 1) {
      picket(o, p, n === 1 ? p.l / 2 : i * w, 0.075, i);
    }
  }
  picket(o, p, 0.05, 0.075, 50);
  // A waling bar across the sheets, holding them back.
  const v = 0.66 * Math.min(...p.high);
  bar(
    o,
    on(p, 0.02, v, 0.075),
    on(p, p.l - 0.02, v, 0.075),
    [0, 1, 0],
    0.03,
    0.012,
    flat(SHEET.picket),
    0,
    p.n,
  );
};

const cloth = (o: number[], p: Panel) => {
  const { each, belly } = REVET.cloth;
  const n = Math.max(1, Math.round(p.l / each));
  const w = p.l / n;
  const [I, J] = [5, 4];
  const top = (u: number) => highAt(p, u) + 0.03;
  for (let i = 0; i < n; i++) {
    const h = (k: number) => hash(p.s * 17 + i, k, 383);
    const out = (a: number, b: number) =>
      0.005 +
      belly *
        (0.7 + 0.6 * h(0)) *
        Math.sin(Math.PI * a) ** 0.7 *
        Math.sin(Math.PI * Math.min(1.25 * b + 0.05, 1)) ** 0.6;
    const at = (a: number, b: number) => {
      const u = (i + a) * w;
      return on(p, u, -0.1 + (top(u) + 0.1) * b, out(a, b));
    };
    grid(o, I, J, (a, b) => {
      const [x, y] = [a / I, b / J];
      const du = (out(Math.min(x + 0.05, 1), y) - out(Math.max(x - 0.05, 0), y)) / (0.1 * w);
      const dv = (out(x, Math.min(y + 0.05, 1)) - out(x, Math.max(y - 0.05, 0))) / 0.2;
      const l = Math.hypot(1, du, dv);
      const nn: Vec3 = [(p.n[0] - p.t[0] * du) / l, -dv / l, (p.n[2] - p.t[2] * du) / l];
      const k =
        (0.55 + 0.45 * Math.min(1.6 * y, 1)) * (0.88 + 0.2 * h(1)) * (0.96 + 0.08 * ((a + b) % 2));
      return [at(x, y), nn, SHEET.cloth.map(c => c * k)];
    });
    picket(o, p, Math.max(i * w, 0.04), 0.03, i);
    // The mesh's wires across it: three, tied to the pickets.
    const tie = (a: [number, number], b: [number, number], side: Vec3) => {
      const [q, r] = [a, b].map(c => along(at(...c), p.n, 0.014));
      wire(o, q, r, side, 0.008, p.n, flat(SHEET.mesh));
    };
    for (const b of [0.2, 0.4, 0.6, 0.8]) {
      tie([0, b], [0.4, b], [0, 1, 0]);
      tie([0.4, b], [1, b], [0, 1, 0]);
    }
    for (const a of [0.2, 0.4, 0.6, 0.8]) {
      tie([a, 0], [a, 0.5], p.t);
      tie([a, 0.5], [a, 1], p.t);
    }
  }
};

/** The kind of the stretch round the run's middle. */
const kindOf = (run: Run, total: number): Kind => {
  const [x, z] = run[Math.floor(run.length / 2)];
  const [mx, mz] = run.length > 2 ? [x, z] : [(x + run[0][0]) / 2, (z + run[0][1]) / 2];
  const own = ROUNDS.find(({ at, r }) => Math.hypot(mx - at[0], mz - at[1]) < r + 0.25);
  if (own && total > 1) {
    return OWN[own.kind];
  }
  const p = REVET.patch;
  return DEAL[Math.floor(DEAL.length * hash(Math.floor(mx / p), Math.floor(mz / p), 389))];
};

/** The revetment along each run. */
export const revet = (o: number[], all: Run[]) => {
  all.forEach((run, q) => {
    const { total, point } = walk(run);
    const kind = kindOf(run, total);
    const curved = run.length > 3;
    // Along a curve in short lengths, or their chords would stand in the floor.
    const n = Math.max(1, Math.round(total / (curved ? 1.05 : REVET.board.long)));
    const at = (d: number): [number, number] => point(d).slice(0, 2) as [number, number];
    const ps = Array.from({ length: n }, (_, k) =>
      panel(at((total * k) / n), at((total * (k + 1)) / n), 100 * q + k),
    ).filter(p => Math.max(...p.high) > REVET.least);
    ps.forEach(p => soil(o, p));
    const low = ps.some(p => Math.max(...p.high) < REVET.low);
    if (kind === 'cells' && !low && total > 1.4) {
      cells(o, ps);
      return;
    }
    ps.forEach(p => {
      const k = low || total < 1 || kind === 'cells' ? 'boards' : kind;
      ({ boards, sheets, cloth })[k](o, p);
    });
  });
};

/** Gabion cells two courses high, their faces on the walls' line. */
const cells = (o: number[], ps: Panel[]) => {
  const half = GABION.half;
  ps.forEach(p => {
    const line: [number, number][] = [p.a, p.b].map(([x, z]) => [
      x - p.n[0] * (half - 0.05),
      z - p.n[2] * (half - 0.05),
    ]);
    const foot = Math.min(...p.foot);
    const high = Math.min(...p.high.map((h, k) => h + p.foot[k])) - foot;
    const course = high / 2;
    gabion(o, line, course, () => foot, 1200 + p.s);
    gabion(o, line, course + 0.04, () => foot + course, 1700 + p.s);
    // The baskets' wire over the cloth, which the ring's thin cells go without.
    const tie = (a: Vec3, b: Vec3, side: Vec3) => wire(o, a, b, side, 0.007, p.n, flat(SHEET.mesh));
    const y = (v: number) => foot - p.foot[0] + v;
    for (const v of [0.2, 0.45, 0.7, 1.2, 1.45, 1.7]) {
      tie(on(p, 0.05, y(v), 0.068), on(p, p.l - 0.05, y(v), 0.068), [0, 1, 0]);
    }
    const n = Math.max(2, Math.round(p.l / 0.27));
    for (let i = 1; i < n; i++) {
      const u = (p.l * i) / n;
      tie(on(p, u, y(-0.05), 0.066), on(p, u, y(high - 0.03), 0.066), p.t);
    }
  });
};
