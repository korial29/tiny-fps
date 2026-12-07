import { JOINT as J } from '../../rig';
import { KIND } from '../../face/features';
import { FLESH, SHADE, section, nape, step, clamp } from '../head';
import { put } from './context';
import { tri } from './patch';
import type { Head } from './types';

export const ears = (hd: Head) => {
  const { s, tints } = hd;
  const { v, uvs } = s;
  const close = s.tier > 1;
  // The ears: a thin shell each, a hair into the head along its front, leaning back with the
  // nose's ridge and standing out of the head behind (the user, 2026-11-14). On its outer face
  // a rolled rim over the top and the back, the ridge inside it, the bowl in front sunk and in
  // shadow, a flap in front of the bowl, a soft lobe under it with no rim.
  const around = close ? 20 : 6;
  // Out from the bowl's middle to the rim on the outer face, round the rim, back on the inner.
  const RHO = close
    ? [
        0, 0.18, 0.32, 0.44, 0.54, 0.62, 0.69, 0.75, 0.8, 0.85, 0.9, 0.94, 0.98, 1.02, 0.97, 0.8,
        0.45, 0,
      ]
    : [0, 0.5, 0.72, 0.87, 1.02, 0.8, 0];
  /**
   * How near (u, v) is to a line through `pts`, 1 on it, by a bell `w` wide: the ridge inside
   * the rim (the antihelix) up from over the lobe, forking under the top into a branch up and
   * one forward.
   */
  const line = (u: number, v: number, pts: number[][], w: number) => {
    let d = Infinity;
    for (let q = 0; q + 1 < pts.length; q++) {
      const [[a, b], [c, e]] = [pts[q], pts[q + 1]];
      const l = clamp(((u - a) * (c - a) + (v - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2));
      d = Math.min(d, Math.hypot(u - a - l * (c - a), v - b - l * (e - b)));
    }
    return Math.exp(-((d / w) ** 2));
  };
  const BODY = [
    [0.003, -0.013],
    [0.009, -0.005],
    [0.0105, 0.005],
    [0.008, 0.012],
  ];
  const [UPPER, LOWER] = [
    [
      [0.008, 0.012],
      [0.0065, 0.02],
      [0.004, 0.025],
    ],
    [
      [0.008, 0.012],
      [0.002, 0.0108],
      [-0.005, 0.0092],
    ],
  ];
  const blob = (u: number, v: number, cu: number, cv: number, su: number, sv: number) =>
    Math.exp(-(((u - cu) / su) ** 2) - ((v - cv) / sv) ** 2);
  const RIM = RHO.indexOf(1.02);
  const [TILT, OUT] = [0.3, 0.38];
  /** Across the ear (back), along it (up), out of it: its frame, the right one's. */
  const across = [Math.sin(OUT), -Math.sin(TILT) * Math.cos(OUT), Math.cos(TILT) * Math.cos(OUT)];
  const along = [0, Math.cos(TILT), Math.sin(TILT)];
  const out = [
    along[1] * across[2] - along[2] * across[1],
    along[2] * across[0] - along[0] * across[2],
    along[0] * across[1] - along[1] * across[0],
  ];
  /** The head's side at height y, z: how far out, on the plain section. */
  const side = (y: number, z: number) => {
    const [rx, zf, zb, cz] = section(y);
    const back = z > cz;
    const e = back ? 2.1 : 1.9 + 0.45 * clamp((y - 1.59) / 0.07);
    const cs = (back ? -1 : 1) * Math.min(Math.abs(z - cz) / (back ? zb : zf), 1) ** (e / 2);
    return rx * nape(y, cs) * Math.max(1 - cs * cs, 0) ** (1 / e);
  };
  const [YC, ZF] = [1.679, -0.007];
  const root = [side(YC, ZF) - 0.0015, YC, ZF];
  for (const m of [1, -1]) {
    const rows = RHO.map((rho, r) =>
      Array.from({ length: around }, (_, i) => {
        const a = (2 * Math.PI * i) / around;
        const [cs, sn] = [Math.cos(a), Math.sin(a)];
        // The outline: wider at the top than at the lobe, its front edge flatter.
        const k = Math.min(rho, 1);
        // The outline: its top wide and round, its lobe smaller, a notch in its front edge
        // under the flap.
        const u =
          k *
          cs *
          (cs > 0
            ? 0.0165 * (1 + 0.16 * sn)
            : 0.0122 * (1 - 0.25 * Math.exp(-(((sn + 0.35) / 0.18) ** 2))));
        const vv = k * 0.031 * sn;
        const inner = r > RIM;
        // Where the rim rolls (not the lobe, not the front under the top, where the bowl opens
        // to the flap); the ridge inside it and its two branches, the hollow between them; the
        // bowl (its upper part over the rim's root, its lower and deeper part round the hole),
        // the flap in front of the hole and the bump facing it over the lobe, the notch between.
        const lobe = step(-0.012, -0.02, vv);
        const rim = (1 - lobe) * (1 - step(-0.003, -0.009, u) * step(0.011, 0.003, vv));
        const crus = line(
          u,
          vv,
          [
            [-0.0125, 0.0065],
            [-0.002, 0.0055],
          ],
          0.0022,
        );
        const ridge = Math.max(
          line(u, vv, BODY, 0.0024),
          line(u, vv, UPPER, 0.002),
          0.8 * line(u, vv, LOWER, 0.0018),
        );
        const fossa = blob(u, vv, 0.0015, 0.0185, 0.0045, 0.0042);
        const cymba = blob(u, vv, 0.001, 0.0045, 0.0055, 0.0028);
        const cavum = blob(u, vv, -0.0015, -0.0045, 0.0075, 0.0072);
        const hole = blob(u, vv, -0.0072, -0.004, 0.0024, 0.003);
        const flap = blob(u, vv, -0.0108, -0.0035, 0.0026, 0.004);
        const anti = blob(u, vv, 0.0028, -0.0128, 0.0032, 0.0026);
        const notch = blob(u, vv, -0.0055, -0.0125, 0.0025, 0.0022);
        const h = inner
          ? -0.0014 - 0.0016 * lobe - 0.004 * (1 - rho)
          : rho > 1
            ? 0
            : 0.0013 +
              0.0016 * lobe +
              rim *
                (0.0042 * Math.exp(-(((rho - 0.91) / 0.055) ** 2)) -
                  0.0022 * Math.exp(-(((rho - 0.79) / 0.045) ** 2))) +
              0.003 * ridge -
              0.0024 * fossa -
              0.0022 * cymba -
              0.0034 * cavum -
              0.0016 * hole -
              0.0012 * notch +
              0.0028 * flap +
              0.0022 * anti +
              0.0018 * crus;
        const [du, dv] = [u + 0.0125, vv];
        const p = [0, 1, 2].map(q => root[q] + across[q] * du + along[q] * dv + out[q] * h);
        // In shadow: the bowl, darkest down its hole, and the groove under the rim.
        const g = inner
          ? 0
          : Math.max(
              clamp(cavum * 1.5 - 0.3) * 0.8,
              0.95 * hole,
              0.55 * cymba,
              0.45 * fossa,
              0.6 * notch,
              0.5 * rim * Math.exp(-(((rho - 0.79) / 0.04) ** 2)),
            ) *
            (1 - 0.6 * ridge);
        return { p: [m * p[0], p[1], p[2]], o: [m * out[0], out[1], out[2]], g };
      }),
    );
    s.kind = KIND.EAR;
    // The two middles are a point each.
    const id = rows.map((row, r) => {
      let one: number | undefined;
      return row.map(q => {
        if (RHO[r] == 0 && one !== undefined) {
          return one;
        }
        const h = put(s, q.p, J.HEAD, J.HEAD, 0);
        tints[h] = [FLESH, SHADE, q.g];
        uvs[h] = undefined;
        return (one = h);
      });
    });
    s.kind = KIND.BODY;
    // One winding for the whole strip, the way that faces the outer face out.
    let flip: boolean | undefined;
    for (let r = 0; r + 1 < rows.length; r++) {
      for (let i = 0; i < around; i++) {
        const j = (i + 1) % around;
        for (const q of [
          [
            [r, i],
            [r, j],
            [r + 1, j],
          ],
          [
            [r, i],
            [r + 1, j],
            [r + 1, i],
          ],
        ]) {
          const [a, b, d] = q.map(([rr, ii]) => id[rr][ii]);
          if (new Set([a, b, d]).size < 3) {
            continue;
          }
          if (flip === undefined) {
            // tri() winds a, d, b; this is the outer face, near its middle.
            const [pa, pb, pd] = [a, b, d].map(h => [v[h * 6], v[h * 6 + 1], v[h * 6 + 2]]);
            const [e1, e2] = [pd.map((x, k) => x - pa[k]), pb.map((x, k) => x - pa[k])];
            const o = rows[r][i].o;
            flip =
              (e1[1] * e2[2] - e1[2] * e2[1]) * o[0] +
                (e1[2] * e2[0] - e1[0] * e2[2]) * o[1] +
                (e1[0] * e2[1] - e1[1] * e2[0]) * o[2] <
              0;
          }
          tri(hd, a, flip ? d : b, flip ? b : d, -1);
        }
      }
    }
  }
};
