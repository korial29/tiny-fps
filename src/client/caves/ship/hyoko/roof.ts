// A temple's roof: two hollow slopes of ribbed tiles from a ridge down to eaves whose corners reach out and turn up,
// gilt along its edges, red rafters under it.
import type { Vec3 } from '../../../mesh';
import { HYOKO as H } from '../data';
import { beam, bent, paired, panel, pipe, stud, worn } from '../kit';
import type { ROOF } from './data';

type Shape = { readonly [K in keyof typeof ROOF]: number };

/** The right slope at `u` along it from the stern, `v` from the ridge (0) to the eave (1), `up` over it. */
export const slope =
  (s: Shape) =>
  (u: number, v: number, up = 0): Vec3 => {
    const e = Math.abs(2 * u - 1) ** 3;
    const eave = s.eave + s.lift * e;
    const ridge = s.ridge + s.lift * 0.62 * e;
    const w = s.w + s.reach * e;
    const over = Math.sign(1 - 2 * u) * s.reach * e * v;
    return [
      w * v,
      eave + (ridge - eave) * Math.max(0, 1 - v) ** s.hollow + up,
      s.z0 + (s.z1 - s.z0) * u + over,
    ];
  };

export const roof = (out: number[], s: Shape, n: number) => {
  const at = slope(s);
  const line = (v: number, up: number, k = n) =>
    Array.from({ length: k + 1 }, (_, i) => at(i / k, v, up));
  paired(out, o => {
    panel(o, n, 5, at, (i, j) => worn(H.tile, i, j, 0.1), {
      from: [0, -20, (s.z0 + s.z1) / 2],
      t: [-s.thick, 0],
      back: H.timber,
      edge: false,
    });
    // The tiles' ribs down the slope, a gilt cap at each one's foot.
    for (let i = 0; i < s.ribs; i++) {
      const u = (i + 0.5) / s.ribs;
      const r = s.thick * 0.42;
      const rib = Array.from({ length: 5 }, (_, k) => at(u, 0.04 + (k / 4) * 0.96, 0.008));
      beam(o, rib, [r * 2, r * 2], H.lacquer, { laid: true, open: true });
      const [a, b] = [rib[3], rib[4]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const d = b.map((v, k) => (v - a[k]) / l) as Vec3;
      stud(o, b, d, r * 1.7, H.gold);
      // The rafter under it.
      if (i % 2 === 0 && s.w > 1.5) {
        beam(
          o,
          [0.35, 0.55, 0.76, 0.97].map(v => at(u, v, -s.thick - 0.035)),
          [0.075, 0.075],
          H.red,
          { up: [0, -1, 0], laid: true, open: true },
        );
      }
    }
    // The eave's board and its gilt line; the gables' edges the same.
    beam(o, line(1, -s.thick * 0.7), [0.07, s.thick * 1.5], H.red);
    beam(o, line(1.003, s.thick * 0.35), [0.06, 0.045], H.gold, { open: true });
    for (const u of [0, 1]) {
      const edge = Array.from({ length: 8 }, (_, k) => at(u, k / 7, 0));
      beam(
        o,
        edge.map(([x, y, z]): Vec3 => [x, y - s.thick * 0.6, z + (u ? 0.03 : -0.03)]),
        [0.08, s.thick * 2],
        H.red,
        { open: true },
      );
      beam(
        o,
        edge.map(([x, y, z]): Vec3 => [x, y + s.thick * 0.5, z]),
        [0.13, 0.06],
        H.gold,
        { laid: true, open: true },
      );
      // The corner drawn up into a gilt tip.
      const [p, q] = [at(u, 0.9, 0.02), at(u, 1, 0.02)];
      const k = u ? -1 : 1;
      const big = s.thick / 0.09;
      pipe(
        o,
        bent(
          [
            p,
            q,
            [q[0] + 0.15 * big, q[1] + 0.13 * big, q[2] + 0.12 * k * big],
            [q[0] + 0.2 * big, q[1] + 0.34 * big, q[2] + 0.15 * k * big],
          ],
          3,
        ),
        t => 0.055 * big * (1 - t) ** 0.6 + 0.006,
        5,
        H.gold,
      );
    }
  });
  // The ridge: stacked tiles under a gilt cap, a crest at either end.
  const crown = line(0, 0, n);
  const big = s.thick / 0.09;
  beam(
    out,
    crown.map(([x, y, z]): Vec3 => [x, y + 0.05 * big, z]),
    [0.26 * big, 0.2 * big],
    H.lacquer,
  );
  beam(
    out,
    crown.map(([x, y, z]): Vec3 => [x, y + 0.17 * big, z]),
    [0.15 * big, 0.07 * big],
    H.gold,
  );
  for (const [i, k] of [
    [0, 1],
    [n, -1],
  ]) {
    const [, y, z] = crown[i];
    pipe(
      out,
      bent(
        [
          [0, y - 0.02, z - 0.3 * k * big],
          [0, y + 0.13 * big, z + 0.05 * k * big],
          [0, y + 0.26 * big, z + 0.17 * k * big],
          [0, y + 0.4 * big, z + 0.07 * k * big],
        ],
        3,
      ),
      t => 0.12 * big * (1 - t) ** 0.55 + 0.006,
      7,
      H.gold,
    );
  }
};
