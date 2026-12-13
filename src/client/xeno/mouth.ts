import { face } from '../helmet/maths';
import type { Spot } from '../helmet/maths';
import { MOTTLED, SHINE, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, turn } from '../rig';
import type { Quat } from '../rig';
import { CREST_LEN, domeAt } from './dome';
import { CAP } from './data/dome';
import { bindOf } from '../skin/pose';
import type { Out } from '../verts';
import { on } from './common';
import { ease } from '../shape/ease';
import { strand, traced, tubed } from './body';
import { JAW_UP, arcAt, edgeAt, faceZ, jawH, ramusAt, round } from './head';
import {
  BELLY,
  FAR,
  HOSES,
  GUM_RISE,
  KINDS,
  LOWER,
  STRANDS,
  TEETH_ROW,
  TOOTH,
  GUMS,
  SAG,
  THROAT_COL,
  THROAT_DARK,
} from './data/mouth';
import { GUM, TEETH, HEAD_UP, ARC } from './data/head';
import { CHITIN_X, SIDES, TUBE_BLUE } from './data/common';

export const belly = (out: Out, head: Vec3, q: Quat, lod: number) => {
  const rest = bindOf(0)[J.HEAD];
  // Near and close, its throat under the jaw (far, hoses() draws the neck's mass).
  if (lod) {
    strand(out, head, q, THROAT_COL[0], THROAT_COL[1], SIDES[1][lod], THROAT_DARK, -1, false);
  }
  // Fewer far, where the tubes' mass covers it (2026-12-08: the far xenomorph under 11 000).
  const [K, N] = [
    [6, 6],
    [12, 10],
    [12, 10],
    [24, 18],
  ][lod];
  /** The angle of the carapace's edge round a section, from its top. */
  const rows = Array.from({ length: K + 1 }, (_, k) => {
    // Closer together toward the tip, as the dome's own rings.
    // To the dome's end cap (CAP): past it, it showed under the cap's end.
    const z = CREST_LEN * CAP * Math.sin(((k / K) * Math.PI) / 2);
    const [c, w, h] = domeAt(z);
    const a0 = edgeAt(z);
    const e = Math.min(z / 0.04, 1);
    const g = BELLY * (0.35 + 0.65 * e * e * (3 - 2 * e));
    return Array.from({ length: N + 3 }, (_, i): Spot => {
      // From the edge on one side, under, to the other; before and after, turned in.
      const inn = i == 0 || i == N + 2;
      const t = Math.min(Math.max((i - 1) / N, 0), 1);
      const a = a0 + (2 * Math.PI - 2 * a0) * t + (i ? (inn ? 0.1 : 0) : -0.1);
      const [sn, cs, gs, gc] = round(a);
      const m = unit([gs / Math.max(w, 1e-4), gc / Math.max(h, 1e-4), 0]);
      const off = w ? (inn ? -g : g) : 0;
      return [on(head, q, [w * sn + m[0] * off, c + h * cs + m[1] * off - rest[1], z]), turn(q, m)];
    });
  });
  for (let k = 0; k < K; k++) {
    for (let i = 0; i < N + 2; i++) {
      const [a, b, c, d] = [rows[k][i], rows[k][i + 1], rows[k + 1][i + 1], rows[k + 1][i]];
      face(out, CHITIN_X, -1, [a, b, c]);
      face(out, CHITIN_X, -1, [a, c, d]);
    }
  }
};

/**
 * The fine parts of its face, too thin for a shadow (soldier.ts keeps them out of the depth passes):
 * its steel teeth and the cords of sinew beside its mouth. Not far.
 */
export const teeth = (out: Out, head: Vec3, q: Quat, lod: number) => {
  if (!lod) {
    return;
  }
  const at = on(head, q, [0, HEAD_UP, 0]);
  const sides = SIDES[1][lod];
  /**
   * A tooth (2026-12-08, the user: near-human teeth, short incisors; they were long curved fangs):
   * the `i`th of a row of `n`, a short blunt cylinder from `root` along `way`, its crown a little
   * fuller than its neck, its edge flat or, a canine's, rounded; `k` scales it.
   */
  const tooth = (i: number, n: number, k: number, root: (r: number) => Vec3, way: Vec3) => {
    const [len, r, tip] = TOOTH[KINDS[Math.floor(Math.abs(i - (n - 1) / 2))]];
    const p = root(r * k * 0.6);
    strand(
      out,
      at,
      q,
      [0, 0.55, 1].map(t => p.map((v, j) => v + way[j] * len * k * t) as Vec3),
      [0.85, 1, 0.92].map(s => s * r * k),
      sides,
      TEETH,
      SHINE,
      tip,
    );
  };
  /** The upper jaw's edge at x, a hair inside the face. */
  const gum = (x: number, r: number): Vec3 => [x, GUM + 0.003, faceZ(x, GUM + 0.004) + r];
  // The upper row, hung from the upper jaw's edge, each against the next, the lips drawn back off them.
  const [n, half] = [TEETH_ROW.upper, TEETH_ROW.half];
  for (let i = 0; i < n; i++) {
    const x = -half + (2 * half * (i + 0.5)) / n;
    tooth(i, n, 1, r => gum(x, r), unit([x * 0.6, -1, -0.12]));
  }
  // The lower row, up out of the mandible round its arc.
  for (let i = 0; i < TEETH_ROW.lower; i++) {
    const a = -TEETH_ROW.arc + (2 * TEETH_ROW.arc * (i + 0.5)) / TEETH_ROW.lower;
    const p = arcAt(a);
    const h = jawH(p[0]) + GUM_RISE - 0.002;
    // Less forward than the jaw hangs: square to it, they pointed out of the mouth.
    const way = unit([p[0] * 0.5, JAW_UP[1] + 0.7, JAW_UP[2]]);
    tooth(i, TEETH_ROW.lower, LOWER, () => p.map((v, j) => v + JAW_UP[j] * h) as Vec3, way);
  }
  // Its upper gum, a band of sinew along the jaw's edge over the roots of the teeth.
  const band = Array.from({ length: 17 }, (_, i) => -(half + 0.004) + ((half + 0.004) * i) / 8);
  strand(
    out,
    at,
    q,
    // Half sunk in the face: proud of it, it read as a rod laid along the jaw.
    band.map(x => gum(x, 0.0016)),
    band.map(x => 0.0034 - 0.0016 * (x / (half + 0.004)) ** 2),
    SIDES[0][lod],
    GUMS,
    MOTTLED,
    true,
    [0, 0, 1],
  );
  // Its lower lip, thin, round the mandible's upper outer edge, drawn down off the teeth, then its
  // lower gum, bared, from the mandible's top up to the teeth's roots.
  const lip = Array.from({ length: 17 }, (_, i) => arcAt(-1.45 + (2.9 * i) / 16));
  for (const [up, out_, r, col, layer] of [
    [-0.0015, 0.004, 0.003, CHITIN_X, -1],
    [GUM_RISE / 2, 0, GUM_RISE / 2 + 0.001, GUMS, MOTTLED],
  ] as [number, number, number, number[], number][]) {
    strand(
      out,
      at,
      q,
      lip.map(p => {
        const o = unit([p[0], 0, (p[2] - ARC[2]) * (ARC[0] / ARC[1]) ** 2]);
        const h = jawH(p[0]) + up;
        return p.map((v, j) => v + JAW_UP[j] * h + o[j] * out_) as Vec3;
      }),
      lip.map(p => r - 0.001 * (p[0] / ARC[0]) ** 2),
      SIDES[0][lod],
      col,
      layer,
      true,
      [0, 1, 0],
    );
  }
  // Strands across the open cheek (the user, 2026-11-16: a head with more biomechanical detail;
  // 2026-11-24: stretched from the upper jaw to the lower one, the gap showing between them;
  // 2026-12-08, the user: head reshaped after a reference sculpt; thin strands from the upper lip
  // and cheek down to the lower jaw at the sides): STRANDS each side, sagging a little.
  for (const s of [-1, 1]) {
    for (const [x, y, t, r0] of STRANDS) {
      // Its upper end buried in the cheek: on the face, its round end was a knob there.
      const a: Vec3 = [s * x, y, faceZ(x, y) + r0 + 0.0015];
      const m = ramusAt(t, s);
      const b = m.map((v, j) => v + JAW_UP[j] * (jawH(m[0]) - 0.003)) as Vec3;
      traced(
        out,
        at,
        q,
        8,
        k => {
          const bow = Math.sin(Math.PI * k);
          return [0, 1, 2].map(
            j => a[j] + (b[j] - a[j]) * k + [s * 0.003, -SAG, 0][j] * bow,
          ) as Vec3;
        },
        k => r0 * (1 - 0.5 * Math.sin(Math.PI * k)),
        SIDES[0][lod],
        CHITIN_X,
        -1,
      );
    }
  }
};

/**
 * The ribbed tubes under its dome (the user, 2026-11-16: striated tubes on the dome's sides;
 * 2026-12-08, the user: head reshaped after a reference sculpt; a deep mass of lengthwise ribbed
 * tubes, stacked like hoses, from the cheek to the nape under the dome's lower edge, filling the gap
 * down to the neck), on the head joint: HOSES each side, stacked round the dome's section from just
 * under the carapace's edge down to its underside, part sunk in it and sinking wholly at both ends.
 */
export const hoses = (out: Out, head: Vec3, q: Quat, lod: number) => {
  const { count, steps, r: r0, from, to, low, shade, fan, stagger, trail, proud } = HOSES;
  const [m, K] = [count[lod], steps[lod]];
  const rest = bindOf(0)[J.HEAD];
  const n = SIDES[1][lod];
  if (!m) {
    // Far (2026-12-08, the user: an empty hollow under the dome over a thin neck): one dark mass
    // each side for the tubes, laid along the band they fill, and a neck as thick as the near one.
    for (const s of [-1, 1]) {
      const pts = Array.from({ length: 4 }, (_, i): Vec3 => {
        const z = from + ((CREST_LEN * to - from) * i) / 3;
        const [c, w, h] = domeAt(z);
        const [sn, cs] = round((s * (edgeAt(z) + HOSES.under + low)) / 2);
        return [w * sn, c + h * cs - rest[1], z];
      });
      strand(
        out,
        head,
        q,
        pts,
        [0.6, 1, 1, 0.6].map(k => k * FAR[0]),
        n,
        CHITIN_X,
        -1,
        false,
      );
    }
    strand(out, head, q, FAR[1], [FAR[2], FAR[2]], n, CHITIN_X, -1, false);
    return;
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < m; j++) {
      // The upper ones start further forward, on the cheek, and the lower ones end further back.
      const k = j / (m - 1);
      const [z0, z1] = [from + stagger[lod] * k, CREST_LEN * (to - trail[lod] * (1 - k))];
      const pts: Vec3[] = [];
      const radii: number[] = [];
      const ns: Vec3[] = [];
      for (let i = 0; i <= K; i++) {
        const t = i / K;
        const z = z0 + (z1 - z0) * t;
        // Fanned out from the cheek: packed round the band's middle at the front, spread over it
        // behind.
        const top = edgeAt(z) + HOSES.under;
        const spread = fan + (1 - fan) * ease(t * 2);
        const a = s * ((top + low) / 2 + (low - top) * ((j + 0.5) / m - 0.5) * spread);
        const [c, w, h] = domeAt(z);
        const [sn, cs, gs, gc] = round(a);
        const nm = unit([gs / w, gc / h, 0]);
        // Out of the skin over its middle, under it at its ends: grown out of the head. Each a
        // little thicker or thinner than the next, as a bundle of hoses is; the one under the edge
        // not the thinnest (2026-12-13: a dark slit opened under it).
        const e = Math.sin(Math.PI * t) ** 0.4;
        const r =
          r0 * (0.75 + 0.5 * ((j * 0.37 + 0.6) % 1)) * (0.5 + 0.5 * e) * (0.75 + 0.25 * spread);
        const off = r * (proud * e - 1.1 * (1 - e));
        pts.push([w * sn + nm[0] * off, c + h * cs + nm[1] * off - rest[1], z]);
        radii.push(r);
        ns.push(nm);
      }
      tubed(out, head, q, pts, radii, n, ns, shade, TUBE_BLUE);
    }
  }
};
