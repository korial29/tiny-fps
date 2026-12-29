// The Krigare ship's four lift pods: an eight-sided iron drum in a crown of teeth, its hub on struts, an ember engine
// slung under it. All of a pod tilts about its pivot, which the arm holds (arms.ts).
import { place } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { about } from '../../caves/ship/kit';
import { piece } from '../../emblem/emit';
import { mirrorX } from '../../shape/mirror';
import { sinHash2 } from '../../shape/sinhash';
import {
  ARM,
  BLACK,
  BLADE,
  BRASS,
  EMBER,
  GUN,
  IRON,
  POD,
  RUST,
  SHELL,
  STEEL,
  WORNED,
} from './data';
import { bar, hewn } from '../lathe';
import { PIVOT_Y, podFrames } from '../pods';
import { POD_Y } from '../../../shared/tactics/dropship/data';
import { box, plateOn, wedge } from '../solid';
import type { Quad } from '../solid';

const SIDES = 8;
const TURN = Math.PI / SIDES;

export const pods = (all: number[], lod: number, paint: number[], each?: number[][]) => {
  const [{ axes }] = podFrames();
  const right: number[] = [];
  const own: number[] = [];
  drum(own, lod, paint);
  if (lod) {
    engine(own, lod);
  }
  place(right, own, [0, 0, 0], [axes[0], axes[1], axes[2].map(v => -v) as Vec3], [0, 0, 0], 1);
  if (lod > 2) {
    // The boss the pivot's shaft turns in.
    const y = PIVOT_Y - POD_Y;
    bar(right, [-1.02, y, 0], [-ARM.pivot.x, y, 0], [0.27, 0.22], 8, IRON, true);
  }
  const left = mirrorX(right);
  podFrames().forEach(({ c }, i) => {
    const out = each?.[i] ?? all;
    for (const v of about(c[0] > 0 ? right : left, [-c[0], -c[1], -c[2]])) {
      out.push(v);
    }
  });
};

/** The point `d` out from the axis at the turn `a`, `x` along the circle there, `y` up. */
const at = (a: number, d: number, x: number, y: number): Vec3 => [
  d * Math.cos(a) - x * Math.sin(a),
  y,
  d * Math.sin(a) + x * Math.cos(a),
];
/** A face looking out from the axis: `w` half its width, between two heights. */
const outward = (a: number, d: number, w: number, [y0, y1]: readonly number[]): Quad => [
  at(a, d, -w, y0),
  at(a, d, w, y0),
  at(a, d, w, y1),
  at(a, d, -w, y1),
];

const drum = (o: number[], lod: number, paint: number[]) => {
  const { inner, wall, rim, tooth, hub } = POD;
  const top = rim[rim.length - 1][1];
  if (!lod) {
    const far = [
      [1.17, -0.4],
      [1.17, 0.26],
      [inner, top],
    ] as const;
    hewn(o, far, 6, 0, k => (k ? paint : GUN));
    hewn(
      o,
      [
        [inner, top - 0.02],
        [0, top - 0.02],
      ],
      4,
      TURN,
      () => BLACK,
    );
    return;
  }
  const fine = lod > 2;
  hewn(o, fine ? wall : wall.slice(1), SIDES, TURN, k =>
    fine && !k ? BLACK : fine && k === 1 ? SHELL : GUN,
  );
  hewn(o, rim, SIDES, TURN, k => paint.map(c => c * (k ? 1.1 : 0.85)));
  hewn(
    o,
    [
      [inner, top],
      [inner, wall[0][1]],
    ],
    SIDES,
    TURN,
    () => SHELL,
  );
  for (let k = 0; k < SIDES; k++) {
    // The crown's teeth, on its corners: worn to the steel at their ends.
    const a = TURN + (k * Math.PI) / 4;
    const { r, w, h, tip } = tooth;
    const tone = 1 + 0.12 * (2 * sinHash2(k + 1, 31) - 1);
    const rgb = (k % 3 ? IRON : WORNED).map(c => c * tone);
    const [p, q] = [outward(a, r[0], w[0], h), outward(a, r[1], w[1], tip)];
    if (fine) {
      // Its face stands out of a chamfer all round.
      const m = outward(a, r[1] - 0.05, w[1] + 0.045, [tip[0] - 0.05, tip[1] + 0.05]);
      wedge(o, p, m, rgb, { but: [0, 1] });
      wedge(
        o,
        m,
        q,
        rgb.map(c => c * 1.25),
        { but: [0] },
      );
    } else {
      wedge(o, p, q, rgb, { but: [0, 2] });
    }
    if (!fine) {
      continue;
    }
    piece(
      o,
      [...outward(a, r[1] + 0.006, 0.035, [0.15, 0.22])],
      [Math.cos(a), 0, Math.sin(a)],
      BLACK,
    );
    // Between two teeth: a plate, a grille or a hatch.
    const b = a + TURN;
    const flat = 1.17 * Math.cos(TURN);
    if (k % 2) {
      plateOn(o, outward(b, flat, 0.25, [-0.26, 0.2]), k === 3 ? RUST : IRON, {
        from: [0, 0, 0],
        t: 0.05,
        lod,
        seed: 231 + k,
        wear: 0.6,
        rivets: 0.36,
      });
    } else {
      for (const y of [-0.18, -0.03, 0.12]) {
        const [s, t] = [
          outward(b, flat, 0.24, [y - 0.035, y + 0.045]),
          outward(b, flat + 0.05, 0.24, [y - 0.06, y - 0.03]),
        ];
        wedge(o, s, t, WORNED, { but: [0, 3, 5] });
      }
    }
  }
  // The hub, six-sided, on its struts.
  const [h0, h1] = hub.h;
  const core = [
    [hub.r[0], h0],
    [hub.r[0], (h0 + h1) / 2],
    [hub.r[1], h1],
  ] as const;
  hewn(o, fine ? core : core.slice(1), 5 + +fine, 0, k => (k ? STEEL : GUN));
  for (let k = 0; k < (fine ? 4 : 0); k++) {
    const a = (k * Math.PI) / 2 + TURN * 2;
    const [p, q] = [0.2, inner * 0.97].map(d => outward(a, d, 0.05, [-0.44, -0.24]));
    wedge(o, p, q, IRON, { but: [0, 1] });
  }
};

/** The engine: a hewn bell under the drum, its throat aglow; seen close its flaps, its pumps, its pipes. */
const engine = (o: number[], lod: number) => {
  const { engine: bell } = POD;
  const fine = lod > 2;
  const down = [...bell].reverse();
  // From its throat out, over its lip and up to its shoulder.
  const outer = fine ? down.slice(1) : [down[2], ...down.slice(3, 5)];
  hewn(o, outer, SIDES, TURN, k => (fine ? ([BLACK, STEEL, GUN, IRON][k] ?? GUN) : k ? IRON : GUN));
  const mouth = fine ? down[0] : down[2];
  hewn(
    o,
    [
      [0, mouth[1]],
      [mouth[0], mouth[1]],
    ],
    SIDES,
    TURN,
    () => EMBER,
    -2,
  );
  if (!fine) {
    return;
  }
  hewn(
    o,
    [
      [0.33, -0.86],
      [0.36, -0.98],
    ],
    SIDES,
    TURN,
    () => BLACK,
  );
  for (let k = 0; k < SIDES; k++) {
    // A rib on every corner of the bell.
    const a = TURN + (k * Math.PI) / 4;
    wedge(o, outward(a, 0.4, 0.035, [-0.97, -0.72]), outward(a, 0.475, 0.03, [-0.97, -0.8]), IRON, {
      but: [0],
    });
  }
  // A fuel pump each side, its pipe up to the drum.
  for (const s of [-1, 1]) {
    bar(
      o,
      [s * 0.72, -0.62, -0.2],
      [s * 0.72, -0.62, 0.22],
      [0.11, 0.11],
      7,
      s > 0 ? BRASS : GUN,
      true,
    );
    bar(o, [s * 0.72, -0.62, 0.1], [s * 0.86, -0.44, 0.16], [0.035, 0.035], 5, BLACK);
    box(o, [s * 0.65, -0.62, 0], [0.08, 0.14, 0.05], IRON);
  }
};

/** One fan's blades: four broad hatchets, their edges ground bright, on a six-sided nut. */
export const blades = (lod = 2): number[] => {
  const out: number[] = [];
  const { n, r } = BLADE;
  for (let k = 0; k < n; k++) {
    const a = (k * 2 * Math.PI) / n;
    /** Its section at `d` out: from x0 to x1 along the turn, pitched by `p`, `t` half as thick. */
    const end = (d: number, x0: number, x1: number, p: number, t: number): Quad => {
      const [c, s] = [Math.cos(p), Math.sin(p)];
      const put = (x: number, y: number) =>
        at(a, Math.sqrt(Math.max(0, d * d - x * x * c * c)), x * c - y * s, x * s + y * c);
      return [put(x0, -t), put(x1, -t), put(x1, t), put(x0, t)];
    };
    const [p, q] = [end(r[0], -0.08, 0.1, 0.6, 0.026), end(r[1], -0.27, 0.22, 0.27, 0.014)];
    wedge(out, p, q, GUN, { foot: 1, but: [0] });
    if (lod > 2) {
      const [s, t] = [
        end(0.4, 0.13, 0.17, 0.48, 0.014),
        end(r[1] - 0.002, 0.2, 0.262, 0.27, 0.009),
      ];
      wedge(out, s, t, STEEL, { foot: 1, but: [0] });
    }
  }
  if (lod > 2) {
    hewn(
      out,
      [
        [0.24, -0.04],
        [0.24, 0.09],
        [0.13, 0.17],
        [0.13, 0.23],
        [0, 0.23],
      ],
      6,
      0,
      k => [BLACK, IRON, STEEL, WORNED][k],
    );
  }
  return out;
};
