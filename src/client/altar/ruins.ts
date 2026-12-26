// The nave's walls and covers (docs/KAZEHIME.md, "The nave"), in the masonry of the camps' ruins (seraph/ruins/),
// rimed as the Hyoko's own: walls broken off, walls with a lancet, the west arch, the piers' stumps with straw rope and
// charms round them, the fallen lengths of wall; between them balustrades half gone under ropes of paper charms.
import { DECK, EDGES, FALLEN_WALLS, FLOOR, PIERS, type Stretch } from '../../shared/altar/data';
import { LEVEL } from '../../shared/seraph/frame';
import type { Section } from '../../shared/seraph/ruins';
import type { Vec3 } from '../mesh';
import { cut } from '../open/kit';
import { BLOCKY } from '../seraph/matter';
import { rnd } from '../seraph/mesh';
import { block, turned } from '../seraph/ruins/block';
import { stone, type Frame } from '../seraph/ruins/frame';
import { laid } from '../seraph/ruins/pier';
import { section } from '../seraph/ruins/section';
import { LINE, RAIL } from './data';
import { pole, rope } from './kit';

const [X0, Z0, X1, Z1] = FLOOR;
/** The ruins' masonry is laid from the camps' floor up: this one's is higher. */
const UP = DECK - LEVEL.perch;

/** A side's frame, as the camps' walls' (seraph/ruins/frame.ts): s along it, y up from the camps' floor, d into it from its inner face. */
const frameOf = (side: Stretch['side']): Frame => {
  const map = (s: number, y: number, d: number, o: number): Vec3 =>
    side === 'north'
      ? [s, y + o * UP, o * Z0 - d]
      : side === 'south'
        ? [s, y + o * UP, o * Z1 + d]
        : side === 'west'
          ? [o * X0 - d, y + o * UP, s]
          : [o * X1 + d, y + o * UP, s];
  return {
    at: (s, y, d) => map(s, y, d, 1),
    dir: (s, y, d) => map(s, y, d, 0),
    box: (s0, y0, d0, s1, y1, d1) => {
      const [a, b] = [map(s0, y0, d0, 1), map(s1, y1, d1, 1)];
      return [
        [0, 1, 2].map(k => Math.min(a[k], b[k])) as Vec3,
        [0, 1, 2].map(k => Math.max(a[k], b[k])) as Vec3,
      ];
    },
  };
};

/** The section a stretch is drawn as: its broken top in three steps, its lancet beside its banner's place, or its arch. */
const sectionOf = ({ side, at: [a, b], kind, h }: Stretch, id: number): Section => {
  const base = { wall: 'back', at: [a, b] } as const;
  const l = b - a;
  if (kind === 'gate') {
    return { ...base, at: [a, b], arch: { h: 1.1, pier: 1.6, top: h } };
  }
  if (kind === 'window') {
    // The banner hangs on the half nearer the side's middle to the east, on the outer half to the west.
    const near = (a + b) / 2 < 100 === (side === 'west');
    const long = side === 'north' || side === 'south';
    const c = long ? (a + b) / 2 : near ? b - 2.6 : a + 2.6;
    return { ...base, at: [a, b], window: { c, w: 2.2, sill: 1.1, spring: h - 2, h } };
  }
  const flip = id % 2;
  const cuts = [a, a + l * (0.3 + 0.1 * rnd(id, 1)), a + l * (0.65 + 0.1 * rnd(id, 2)), b];
  const tops = flip ? [h - 0.5, h, h - 1] : [h - 1, h, h - 0.5];
  return { ...base, at: [a, b], steps: tops.map((t, i) => [cuts[i], cuts[i + 1], t]) };
};

/** A balustrade over [a, b], some of its bays fallen, and the ropes of charms on their poles over it. */
const rail = (o: number[], plain: number[], f: Frame, [a, b]: readonly number[], id: number) => {
  const { pitch, half, off, post, high, base, pale, broken } = RAIL;
  const floor = LEVEL.perch;
  /** A cut block of the balustrade, [s0, s1] along it, `d` half its depth. */
  const put = (s0: number, s1: number, y0: number, y1: number, d: number) => {
    const [lo, hi] = f.box(s0, floor + y0, off - d, s1, floor + y1, off + d);
    cut(o, lo, hi, stone([lo[0] * 1.7, lo[1], hi[2]], [0, 0.4, 1], false, 0.2), BLOCKY, 0.05);
  };
  const n = Math.max(1, Math.round((b - a) / pitch));
  const w = (b - a) / n;
  for (let i = 0; i <= n; i++) {
    const s = Math.min(b - half, Math.max(a + half, a + i * w));
    put(s - half, s + half, 0, post, half);
    put(s - half - 0.06, s + half + 0.06, post - 0.06, post + 0.08, half + 0.06);
    if (i === n) {
      break;
    }
    const [s0, s1] = [s + half, a + (i + 1) * w - half];
    put(s0, s1, 0, base, 0.17);
    const gone = rnd(id * 17 + i, 1) < broken;
    const m = Math.round((s1 - s0) / pale);
    for (let j = 0; j < m; j++) {
      const c = s0 + ((j + 0.5) * (s1 - s0)) / m;
      const top = gone ? base + (high[0] - base) * 0.75 * rnd(id * 31 + i * 7 + j, 2) : high[0];
      if (top - base > 0.12) {
        put(c - 0.085, c + 0.085, base, top, 0.085);
      }
    }
    if (!gone) {
      put(s0, s1, high[0], high[1], 0.2);
    } else {
      // Its handrail lies broken on the wall's thickness behind.
      const c = f.at((s0 + s1) / 2, floor + 0.17, off + 0.75);
      block(
        o,
        {
          c,
          ...turned(f.dir(1, 0, 0), [0, 1, 0], f.dir(0, 0, -1), 0.5 * (rnd(id + i, 3) - 0.5), 0.12),
          half: [(s1 - s0) * 0.34, 0.14, 0.2],
          bevel: 0.05,
          flanks: true,
          back: true,
        },
        (p, m2) => stone(p, m2, false, 0.4),
        BLOCKY,
      );
    }
  }
  const k = Math.max(1, Math.round((b - a) / LINE.pitch));
  const at = (i: number) => a + 0.35 + ((b - a - 0.7) * i) / k;
  const d = off + half + LINE.r + 0.08;
  for (let i = 0; i <= k; i++) {
    pole(plain, f.at(at(i), floor, d), LINE.high, LINE.r);
    if (i < k) {
      LINE.ropes.forEach((y, j) =>
        rope(
          plain,
          f.at(at(i), floor + y, d),
          f.at(at(i + 1), floor + y, d),
          LINE.sag * (1 + 0.4 * rnd(id + i, 5 + j)),
          LINE.rope,
          LINE.charm,
          id * 13 + i * 2 + j,
        ),
      );
    }
  }
};

/** Rope wound twice round a pier's stump, its charms on every face. */
const bound = (plain: number[], [x0, z0, x1, z1]: readonly number[], y: number, seed: number) => {
  const g = 0.1;
  const q: [number, number][] = [
    [x0 - g, z0 - g],
    [x1 + g, z0 - g],
    [x1 + g, z1 + g],
    [x0 - g, z1 + g],
  ];
  q.forEach(([x, z], i) => {
    const [u, v] = q[(i + 1) % 4];
    rope(plain, [x, y, z], [u, y, v], 0.12, 0.1, 0.62, seed + i);
    rope(plain, [x, y + 0.17, z], [u, y + 0.17, v], 0.1, 0.085, 0);
  });
};

/** Stones fallen at a cover's feet, low enough to walk over, and against its flanks. */
const fallen = (o: number[], [x0, z0, x1, z1]: readonly number[], seed: number) => {
  for (let i = 0; i < 14; i++) {
    const id = seed * 53 + i;
    const s = 0.1 + 0.16 * rnd(id, 1);
    const t = rnd(id, 2);
    const off = 0.12 + 0.5 * rnd(id, 3) ** 2;
    const c: Vec3 =
      i % 2
        ? [x0 + (x1 - x0) * t, DECK + s * 0.3, i % 4 < 2 ? z0 - off : z1 + off]
        : [i % 4 < 2 ? x0 - off : x1 + off, DECK + s * 0.3, z0 + (z1 - z0) * t];
    block(
      o,
      {
        c,
        ...turned(
          [1, 0, 0],
          [0, 1, 0],
          [0, 0, 1],
          6 * rnd(id, 4),
          0.5 * rnd(id, 5),
          0.4 * rnd(id, 6),
        ),
        half: [s, s * 0.6, s * 0.75],
        bevel: 0.03,
        flanks: true,
        back: true,
      },
      (p, m) => stone(p, m, false, 0.3),
      BLOCKY,
    );
  }
};

/** The broken edge of a fallen wall, up now: blocks still held by their mortar, higher toward one end. */
const crown = (o: number[], [x0, z0, x1, z1]: readonly number[], top: number, seed: number) => {
  let x = x0;
  for (let i = 0; x < x1 - 0.2; i++) {
    const id = seed * 67 + i;
    const w = Math.min(x1 - x, 0.5 + 0.4 * rnd(id, 1));
    let y = top;
    const rows = Math.round(2.4 * ((x - x0) / (x1 - x0)) + rnd(id, 2) - 0.4);
    for (let k = 0; k < rows; k++) {
      const h = 0.36 + 0.1 * rnd(id, 3 + k);
      block(
        o,
        {
          c: [
            x + w / 2 + 0.05 * rnd(id, 6 + k),
            y + h / 2,
            (z0 + z1) / 2 + 0.12 * (rnd(id, 9 + k) - 0.5),
          ],
          ...turned(
            [1, 0, 0],
            [0, 1, 0],
            [0, 0, 1],
            0.16 * (rnd(id, 12 + k) - 0.5),
            0.05 * rnd(id, 15),
          ),
          half: [w / 2 - 0.02, h / 2, ((z1 - z0) / 2) * (0.94 - 0.14 * k)],
          bevel: 0.06,
          flanks: true,
          back: true,
        },
        (p, m) => stone(p, m, false, 0.5),
        BLOCKY,
      );
      y += h;
    }
    x += w;
  }
};

/** What still stands of a pier over its last whole course: a few blocks of the next ones, a little askew. */
const broken = (o: number[], [x0, z0, x1, z1]: readonly number[], top: number, seed: number) => {
  let y = top;
  for (let k = 0; k < 3; k++) {
    const h = 0.42 - 0.06 * k;
    const n = 3 - k;
    for (let i = 0; i < n * n; i++) {
      const id = seed * 91 + k * 11 + i;
      if (rnd(id, 1) < 0.3 + 0.12 * k) {
        continue;
      }
      const w = (x1 - x0 - 0.5 * k - 0.2) / n;
      const c: Vec3 = [
        (x0 + x1) / 2 + ((i % n) - (n - 1) / 2) * w,
        y + h / 2,
        (z0 + z1) / 2 + (Math.floor(i / n) - (n - 1) / 2) * w,
      ];
      block(
        o,
        {
          c,
          ...turned([1, 0, 0], [0, 1, 0], [0, 0, 1], 0.25 * (rnd(id, 2) - 0.5), 0.05 * rnd(id, 3)),
          half: [w / 2 - 0.02, h / 2, w / 2 - 0.02],
          bevel: 0.06,
          flanks: true,
          back: true,
        },
        (p, m) => stone(p, m, false, 0.5),
        BLOCKY,
      );
    }
    y += h;
  }
};

export const ruins = (o: number[], plain: number[]) => {
  EDGES.forEach((e, id) => {
    const f = frameOf(e.side);
    if (e.kind === 'rail') {
      rail(o, plain, f, e.at, id + 1);
      return;
    }
    const s = sectionOf(e, id);
    for (let k = 0; k < (s.steps?.length ?? 1); k++) {
      section(o, s, k, false, id + 3, f);
    }
  });
  PIERS.forEach((c, i) => {
    const [x0, z0, x1, z1, h] = c;
    laid(o, [x0, DECK, z0], [x1, DECK + h, z1], false);
    broken(o, c, DECK + h, i + 1);
    fallen(o, c, i + 1);
    bound(plain, c, DECK + Math.min(h - 0.9, 3.3), i * 5);
  });
  FALLEN_WALLS.forEach((c, i) => {
    const [x0, z0, x1, z1, h] = c;
    laid(o, [x0, DECK, z0], [x1, DECK + h, z1], false);
    crown(o, c, DECK + h, i + 1);
    fallen(o, c, i + 11);
  });
};
