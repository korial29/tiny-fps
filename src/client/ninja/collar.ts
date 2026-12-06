// The ninja's collar (pads.ts places it on the chest at the neck's foot): brown leather standing round
// the back of the neck, open in front. The user, 2026-12-06: it read as a flat brown card; now its
// top edge is rolled into a thick round bead, its faces shade smoothly round the neck, and close up a
// row of short dark stitches runs under the bead and down each end.
import type { Vec3 } from '../mesh';

/**
 * His collar, standing round the back of the neck and open in front: how far round from the back it
 * goes each side (rad), its radius at its foot and how much wider at its top, its foot under the
 * neck's joint, and its height at the back and at its ends.
 */
export const COLLAR = { a: 2.5, r: 0.085, flare: 0.035, foot: -0.035, back: 0.12, end: 0.05 };
/** The ninja's collar (the user, 2026-11-13: vary the colours): brown cloth, matte. */
export const COLLAR_CLOTH = [0.3, 0.18, 0.1];
/** Its leather's thickness, and the radius of the bead rolled along its top (wider: it stands proud both sides). */
export const LEATHER = { thick: 0.007, bead: 0.0045 };
/**
 * The stitches, close up only: how far under the top and in from each end their row runs, each
 * stitch's length, the gap between two, its width, how far proud of the leather, how much it slants
 * (m, down along it), its shade of the leather (darker thread) and how many go down each end.
 */
export const STITCH = {
  under: 0.014,
  in: 0.009,
  len: 0.0045,
  gap: 0.0026,
  w: 0.0013,
  proud: 0.0006,
  slant: 0.0012,
  shade: 0.42,
  end: 2,
};
/** Shades: its outer face, the bead's crest (worn lighter), its inner face toward the neck. */
const [FACE, CREST, INNER] = [1, 1.14, 0.55];

/** Its height at `u` round it (-1 to 1). */
const height = (u: number) => COLLAR.back - (COLLAR.back - COLLAR.end) * u * u;

/** The collar at `u` round it and `dh` down from its top (m), `d` inside its outer face. */
const ring = (u: number, dh: number, d = 0): Vec3 => {
  const { a, r, flare, foot, back } = COLLAR;
  const h = Math.max(height(u) - dh, 0);
  const q = r + (flare * h) / back - d;
  return [q * Math.sin(u * a), foot + h, 0.008 + q * Math.cos(u * a)];
};

/**
 * Its section, from the outer face's foot up over the bead and down the inner face: [d inside the
 * outer face, dh down from its top, shade] each; a dh under 0 is a share of the way from the bead's
 * foot down to the collar's own foot (-1 the foot), as tall as the collar is there. `round` steps
 * round the bead's half circle, `rows` rows down each face (none: straight to the bead).
 */
const section = (round: number, rows: number): [number, number, number][] => {
  const { thick, bead } = LEATHER;
  const c = thick / 2;
  // A far one's faces go straight from their foot to the bead.
  const face = Array.from({ length: Math.max(rows, 1) }, (_, i) => -1 + i / Math.max(rows, 1));
  const arc = Array.from({ length: round + 1 }, (_, i): [number, number, number] => {
    const t = (i / round) * Math.PI;
    return [c - bead * Math.cos(t), bead * (1 - Math.sin(t)), FACE + (CREST - FACE) * Math.sin(t)];
  });
  return [
    ...face.map((f): [number, number, number] => [0, f, FACE]),
    ...(rows ? [[0, 3 * bead, FACE] as [number, number, number]] : []),
    ...arc,
    ...(rows ? [[thick, 3 * bead, INNER] as [number, number, number]] : []),
    ...face.reverse().map((f): [number, number, number] => [thick, f, INNER]),
  ];
};

const sub = (p: Vec3, q: Vec3): Vec3 => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
const cross = (p: Vec3, q: Vec3): Vec3 => [
  p[1] * q[2] - p[2] * q[1],
  p[2] * q[0] - p[0] * q[2],
  p[0] * q[1] - p[1] * q[0],
];
const dot = (p: Vec3, q: Vec3) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
const unit = (p: Vec3): Vec3 => {
  const k = Math.hypot(...p) || 1;
  return [p[0] / k, p[1] / k, p[2] / k];
};

/** Its pieces: columns round it, bead steps, face rows, and whether it is stitched. */
const LEVELS = [
  { cols: 8, round: 2, rows: 0, stitched: false },
  { cols: 16, round: 2, rows: 1, stitched: false },
  { cols: 32, round: 4, rows: 2, stitched: true },
];
const made: number[][] = [];

/**
 * The collar at rest on the chest's frame: triangles of [x, y, z, nx, ny, nz, shade], wound to face
 * their normals; at `level` 0 far, 1 near, 2 close (stitched).
 */
export const collar = (level: number) => (made[level] ??= make(level));

const make = (level: number) => {
  const { cols, round, rows, stitched } = LEVELS[level];
  const out: number[] = [];
  const tri = (p: Vec3[], n: Vec3[], shade: number[]) => {
    const flip = dot(cross(sub(p[1], p[0]), sub(p[2], p[0])), n[0]) < 0;
    (flip ? [0, 2, 1] : [0, 1, 2]).forEach(i => out.push(...p[i], ...n[i], shade[i]));
  };
  const quad = (p: Vec3[], n: Vec3[], shade: number[]) => {
    tri([p[0], p[1], p[2]], [n[0], n[1], n[2]], [shade[0], shade[1], shade[2]]);
    tri([p[0], p[2], p[3]], [n[0], n[2], n[3]], [shade[0], shade[2], shade[3]]);
  };
  const sec = section(round, rows);
  const low = 3 * LEATHER.bead;
  const at = (u: number, k: number, d = 0): Vec3 => {
    const [sd, dh] = sec[k];
    return ring(u, dh < 0 ? low - (height(u) - low) * dh : dh, sd + d);
  };
  /** The smooth normal at `u` and section point `k`: round the collar, and the mean of its two segments across. */
  const normal = (u: number, k: number): Vec3 => {
    const e = 1e-3;
    const along = sub(ring(Math.min(u + e, 1), 0.03), ring(Math.max(u - e, -1), 0.03));
    const [a, b] = [Math.max(k - 1, 0), Math.min(k + 1, sec.length - 1)];
    const across = sub(at(u, b), at(u, a));
    const n = unit(cross(along, across));
    // Out of the neck on the outer face.
    const out0 = unit([Math.sin(u * COLLAR.a), 0, Math.cos(u * COLLAR.a)]);
    const s = dot(unit(cross(along, sub(at(u, 1), at(u, 0)))), out0) < 0 ? -1 : 1;
    return [n[0] * s, n[1] * s, n[2] * s];
  };
  for (let c = 0; c < cols; c++) {
    const [u0, u1] = [(2 * c) / cols - 1, (2 * (c + 1)) / cols - 1];
    for (let k = 0; k + 1 < sec.length; k++) {
      quad(
        [at(u0, k), at(u0, k + 1), at(u1, k + 1), at(u1, k)],
        [normal(u0, k), normal(u0, k + 1), normal(u1, k + 1), normal(u1, k)],
        [sec[k][2], sec[k + 1][2], sec[k + 1][2], sec[k][2]],
      );
    }
  }
  // Its two ends, closed across the section: each point to the one facing it.
  for (const u of [-1, 1]) {
    const e = 1e-3;
    const n = unit(sub(ring(u, 0.03), ring(u - u * e, 0.03)));
    const m = sec.length - 1;
    for (let k = 0; k < m / 2; k++) {
      quad(
        [at(u, k), at(u, k + 1), at(u, m - k - 1), at(u, m - k)],
        [n, n, n, n],
        [0.7, 0.7, 0.7, 0.7],
      );
    }
  }
  if (stitched) {
    const { under, len, gap, w, proud, slant, shade } = STITCH;
    /** A stitch from (u0, dh0) to (u1, dh1) on the outer face, `proud` out of it. */
    const stitch = (u0: number, dh0: number, u1: number, dh1: number) => {
      const [p, q] = [ring(u0, dh0, -proud), ring(u1, dh1, -proud)];
      const e = 1e-3;
      const n = unit(
        cross(sub(ring(u0 + e, dh0), ring(u0 - e, dh0)), sub(ring(u0, dh0 - e), ring(u0, dh0 + e))),
      );
      const nn =
        dot(n, [Math.sin(u0 * COLLAR.a), 0, Math.cos(u0 * COLLAR.a)]) < 0
          ? (n.map(x => -x) as Vec3)
          : n;
      const side = unit(cross(nn, sub(q, p)));
      const h = w / 2;
      quad(
        [
          [p[0] - side[0] * h, p[1] - side[1] * h, p[2] - side[2] * h],
          [q[0] - side[0] * h, q[1] - side[1] * h, q[2] - side[2] * h],
          [q[0] + side[0] * h, q[1] + side[1] * h, q[2] + side[2] * h],
          [p[0] + side[0] * h, p[1] + side[1] * h, p[2] + side[2] * h],
        ],
        [nn, nn, nn, nn],
        [shade, shade, shade, shade],
      );
    };
    // Along under the bead: metres round it at that height, from end to end less STITCH.in.
    const radius = COLLAR.r + (COLLAR.flare * (COLLAR.back - under)) / COLLAR.back;
    const du = (m: number) => m / (radius * COLLAR.a);
    const span = 2 - 2 * du(STITCH.in);
    const n = Math.floor(span / du(len + gap));
    const lead = (span - n * du(len + gap) + du(gap)) / 2;
    for (let i = 0; i < n; i++) {
      const u0 = -1 + du(STITCH.in) + lead + i * du(len + gap);
      stitch(u0, under - slant / 2, u0 + du(len), under + slant / 2);
    }
    // Down each end, STITCH.in in from it, to near its foot.
    for (const s of [-1, 1]) {
      const u = s * (1 - du(STITCH.in));
      const foot = height(u) - 0.007;
      // Its foot is in the suit: the top few show.
      const m = Math.min(Math.floor((foot - under) / (len + gap)), STITCH.end);
      for (let i = 1; i <= m; i++) {
        const dh = under + i * (len + gap) - len / 2;
        stitch(u - (s * du(slant)) / 2, dh - len / 2, u + (s * du(slant)) / 2, dh + len / 2);
      }
    }
  }
  return out;
};
