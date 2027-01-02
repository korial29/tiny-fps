// The revetments on the trenches' walls (the user, 2026-12-22; the main session: varied along the runs, modern,
// no sandbag): boards between posts, corrugated steel sheets, geotextile behind wire mesh and pickets, and
// gabion cells, a kind to a stretch and one to each round zone; bare earth behind them.
import { gy } from '../../../shared/beachhead/ground';
import { stepRects } from '../../../shared/beachhead/parapet';
import { ROUNDS } from '../../../shared/beachhead/trenches';
import { hash } from '../../../shared/maths/hash';
import { STRIDE, dot, unit, type Vec3 } from '../../mesh';
import { grid, type Vert } from '../../shape/grid';
import { along } from '../../shape/vec';
import { gabion } from '../barrier';
import type { Paint } from '../../shape/sweep';
import { walk } from '../line';
import { flat } from '../paint';
import { GABION } from '../data';
import { MUD, REVET, SHEET, SOIL, SPOIL, TIMBER, WEAR } from './data';
import { dug, mudLayer, mudTop, muddy } from './mud';
import { earth } from './spoil';
import { bar, face, muddied, plank, timber, wire } from './kit';
import type { Run } from './outline';
import { offFloor, spoilAt } from './field';
import type { Steps } from '../../render/detail/steps';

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

/**
 * The wall of earth behind a panel, its top along the bank's own edge and a little over it: straight from end to
 * end, the bank bulged over it and the sand showed between the two.
 */
const backing = (p: Panel, put: (q: Vec3[]) => void) => {
  const { step, over } = REVET.backing;
  const n = Math.max(1, Math.ceil(p.l / step));
  const top = (k: number): Vec3 => {
    const u = (p.l * k) / n;
    const q = on(p, u, highAt(p, u), 0);
    // The highest of the edge halfway to the points beside, for a kink of it between two.
    const bank = [-0.5, -0.25, 0, 0.25, 0.5].map(d => {
      const [x, , z] = on(p, Math.min(Math.max(u + d * step, 0), p.l), 0, 0);
      return spoilAt(x, z)[0];
    });
    return [q[0], Math.max(q[1], ...bank.map(y => y + over)), q[2]];
  };
  for (let k = 0; k < n; k++) {
    const [u, v] = [(p.l * k) / n, (p.l * (k + 1)) / n];
    put([on(p, u, -0.15, 0), on(p, v, -0.15, 0), top(k + 1), top(k)]);
  }
};

/** The lists of the tile a panel stands in. */
const tileOf = (o: Steps, p: Panel) => o.at((p.a[0] + p.b[0]) / 2, (p.a[1] + p.b[1]) / 2);

/**
 * The bank behind the wall as it casts, a little under its surface: without it the sun, coming in under the
 * banks, which cast nothing (spoil.ts), lit the foot of a wall through the map's bias. From the wall's edge from `a` to `b`. Never over the next floor.
 */
const lid = (o: Steps, p: Panel, a: Vec3, b: Vec3) => {
  const { wide, under } = REVET.lid;
  const back = (u: number): Vec3 => {
    const at = (d: number) => on(p, u, 0, -d);
    let d = 0;
    while (d < wide && offFloor(at(d + 0.2)[0], at(d + 0.2)[2]) > 0.03) {
      d += 0.2;
    }
    const [x, , z] = at(d);
    return [x, spoilAt(x, z)[0] - under, z];
  };
  const q = [a, b, back(p.l), back(0)];
  face(tileOf(o, p).cast, q, [0, 1, 0], flat(SPOIL.dug));
};

/** `paint` on the mud's own layer (glsl.ts), which has its clods, stones and root ends on a wall too. */
const soiled =
  (paint: Paint): Paint =>
  (q, n) => {
    const [r, g, , b] = paint(q, n);
    return [r, g, mudLayer(1), b];
  };
/** How far up the panel the point `q` of it is, 0 to 1, and how many metres along. */
const place = (p: Panel, q: Vec3) => {
  const u = (q[0] - p.a[0]) * p.t[0] + (q[2] - p.a[1]) * p.t[2];
  const foot = p.foot[0] + ((p.foot[1] - p.foot[0]) * u) / p.l;
  return [u, Math.min(Math.max((q[1] - foot) / highAt(p, u), 0), 1)];
};
/** From afar: the sheets side by side, as sheets() lays them, of light `light`. */
const sheeted =
  (p: Panel, light: number): Paint =>
  q => {
    const [u, v] = place(p, q);
    return [u / REVET.sheet.wide + (p.s % 2), 2 * (0.02 + 0.96 * v), WEAR.sheet, light];
  };
/** From afar: the cloth, darker toward the foot. */
const clothed =
  (p: Panel, light: number): Paint =>
  q => {
    const [u, v] = place(p, q);
    const at = 2 * hash(p.s, 0, 385);
    return [(2 * u) / WEAR.tile + at, 4 * v, WEAR.cloth, light * (0.45 + 0.6 * v)];
  };

/** The earth itself, behind everything, up to the bank's lip; from far off painted as its revetment of `kind`, which it is then. */
const soil = (o: Steps, p: Panel, kind: Kind, sun: Vec3, climbs = false, hidden = false) => {
  const q = [
    on(p, 0, -0.15, 0),
    on(p, p.l, -0.15, 0),
    on(p, p.l, p.high[1], 0),
    on(p, 0, p.high[0], 0),
  ];
  const { near, far, rough } = tileOf(o, p);
  const bare = soiled(muddied(SOIL, p.foot[0], 1.8, 0.6));
  if (!hidden) {
    face(far, q, p.n, bare);
    if (climbs) {
      backing(p, w => face(near, w, p.n, bare));
    } else {
      face(near, q, p.n, bare);
    }
  }
  const { wood, rest } = REVET.rough;
  const paint =
    kind === 'boards'
      ? timber(on(p, 0, 0.5, 0), on(p, p.l, 0.5, 0), wood, p.s)
      : kind === 'sheets'
        ? sheeted(p, rest)
        : clothed(p, rest);
  // Turned away from the sun, it casts from its front and, but for boards, over the lip as it stands; toward it, from the earth, or it would shade itself.
  const away = dot(p.n, sun) < 0.05;
  const out = away ? REVET.proud[0] : 0;
  const up = away && kind !== 'boards' ? REVET.proud[1] : 0;
  const w = [
    on(p, 0, -0.15, out),
    on(p, p.l, -0.15, out),
    on(p, p.l, p.high[1] + up, out),
    on(p, 0, p.high[0] + up, out),
  ];
  face(rough, w, p.n, paint);
  lid(o, p, w[3], w[2]);
};

/**
 * The mud splashed up the wall's foot and washed down from it: a slope from the wall to the floor, uneven, run out
 * at the ends of the run (`first`, `last`) and up a ramp, where the wall is low.
 */
const splash = (o: Steps, p: Panel, first: boolean, last: boolean) => {
  const [mx, , mz] = on(p, p.l / 2, 0, 0.3);
  if (stepRects.some(([x0, z0, x1, z1]) => mx > x0 && mx < x1 && mz > z0 && mz < z1)) {
    return;
  }
  const { high, out, each } = MUD.splash;
  const n = Math.max(1, Math.ceil(p.l / each));
  const { near, far } = tileOf(o, p);
  const rows = Array.from({ length: n + 1 }, (_, k): Vec3[] => {
    // The same where two panels meet.
    const [x, , z] = on(p, (p.l * k) / n, 0, 0);
    const h = (c: number) => hash(Math.round(x * 64), Math.round(z * 64), 460 + c);
    const u = (p.l * k) / n;
    const end = (first && k === 0) || (last && k === n);
    const all = Math.min(Math.max(highAt(p, u) - 0.3, 0) / 1.2, 1) * (end ? 0.25 : 1);
    const up = (high[0] + (high[1] - high[0]) * h(0) * h(1)) * all;
    const foot = on(p, u, 0, (out[0] + (out[1] - out[0]) * h(2)) * all + 0.1);
    return [on(p, u, up, 0.02), [foot[0], mudTop(foot[0], foot[2]) - 0.02, foot[2]]];
  });
  // Soaked up the wall, the floor's own tone at its foot.
  const paint: Paint = q => {
    const [r, g, l, b] = muddy(q[0], q[2]);
    return rows.some(([top]) => top === q)
      ? [MUD.wet[0] * 1.25, MUD.wet[1] * 1.25, l, MUD.wet[2] * 1.25]
      : [r, g, l, b];
  };
  for (let k = 0; k < n; k++) {
    const q = [rows[k][1], rows[k + 1][1], rows[k + 1][0], rows[k][0]];
    const m = unit([p.n[0], 1.2, p.n[2]]);
    for (const to of [near, far]) {
      face(to, q, m, paint);
    }
  }
};

/** A bank's low end by the floor, no revetment on it: the earth cut straight, down to nothing. */
const crumbled = (o: Steps, p: Panel, sun: Vec3) => {
  const { bare } = tileOf(o, p);
  const n = unit([p.n[0], 0.5, p.n[2]]);
  backing(p, q =>
    face(bare, q, n, c => {
      const [r, g, b] = earth(c[0], c[2], 1, 0.3);
      return [r, g, mudLayer(1), b];
    }),
  );
  soil(o, p, 'boards', sun, true, true);
};

/** A post `u` m along, standing `out` m off the wall, up over the bank. */
const post = (o: Steps, p: Panel, u: number, out: number, s: number) => {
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
const picket = (o: Steps, p: Panel, u: number, out: number, s: number) => {
  const h = hash(p.s, s, 367);
  const top = highAt(p, u) + 0.05 + 0.2 * h;
  const [a, b] = [on(p, u, -0.1, out), on(p, u + 0.02 * (h - 0.5), top, out)];
  bar(o, a, b, p.t, 0.03, 0.008, soiled(flat(SHEET.picket)), 0, p.n);
  bar(
    o,
    on(p, u, -0.1, out + 0.02),
    on(p, u, top, out + 0.02),
    p.t,
    0.008,
    0.02,
    soiled(flat(SHEET.picket)),
    0,
    p.n,
  );
};

const boards = (o: Steps, p: Panel) => {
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
      // Muddied and soaked toward the foot.
      TIMBER.board * (1 + TIMBER.wander * k(4)) * (0.5 + 0.5 * Math.min(v / 0.95, 1)),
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

const sheets = (o: Steps, p: Panel) => {
  const { wide, rib, deep } = REVET.sheet;
  const n = Math.max(1, Math.round(p.l / wide));
  const w = p.l / n;
  for (let i = 0; i < n; i++) {
    const h = (k: number) => hash(p.s * 13 + i, k, 377);
    const out = 0.026 + 0.014 * (i % 2);
    const ribs = Math.max(1, Math.round((w + 0.06) / rib));
    const m = 4 * ribs;
    const lift = 0.07 * (h(0) - 0.4);
    // One of the texture's two sheets, one way round or the other, never the same as the last.
    const which = (p.s + i + +(h(1) < 0.3)) % 2;
    const back = h(2) < 0.5;
    const light = 0.82 + 0.3 * h(3);
    const U = (j: number) => Math.min(i * w - 0.03 + ((w + 0.06) * j) / m, p.l);
    const at = (j: number, r: number): Vert => {
      const u = Math.max(U(j), 0);
      const v = -0.1 + (highAt(p, u) + 0.05 + lift) * (r / 2) + 0.1 * (r / 2);
      const a = (j * Math.PI) / 2;
      const q = on(p, u, v, out + deep * Math.cos(a));
      const slope = (deep * Math.sin(a) * 2 * Math.PI) / rib;
      const k = Math.hypot(1, slope);
      const nn: Vec3 = [(p.n[0] + p.t[0] * slope) / k, 0, (p.n[2] + p.t[2] * slope) / k];
      const dark = (0.72 + 0.28 * (r / 2)) * (0.86 + 0.14 * Math.cos(a)) * light;
      const across = 0.02 + 0.96 * (back ? 1 - j / m : j / m);
      return [q, nn, [which + across, 2 * (0.02 + 0.48 * r), dark]];
    };
    const { near, far } = tileOf(o, p);
    grid(near, m, 2, at, WEAR.sheet);
    // From afar its crests and troughs alone, a flat flank from one to the next lit by its own slope.
    for (let f = 0; f < 2 * ribs; f++) {
      const flank = (j: number, r: number): Vert => {
        const [q, , c] = at(2 * (f + j), r);
        return [q, at(2 * f + 1, r)[1], c];
      };
      grid(far, 1, 2, flank, WEAR.sheet);
    }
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
    soiled(flat(SHEET.picket)),
    0,
    p.n,
  );
};

const cloth = (o: Steps, p: Panel) => {
  const { each, belly, sag } = REVET.cloth;
  const n = Math.max(1, Math.round(p.l / each));
  const w = p.l / n;
  const [I, J] = [5, 4];
  const { near, far } = tileOf(o, p);
  const top = (u: number) => highAt(p, u) + 0.03;
  for (let i = 0; i < n; i++) {
    const h = (k: number) => hash(p.s * 17 + i, k, 383);
    const out = (a: number, b: number) =>
      0.005 +
      belly *
        (0.7 + 0.6 * h(0)) *
        Math.sin(Math.PI * a) ** 0.7 *
        Math.sin(Math.PI * Math.min(1.25 * b + 0.05, 1)) ** 0.6 +
      sag * Math.sin(Math.PI * a) * Math.sin(7 * b + 5 * a * (h(2) - 0.5) + 6 * h(3));
    const at = (a: number, b: number) => {
      const u = (i + a) * w;
      return on(p, u, -0.1 + (top(u) + 0.1) * b, out(a, b));
    };
    const vert = (a: number, b: number): Vert => {
      const [x, y] = [a / I, b / J];
      const du = (out(Math.min(x + 0.05, 1), y) - out(Math.max(x - 0.05, 0), y)) / (0.1 * w);
      const dv = (out(x, Math.min(y + 0.05, 1)) - out(x, Math.max(y - 0.05, 0))) / 0.2;
      const l = Math.hypot(1, du, dv);
      const nn: Vec3 = [(p.n[0] - p.t[0] * du) / l, -dv / l, (p.n[2] - p.t[2] * du) / l];
      // Two tiles of the texture up the wall, the lower its muddy one; from its own place along it, one way round or the other.
      const k = (0.72 + 0.28 * Math.min(1.6 * y, 1)) * (0.84 + 0.3 * h(1));
      const along = (h(4) < 0.5 ? -1 : 1) * ((x * w) / WEAR.tile) + 2 * h(5) + 1;
      return [at(x, y), nn, [2 * along, 4 * y, k]];
    };
    const half = J / 2;
    for (const [from, layer] of [
      [0, WEAR.foot],
      [half, WEAR.cloth],
    ]) {
      grid(near, I, half, (a, b) => vert(a, from + b), layer);
      grid(far, I, half / 2, (a, b) => vert(a, from + 2 * b), layer);
    }
    picket(o, p, Math.max(i * w, 0.04), 0.03, i);
    // The mesh's wires across it: three, tied to the pickets.
    const tie = (a: [number, number], b: [number, number], side: Vec3) => {
      const [q, r] = [a, b].map(c => along(at(...c), p.n, 0.014));
      wire(near, q, r, side, 0.008, p.n, flat(SHEET.mesh));
      wire(far, q, r, side, 0.008, p.n, flat(SHEET.mesh));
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

/** The revetment along each run, the sun in the direction `sun`. */
export const revet = (o: Steps, all: Run[], sun: Vec3) => {
  all.forEach((run, q) => {
    const { total, point } = walk(run);
    const kind = kindOf(run, total);
    const curved = run.length > 3;
    const at = (d: number): [number, number] => point(d).slice(0, 2) as [number, number];
    // Along a curve in short lengths, or their chords would stand in the floor.
    // Up a ramp too, where the wall comes down with the bank.
    const [[ax, az], [bx, bz]] = [at(0), at(total)];
    const deep = Math.min(dug(ax, az), dug(bx, bz));
    const climbs = deep < 1 && total > 2;
    const long = climbs ? REVET.ramp : curved ? 1.05 : REVET.board.long;
    const n = Math.max(1, Math.round(total / long));
    const ps = Array.from({ length: n }, (_, k) =>
      panel(at((total * k) / n), at((total * (k + 1)) / n), 100 * q + k),
    ).filter(p => Math.max(...p.high) > 0.01);
    const low = climbs || ps.some(p => Math.max(...p.high) < REVET.low);
    if (kind === 'cells' && !low && total > 1.4) {
      ps.forEach(p => soil(o, p, kind, sun));
      ps.forEach((p, k) => splash(o, p, !k, k === ps.length - 1));
      cells(o, ps);
      return;
    }
    ps.forEach((p, i) => {
      // Low at an end, the earth alone, down to nothing at a ramp's mouth: no edge and no plank stands open there.
      if (Math.min(...p.high) < REVET.plain) {
        crumbled(o, p, sun);
        return;
      }
      splash(o, p, !i, i === ps.length - 1);
      const k = low || total < 1 || kind === 'cells' ? 'boards' : kind;
      soil(o, p, k, sun, deep < REVET.whole);
      ({ boards, sheets, cloth })[k](o, p);
    });
  });
};

/** Gabion cells two courses high, their faces on the walls' line. */
const cells = (o: Steps, ps: Panel[]) => {
  const half = GABION.half;
  ps.forEach(p => {
    const { near, far } = tileOf(o, p);
    const line: [number, number][] = [p.a, p.b].map(([x, z]) => [
      x - p.n[0] * (half - 0.05),
      z - p.n[2] * (half - 0.05),
    ]);
    const foot = Math.min(...p.foot);
    const high = Math.min(...p.high.map((h, k) => h + p.foot[k])) - foot;
    const course = high / 2;
    // What of them is in the earth behind the wall is left out: neither the eye nor the sun reaches it.
    const shown = (v: number[], k: number) => {
      const out = (v[k] - p.a[0]) * p.n[0] + (v[k + 2] - p.a[1]) * p.n[2];
      const y = v[k + 1];
      return out > -0.01 || (y > foot + high - 0.08 && y > spoilAt(v[k], v[k + 2])[0] - 0.01);
    };
    // Their cloth is the walls', their earth the mud's.
    const lined = (v: number[], k: number) => {
      const [r, g, l, b] = v.slice(k + 6, k + 10);
      if (l !== -1) {
        return;
      }
      const is = (c: number[]) =>
        Math.abs(g / r - c[1] / c[0]) + Math.abs(b / r - c[2] / c[0]) < 1e-6;
      if (is(GABION.cloth)) {
        const u = (v[k] - p.a[0]) * p.t[0] + (v[k + 2] - p.a[1]) * p.t[2];
        const at = 2 * hash(p.s, v[k + 1] > foot + course ? 1 : 0, 387);
        const to = [(2 * u) / WEAR.tile + at, (2 * (v[k + 1] - foot)) / WEAR.tile, WEAR.cloth];
        v.splice(k + 6, 4, ...to, ((1.9 * r) / GABION.cloth[0]) * 0.55);
      } else if (is(GABION.earth)) {
        v[k + 8] = mudLayer(1);
      }
    };
    for (const [to, plain] of [
      [near, false],
      [far, true],
    ] as const) {
      const v: number[] = [];
      gabion(v, line, course, () => foot, 1200 + p.s, plain);
      gabion(v, line, course + 0.04, () => foot + course, 1700 + p.s, plain);
      for (let i = 0; i < v.length; i += 3 * STRIDE) {
        if ([0, 1, 2].some(k => shown(v, i + k * STRIDE))) {
          [0, 1, 2].forEach(k => lined(v, i + k * STRIDE));
          to.push(...v.slice(i, i + 3 * STRIDE));
        }
      }
    }
    // The baskets' wire over the cloth, which the ring's thin cells go without.
    const tie = (a: Vec3, b: Vec3, side: Vec3) =>
      [near, far].forEach(o => wire(o, a, b, side, 0.007, p.n, flat(SHEET.mesh)));
    const y = (v: number) => foot - p.foot[0] + v;
    for (const v of [0.25, 0.55, 0.85, 1.45, 1.75, 2.05]) {
      tie(on(p, 0.05, y(v), 0.068), on(p, p.l - 0.05, y(v), 0.068), [0, 1, 0]);
    }
    const n = Math.max(2, Math.round(p.l / 0.27));
    for (let i = 1; i < n; i++) {
      const u = (p.l * i) / n;
      tie(on(p, u, y(-0.05), 0.066), on(p, u, y(high - 0.03), 0.066), p.t);
    }
  });
};
