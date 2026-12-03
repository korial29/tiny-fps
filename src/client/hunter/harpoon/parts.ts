import { GILT, STRIDE, TWILL, mix, segment, solid, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { LINK, TUBE, loft, panel, rod } from '../../rover/mesh';
import { leather, silver } from '../constants';
import { disc, lathe } from './lathe';
import { harpoonFine } from './fine';

/** The Hunter's foldable, long-bolt rifle in right-hand grip space (muzzle points along -z). */
export const harpoons: { body: number[]; slide: number[]; stock: number[]; bolt: number[] }[] = [];
export const harpoonParts = (lod: 0 | 1 | 2) => {
  if (harpoons[lod]) {
    return harpoons[lod];
  }
  const body: number[] = [],
    slide: number[] = [],
    stock: number[] = [],
    bolt: number[] = [];
  const part = (out: number[], a: Vec3, b: Vec3, radii: number[], color: Vec3, aspect = 1) => {
    const length = Math.hypot(...sub(b, a));
    segment(out, solid(lod, length, radii, [0, 0]), a, b, [1, 0, 0], length, [1, aspect], color);
  };
  // Very dark green plates, their ridges a worn, lighter green, the grooves near black (the user,
  // 2026-11-24).
  const shell: Vec3 = [0.035, 0.07, 0.042];
  const ridge: Vec3 = [0.085, 0.15, 0.09];
  const iron: Vec3 = [0.018, 0.028, 0.021];
  const ivory: Vec3 = [0.72, 0.63, 0.72];
  // The open rear cradle receives the hollow sleeve as the rifle folds.
  // Its outer face is banded in `bands` alternating plates whose seams lead at the top and bottom,
  // the chevrons of the sleeve; the ends stay square to meet the cradle and the sleeve.
  const tube = (
    out: number[],
    rear: number,
    front: number,
    r: number,
    closed: boolean,
    bands = 1,
  ) => {
    const facets = lod > 1 ? 16 : lod ? 8 : 4;
    const point = (i: number, radius: number, j: number): Vec3 => {
      const angle = (Math.PI * i) / facets;
      const lead = j % bands ? 0.03 * Math.abs(Math.sin(angle)) : 0;
      const z = rear + ((front - rear) * j) / bands - lead;
      return [radius * Math.cos(angle), 0.09 - radius * Math.sin(angle), z];
    };
    const last = closed ? 2 * facets : facets;
    for (let i = 0; i < last; i++) {
      const away: Vec3 = sub(point(i + 0.5, r, 0), [0, 0.09, rear]);
      const inward: Vec3 = [-away[0], -away[1], 0];
      for (let j = 0; j < bands; j++) {
        const face = [
          point(i, r, j),
          point(i + 1, r, j),
          point(i + 1, r, j + 1),
          point(i, r, j + 1),
        ];
        panel(out, face, j % 2 ? ridge : shell, away);
      }
      const q = r - 0.006;
      panel(
        out,
        [point(i, q, 0), point(i + 1, q, 0), point(i + 1, q, bands), point(i, q, bands)],
        iron,
        inward,
      );
      for (const j of [0, bands]) {
        const end = [point(i, r, j), point(i + 1, r, j), point(i + 1, q, j), point(i, q, j)];
        panel(out, end, ridge, [0, 0, j ? front - rear : rear - front]);
      }
      if (!closed && (i === 0 || i === last - 1)) {
        const k = i && i + 1;
        const side = [point(k, r, 0), point(k, q, 0), point(k, q, bands), point(k, r, bands)];
        panel(out, side, ridge, [0, 1, 0]);
      }
    }
  };
  tube(slide, -0.52, -1.08, 0.038, true);

  // Smooth ribbed plating: P(a, s) at the angle a round the axis and s along it, normals by
  // differences, away from the row's centre (toward it for sign -1). A rib is graded from a dark
  // groove to a bright brass crest, so the relief reads without flat colour bands.
  const groove: Vec3 = [0.012, 0.026, 0.016];
  const skin = (
    out: number[],
    P: (a: number, s: number) => Vec3,
    angles: number[],
    along: number[],
    crest: (s: number) => number,
    sign = 1,
  ) => {
    const h = 1e-4;
    const wrap = angles[angles.length - 1] - angles[0] < 6;
    const rows = along.map(s => {
      const ring = angles.map(a => P(a, s));
      const mid = ring.reduce((m, p) => m.map((v, k) => v + p[k] / ring.length) as Vec3, [0, 0, 0]);
      const t = crest(s);
      const rgb = t < 0.5 ? mix(groove, shell, 2 * t) : mix(shell, ridge, 2 * t - 1);
      return angles.map((a, i): [Vec3, number[]] => {
        const u = sub(P(a + h, s), P(a - h, s));
        const v = sub(P(a, s + h), P(a, s - h));
        let m = unit([
          u[1] * v[2] - u[2] * v[1],
          u[2] * v[0] - u[0] * v[2],
          u[0] * v[1] - u[1] * v[0],
        ]);
        const o = sub(ring[i], mid);
        if (sign * (m[0] * o[0] + m[1] * o[1] + m[2] * o[2]) < 0) {
          m = [-m[0], -m[1], -m[2]];
        }
        return [ring[i], [...m, ...rgb]];
      });
    });
    const vertex = ([p, m]: [Vec3, number[]]) =>
      out.push(...p, m[0], m[1], m[2], m[3], m[4], -1, m[5]);
    const tri = (a: [Vec3, number[]], b: [Vec3, number[]], c: [Vec3, number[]]) => {
      const u = sub(b[0], a[0]);
      const v = sub(c[0], a[0]);
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const m = a[1];
      for (const q of n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0 ? [a, c, b] : [a, b, c]) {
        vertex(q);
      }
    };
    for (let r = 1; r < rows.length; r++) {
      for (let i = 0; i < angles.length - (wrap ? 0 : 1); i++) {
        const j = (i + 1) % angles.length;
        const [a, b, c, d] = [rows[r - 1][i], rows[r - 1][j], rows[r][i], rows[r][j]];
        tri(a, c, d);
        tri(a, d, b);
      }
    }
  };
  // Overlapping chevron plates every `period` from `from` toward -z: each rises from its front to a
  // sharp lip at its rear, then drops to the next. Rows sit just inside each plate's two ends, so
  // the drop is one thin, steep band graded from the bright lip to the dark groove.
  const period = 0.06;
  const rib = (s: number, from: number) => {
    const phase = ((from - s) / period) % 1;
    return (1 - phase) ** 0.7;
  };
  const rows = (from: number, to: number) =>
    Array.from({ length: Math.round((from - to) / period) }, (_, k) =>
      (lod > 1 ? [0.02, 0.25, 0.5, 0.75, 0.98] : lod ? [0.02, 0.5, 0.98] : [0.02, 0.98]).map(
        p => from - (k + p) * period,
      ),
    ).flat();
  const around = (n: number, half = false) =>
    Array.from({ length: half ? n + 1 : n }, (_, i) => ((half ? 1 : 2) * Math.PI * i) / n);
  /** Facets round the receiver and the sleeve, and round the receiver's open half. */
  const [ring, halfRing] = lod > 1 ? [20, 10] : lod ? [10, 5] : [6, 3];
  // The chevrons: each rib's top and bottom lead its flanks, fading out at the ribbed span's ends.
  const lead = (a: number, s: number, from: number, to: number) =>
    0.045 * Math.sin(a) ** 2 * Math.min(1, (from - s) / 0.04, (s - to) / 0.04);

  // The receiver: a fairing sloping down to the stock's neck, then a ribbed tube whose front half
  // is an open cradle showing the bolt.
  const receiver = (a: number, s: number): Vec3 => {
    const k = Math.min(1, Math.max(0, (s - 0.06) / 0.13));
    const f = k * k * (3 - 2 * k);
    const ribbed = s < 0.06 ? rib(s, 0.06) : 0;
    const r = 0.042 - 0.016 * f + 0.008 * ribbed;
    return [
      r * Math.cos(a),
      0.09 - 0.02 * f - r * Math.sin(a),
      s - (s < 0.06 ? lead(a, s, 0.06, -0.6) : 0),
    ];
  };
  const receiverCrest = (s: number) => (s < 0.06 ? rib(s, 0.06) : 0.5);
  const fairing = [0.19, 0.16, 0.13, 0.1, 0.08];
  skin(body, receiver, around(ring), [...fairing, ...rows(0.06, -0.12)], receiverCrest);
  skin(body, receiver, around(halfRing, true), rows(-0.12, -0.6), receiverCrest);
  const inner = (a: number, s: number): Vec3 => [
    0.039 * Math.cos(a),
    0.09 - 0.039 * Math.sin(a),
    s,
  ];
  skin(body, inner, around(halfRing, true), [-0.12, -0.6], () => 0, -1);
  // The fairing's end, a dark ring round the stock's neck.
  panel(
    body,
    [
      [-0.026, 0.07, 0.19],
      [0, 0.044, 0.19],
      [0.026, 0.07, 0.19],
      [0, 0.096, 0.19],
    ],
    iron,
    [0, 0, 1],
  );

  // The sleeve over the slide: a wide, ribbed lozenge swelling past the receiver and narrowing to
  // the muzzle, where the bolt leaves it.
  const sleeve = (a: number, s: number): Vec3 => {
    const t = (-0.6 - s) / 0.54;
    const swell = 0.04 + 0.04 * Math.sin(Math.PI * Math.min(1, Math.max(0, 1.3 * t))) ** 0.5;
    const r = swell + 0.012 * rib(s, -0.6);
    return [1.25 * r * Math.cos(a), 0.09 - 0.85 * r * Math.sin(a), s - lead(a, s, -0.6, -1.14)];
  };
  const sleeveRows = rows(-0.6, -1.14);
  skin(slide, sleeve, around(ring), sleeveRows, s => rib(s, -0.6));
  for (const z of [sleeveRows[0], sleeveRows[sleeveRows.length - 1]]) {
    const rim = around(ring).map(a => sleeve(a, z));
    for (let i = 0; i < rim.length; i++) {
      panel(slide, [rim[i], rim[(i + 1) % rim.length], [0, 0.09, z]], iron, [
        0,
        0,
        z < -1 ? -1 : 1,
      ]);
    }
  }
  // Raked dorsal spines along the sleeve, a triangle on each side of a thin keel.
  const spine = (out: number[], base: Vec3, length: number, color: Vec3) => {
    const [x, y, z] = base;
    const tip: Vec3 = [x, y + length, z + 0.6 * length];
    for (const side of [-1, 1]) {
      panel(out, [[x, y, z - 0.03], [x, y, z + 0.035], tip], color, [side, 0, 0]);
    }
  };
  // Each rooted on the sleeve's crest where it stands (it narrows toward the muzzle).
  for (let i = 0; i < (lod ? 4 : 2); i++) {
    const z = -0.7 - 0.11 * i;
    spine(slide, [0, sleeve((3 * Math.PI) / 2, z)[1] - 0.006, z], 0.07 - 0.008 * i, iron);
  }
  // Twin forked prongs flank the muzzle, each a flat blade ending in a hollow square socket.
  for (const side of [-1, 1]) {
    const blade = (z: number, x: number, w: number, h: number): Vec3[] => [
      [side * x, 0.09 + h, z],
      [side * (x + w), 0.09, z],
      [side * x, 0.09 - h, z],
      [side * (x - w), 0.09, z],
    ];
    const root = blade(-0.84, 0.07, 0.022, 0.04);
    const neck = blade(-1.2, 0.108, 0.014, 0.024);
    loft(slide, root, neck, [ridge], iron);
    const box = (z: number, s: number): Vec3[] => [
      [side * 0.108 - s, 0.09 + s, z],
      [side * 0.108 + s, 0.09 + s, z],
      [side * 0.108 + s, 0.09 - s, z],
      [side * 0.108 - s, 0.09 - s, z],
    ];
    loft(slide, box(-1.2, 0.024), box(-1.29, 0.02), [ridge], ridge, iron);
  }
  // An open lattice cage guards the bolt head: corner rails and square hoops of thin bars.
  const corners: [number, number][] = [
    [-1, 1],
    [1, 1],
    [1, -1],
    [-1, -1],
  ];
  const cage = (x: number, y: number, z: number): Vec3 => [0.042 * x, 0.095 + 0.042 * y, z];
  for (let i = 0; i < 4; i++) {
    const [x, y] = corners[i];
    rod(slide, lod > 1 ? TUBE : LINK, cage(x, y, -1.06), cage(x, y, -1.31), 0.006, ridge);
    for (const z of lod ? [-1.16, -1.24, -1.31] : [-1.31]) {
      const [u, v] = corners[(i + 1) % 4];
      rod(slide, lod > 1 ? TUBE : LINK, cage(x, y, z), cage(u, v, z), 0.005, ridge);
    }
  }
  // Offset the compact optic so the exposed bolt remains visible beside it. It rides high on a
  // tall post over the receiver's closed tube, behind the open cradle (the user, 2026-11-24: not
  // over the bolt), a dark green lens at each end.
  // Nearer (lod 1 and 2, the own view) it is turned round instead, below (harpoonFine()).
  const glass: Vec3 = [0.02, 0.12, 0.05];
  if (!lod) {
    part(body, [0.03, 0.075, -0.05], [0.076, 0.18, -0.05], [0.018, 0.016], iron);
    part(body, [0.076, 0.19, 0.085], [0.076, 0.19, -0.2], [0.035, 0.023, 0.023, 0.037], shell);
    part(body, [0.076, 0.19, 0.086], [0.076, 0.19, 0.09], [0.028, 0.027], glass);
    part(body, [0.076, 0.19, -0.201], [0.076, 0.19, -0.205], [0.031, 0.03], glass);
  }
  // A narrow sliding neck opens into the cheek rest and the broad shoulder pad.
  const stockSection = (z: number, top: number, bottom: number, w: number): Vec3[] => [
    [-w * 0.65, top, z],
    [w * 0.65, top, z],
    [w, top - 0.012, z],
    [w * 0.8, bottom + 0.01, z],
    [w * 0.5, bottom, z],
    [-w * 0.5, bottom, z],
    [-w * 0.8, bottom + 0.01, z],
    [-w, top - 0.012, z],
  ];
  const neck = stockSection(0.055, 0.087, 0.046, 0.022);
  const cheek = stockSection(0.235, 0.107, 0.044, 0.033);
  const heel = stockSection(0.39, 0.095, -0.049, 0.039);
  loft(stock, neck, cheek, [iron], iron);
  loft(stock, cheek, heel, [shell]);
  loft(stock, heel, stockSection(0.412, 0.097, -0.052, 0.04), [iron], undefined, iron);
  // Raised chevrons along each side of the stock between the cheek rest and the heel, pointing
  // toward the muzzle like the sleeve's (the user, 2026-11-24): each arm a strip standing out of
  // the side's slope, with its two walls.
  /** A point on the stock's side `side`, `t` from the cheek (0) to the heel (1), `v` from its top (0) to its bottom (1), `h` out of it. */
  const flank = (side: number, t: number, v: number, h: number): Vec3 => {
    const w = 0.033 + 0.006 * t;
    const top = 0.107 - 0.012 * t - 0.012;
    const bottom = 0.044 - 0.093 * t + 0.01;
    return [side * (w - 0.2 * w * v + h), top + (bottom - top) * v, 0.235 + 0.155 * t];
  };
  for (const side of [-1, 1]) {
    for (const apex of lod ? [0.18, 0.42, 0.66] : [0.3, 0.6]) {
      for (const [v0, v1] of [
        [0.12, 0.5],
        [0.5, 0.88],
      ]) {
        // The arm runs from the apex (v 0.5, t apex) back to the edge (t apex + 0.2).
        const tAt = (v: number) => apex + 0.2 * (Math.abs(v - 0.5) / 0.38);
        const [ta, tb] = [tAt(v0), tAt(v1)];
        const band = 0.07;
        const h = 0.0035;
        const out: Vec3 = [side, 0, 0];
        panel(
          stock,
          [
            flank(side, ta, v0, h),
            flank(side, tb, v1, h),
            flank(side, tb + band, v1, h),
            flank(side, ta + band, v0, h),
          ],
          ridge,
          out,
        );
        if (lod) {
          for (const [edge, to] of [
            [0, -1],
            [band, 1],
          ] as const) {
            panel(
              stock,
              [
                flank(side, ta + edge, v0, 0),
                flank(side, tb + edge, v1, 0),
                flank(side, tb + edge, v1, h),
                flank(side, ta + edge, v0, h),
              ],
              iron,
              [side * 0.3, 0, to],
            );
          }
        }
      }
    }
  }
  // The feed tube the next bolt slides into on reloading (harpoonFeed(); the user, 2026-11-25: it
  // went through the stock): a spine along the bolt's axis over the stock, from inside the receiver
  // to just past the heel, where a ridged lip opens into a dark bore. The bore ends on a dark disc
  // behind the heel's face, so the stock's own end never shows inside the hole.
  const [feedR, boreR, feedEnd] = [0.026, 0.019, 0.44];
  lathe(
    stock,
    [0, 0.095, 0],
    [0, 0, 1],
    [1, 0, 0],
    [
      [0.04, feedR],
      [feedEnd - 0.008, feedR, shell],
      [feedEnd, boreR, ridge],
    ],
    ring,
  );
  skin(
    stock,
    (a, s) => [boreR * Math.cos(a), 0.095 - boreR * Math.sin(a), s],
    around(ring),
    [feedEnd, 0.42],
    () => 0,
    -1,
  );
  disc(stock, [0, 0.095, 0.42], [0, 0, 1], [1, 0, 0], boreR, ring, groove);
  part(bolt, [0, 0.095, -0.1], [0, 0.095, -1.09], [0.015, 0.016, 0.014], ivory);
  part(bolt, [0, 0.095, -1.07], [0, 0.095, -1.24], [0.018, 0.024, 0.001], silver, 0.6);
  // Two swept barbs behind the point, flat in the horizontal plane and seen from both faces: thin
  // blades, their inner edge close along the outer (the user, 2026-11-25: finer, for realism).
  for (const side of [-1, 1]) {
    for (const up of [-1, 1]) {
      panel(
        bolt,
        [
          [0, 0.095, -1.2],
          [side * 0.045, 0.095, -1.08],
          [side * 0.027, 0.095, -1.11],
        ],
        silver,
        [0, up, 0],
      );
    }
  }
  // Lift the action as one piece above the thumb, including the stock throughout its travel.
  // Brushed, scratched bronze like the armour (TWILL), the ivory bolt plain gilt: the shell is kept
  // on the GPU in first person, so its brushing holds still on it (drawHarpoon()).
  const actionRise = 0.05;
  for (const piece of [body, slide, bolt, stock]) {
    for (let i = 0; i < piece.length; i += STRIDE) {
      piece[i + 1] += actionRise;
      piece[i + 8] = piece === bolt ? GILT : TWILL;
    }
  }
  // The pistol grip stays in the right palm beneath the raised shell.
  part(body, [0, -0.05, 0.022], [0, 0.04 + actionRise, -0.026], [0.016, 0.019, 0.02], leather);
  if (lod) {
    body.push(...harpoonFine(shell, ridge, iron, actionRise, lod > 1));
  }
  return (harpoons[lod] = { body, slide, stock, bolt });
};
