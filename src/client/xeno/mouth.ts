import { face } from '../helmet/maths';
import type { Spot } from '../helmet/maths';
import { SHINE, TUBE_BLUE, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, turn } from '../rig';
import type { Quat } from '../rig';
import { CREST_LEN, domeAt } from './dome';
import { bindOf } from '../skin/pose';
import type { Out } from '../verts';
import { on } from './common';
import { ease } from '../shape/ease';
import { SINEW, strand, tubed } from './body';
import { JAW_UP, arcAt, edgeAt, faceZ, jawH, ramusAt, round } from './head';
import {
  BELLY,
  FANG,
  FANG_HOOK,
  HOSES,
  LOWER_FANG,
  STRANDS,
  TEETH_ROW,
  UPPER_FANG,
} from './data/mouth';
import { GUM, HEAD, TEETH, HEAD_UP, ARC } from './data/head';
import { SIDES } from './data/common';

export const belly = (out: Out, head: Vec3, q: Quat, lod: number) => {
  const rest = bindOf(0)[J.HEAD];
  const [K, N] = [
    [8, 8],
    [12, 10],
    [12, 10],
    [24, 18],
  ][lod];
  /** The angle of the carapace's edge round a section, from its top. */
  const rows = Array.from({ length: K + 1 }, (_, k) => {
    // Closer together toward the tip, as the dome's own rings.
    const z = CREST_LEN * Math.sin(((k / K) * Math.PI) / 2);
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
      face(out, HEAD, -1, [a, b, c]);
      face(out, HEAD, -1, [a, c, d]);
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
   * A fang (2026-12-08, the user: head reshaped after a reference sculpt; long curved silver-white
   * fangs, bigger at the front; they were cones and, in the middle, four human incisors, the user
   * 2026-11-25): a cone from `root` along `way`, `len` long and `r` thick at its root, its tip
   * curled `hook` of its length toward `curl`.
   */
  const fang = (root: Vec3, way: Vec3, curl: Vec3, len: number, r: number) =>
    strand(
      out,
      at,
      q,
      FANG.map(
        ([t]) =>
          root.map((v, i) => v + way[i] * len * t + curl[i] * len * FANG_HOOK * t * t) as Vec3,
      ),
      FANG.map(([, k]) => r * k),
      sides,
      TEETH,
      SHINE,
      false,
    );
  /** How much of a front tooth's size the tooth `x` out from the middle has: 1 at the front. */
  const front = (x: number) => Math.exp(-((x / TEETH_ROW.front) ** 2));
  /** The upper jaw's edge at x, a hair inside the face. */
  const gum = (x: number, r: number): Vec3 => [x, GUM + 0.003, faceZ(x, GUM + 0.004) + r];
  // The upper row, hung from the upper jaw's edge, each against the next, the lips drawn back off
  // them: long at the front, short at the corners, their tips curled back into the mouth.
  const [n, half] = [TEETH_ROW.upper, TEETH_ROW.half];
  for (let i = 0; i < n; i++) {
    const x = -half + (2 * half * (i + 0.5)) / n;
    const f = front(x);
    const [len, r] = [UPPER_FANG[0] + UPPER_FANG[1] * f, UPPER_FANG[2] + UPPER_FANG[3] * f];
    fang(gum(x, r * 0.6), unit([x * 0.6, -1, -0.12]), [0, 0, 1], len, r);
  }
  // The lower row, up out of the mandible round its arc, as long at the front, curled back too.
  for (let i = 0; i < TEETH_ROW.lower; i++) {
    const a = -TEETH_ROW.arc + (2 * TEETH_ROW.arc * (i + 0.5)) / TEETH_ROW.lower;
    const p = arcAt(a);
    const f = front(p[0]);
    const h = jawH(p[0]) - 0.002;
    const base = p.map((v, j) => v + JAW_UP[j] * h) as Vec3;
    // Less forward than the jaw hangs: square to it, they pointed out of the mouth.
    const way = unit([p[0] * 0.5, JAW_UP[1] + 0.7, JAW_UP[2]]);
    const [len, r] = [LOWER_FANG[0] + LOWER_FANG[1] * f, LOWER_FANG[2] + LOWER_FANG[3] * f];
    fang(base, way, [0, 0, 1], len, r);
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
    SINEW,
    -1,
    true,
    [0, 0, 1],
  );
  // Its lower lip, thin, round the mandible's upper outer edge.
  const lip = Array.from({ length: 17 }, (_, i) => arcAt(-1.45 + (2.9 * i) / 16));
  strand(
    out,
    at,
    q,
    lip.map(p => {
      const o = unit([p[0], 0, (p[2] - ARC[2]) * (ARC[0] / ARC[1]) ** 2]);
      const h = jawH(p[0]) - 0.0015;
      return p.map((v, j) => v + JAW_UP[j] * h + o[j] * 0.004) as Vec3;
    }),
    lip.map(p => 0.003 - 0.001 * (p[0] / ARC[0]) ** 2),
    SIDES[0][lod],
    SINEW,
    -1,
    true,
    [0, 1, 0],
  );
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
      const [pts, radii]: [Vec3[], number[]] = [[], []];
      for (let j = 0; j <= 8; j++) {
        const k = j / 8;
        const bow = Math.sin(Math.PI * k);
        pts.push([
          a[0] + (b[0] - a[0]) * k + s * 0.003 * bow,
          a[1] + (b[1] - a[1]) * k - 0.004 * bow,
          a[2] + (b[2] - a[2]) * k,
        ]);
        radii.push(r0 * (1 - 0.5 * bow));
      }
      strand(out, at, q, pts, radii, SIDES[0][lod], SINEW, -1, true, [0, 0, 1]);
    }
  }
};

/**
 * The ribbed tubes under its dome (the user, 2026-11-16: striated tubes on the dome's sides;
 * 2026-12-08, the user: head reshaped after a reference sculpt; a deep mass of lengthwise ribbed
 * tubes, stacked like hoses, from the cheek to the nape under the dome's lower edge, filling the gap
 * down to the neck), on the head joint: HOSES each side, stacked round the dome's section from just
 * under the carapace's edge down to its underside, half sunk in it and sinking wholly at both ends.
 */
export const hoses = (out: Out, head: Vec3, q: Quat, lod: number) => {
  const { count, steps, r: r0, from, to, low, shade, fan } = HOSES;
  const [m, K] = [count[lod], steps[lod]];
  if (!m) {
    return;
  }
  const rest = bindOf(0)[J.HEAD];
  const n = SIDES[1][lod];
  for (const s of [-1, 1]) {
    for (let j = 0; j < m; j++) {
      // The upper ones start further forward, on the cheek, and the lower ones end further back.
      const [z0, z1] = [from + 0.02 * j, CREST_LEN * (to - 0.03 * (m - 1 - j))];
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
        // little thicker or thinner than the next, as a bundle of hoses is.
        const e = Math.sin(Math.PI * t) ** 0.4;
        const r = r0 * (0.75 + 0.5 * ((j * 0.37) % 1)) * (0.5 + 0.5 * e) * (0.75 + 0.25 * spread);
        const off = r * (0.55 * e - 1.1 * (1 - e));
        pts.push([w * sn + nm[0] * off, c + h * cs + nm[1] * off - rest[1], z]);
        radii.push(r);
        ns.push(nm);
      }
      tubed(out, head, q, pts, radii, n, ns, shade, TUBE_BLUE);
    }
  }
};
