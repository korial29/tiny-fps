// The shell's stones, once each, kept on the GPU (render/store.ts): 24 blocks of the great stair's
// old stone, curved round him, chipped, bevelled, a frame and some a rune carved in them, lit from behind; the
// splinters they break into; the loose rocks; the holes they leave in the floor. All made with the
// palace's chunk (warmShell()): no frame builds one. A mesh stands at the origin with its outside
// toward -z, as a yaw of 0 looks.
import { ROWS, STONES, stoneAt } from '../../../shared/boss/stones';
import { hash } from '../../../shared/maths/hash';
import { TEX } from '../../../shared/types';
import { STRIDE, cross, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { mesh } from '../../render/store';
import type { Mesh } from '../../render/store';
import type { Out } from '../../verts';
import { CUT, RAISE, ROCKS, RUNES, SCARS, SHARDS, SIZES, shadeOf } from './data';

/** A piece whose vertices from `run[0]` to `run[1]` are its light, painted each frame (Draw.c). */
export interface Lit {
  m: Mesh;
  run: [number, number];
}

const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

/** The triangle a, b, c on stone, flat, facing away from `from`; its texture laid across its flattest axis, shifted by `s`. */
const hewn = (out: Out, t: Vec3[], from: Vec3, light: number, s: number) => {
  const n = unit(cross(sub(t[1], t[0]), sub(t[2], t[0])));
  const mid = [0, 1, 2].map(i => (t[0][i] + t[1][i] + t[2][i]) / 3 - from[i]);
  const back = n[0] * mid[0] + n[1] * mid[1] + n[2] * mid[2] < 0;
  const f = back ? n.map(v => -v) : n;
  const [ax, ay, az] = f.map(Math.abs);
  const [u, v] = ax > ay && ax > az ? [2, 1] : ay > az ? [0, 2] : [0, 1];
  for (const p of back ? [t[0], t[2], t[1]] : t) {
    out.push(p[0], p[1], p[2], f[0], f[1], f[2]);
    out.push(CUT.k * p[u] + s, CUT.k * p[v] + 1.7 * s, TEX.STONE, light);
  }
};

/** A vertex of light, `k` of the piece's colour. */
const glow = (out: Out, p: Vec3, k: number) => {
  const c = shadeOf(k);
  out.push(p[0], p[1], p[2], 0, 1, 0, c, c, -2, c);
};

/** What draws a band between two rings of points, and a fan of one round its middle. */
type Tri = (t: Vec3[], k: [number, number, number]) => void;
const band = (a: Vec3[], b: Vec3[], tri: Tri, ka = 1, kb = 1) =>
  a.forEach((p, i) => {
    const j = (i + 1) % a.length;
    tri([p, a[j], b[j]], [ka, ka, kb]);
    tri([p, b[j], b[i]], [ka, kb, kb]);
  });
const cap = (a: Vec3[], mid: Vec3, tri: Tri, ka = 1, kb = 1) =>
  a.forEach((p, i) => tri([p, a[(i + 1) % a.length], mid], [ka, ka, kb]));

/** Stone `k`'s outline, in metres along its row and up, and its point there `d` metres out, `s` of its size. */
const shapeOf = (k: number) => {
  const { row } = stoneAt(k);
  const { w, h, d, lean } = SIZES[row];
  const R = ROWS[row].r;
  const rnd = (i: number, j: number) => hash(k * 17 + i, j, 71);
  const line: [number, number][] = [];
  const [x, y] = [w / 2, h / 2];
  const corners = [
    [-x, -y],
    [x, -y],
    [x, y],
    [-x, y],
  ];
  corners.forEach(([cx, cy], i) => {
    // Each corner chipped, then the middle of the edge after it, worn in.
    const c = lerp(CUT.chip[0], CUT.chip[1], rnd(i, 1) ** 2);
    const e = lerp(CUT.chip[0], CUT.chip[1], rnd(i, 2) ** 2);
    const [sx, sy] = [Math.sign(cx), Math.sign(cy)];
    const first: [number, number] = [cx, cy - sy * e];
    const second: [number, number] = [cx - sx * c, cy];
    line.push(...(i % 2 ? [first, second] : [second, first]));
    const [nx, ny] = corners[(i + 1) % 4];
    const off = CUT.worn * rnd(i, 3);
    const along = lerp(0.35, 0.65, rnd(i, 4));
    const [mx, my] = [lerp(cx, nx, along), lerp(cy, ny, along)];
    line.push(i % 2 ? [mx - sx * off, my] : [mx, my - sy * off]);
  });
  const at = (px: number, py: number, out: number): Vec3 => {
    const r = R + out * Math.cos(lean) - py * Math.sin(lean);
    const a = px / R;
    // A yaw's right is +x where it looks to -z.
    return [r * Math.sin(a), py * Math.cos(lean) + out * Math.sin(lean), R - r * Math.cos(a)];
  };
  const ring = (s: number, out: number, rough = 0): Vec3[] =>
    line.map(([px, py], i) => at(px * s, py * s, out + rough * (rnd(i, 5) - 0.7)));
  /** The outline drawn in by `m` metres. */
  const inset = (m: number, out: number): Vec3[] =>
    line.map(([px, py]) => at(px * (1 - (2 * m) / w), py * (1 - (2 * m) / h), out));
  return { row, d, at, ring, inset, rnd };
};

/** Stone `k`: its hewn faces, then its light (the back, the back of its sides, its rune). */
const carve = (out: Out, k: number, light: number) => {
  const { row, d, at, ring, inset, rnd } = shapeOf(k);
  const shift = 7 * rnd(0, 6);
  const mid = at(0, 0, 0);
  const tri: Tri = t => hewn(out, t, mid, light, shift);
  const front = d / 2;
  const seam = -d / 2 + d * CUT.lit;
  const rim = ring(1, front - CUT.bevel);
  band(ring(1, seam), rim, tri);
  const face = inset(CUT.bevel, front);
  band(rim, face, tri);
  const frame = ring(CUT.frame, front, CUT.rough);
  band(face, frame, tri);
  // The groove's walls face each other: each is turned from the solid beside it, not from the middle.
  const low = ring((CUT.frame + CUT.inner) / 2, front - CUT.groove);
  const boss = ring(CUT.inner, front, CUT.rough);
  const outer = at(0, 0, front - 1);
  band(frame, low, t => hewn(out, t, outer, light, shift));
  band(low, boss, t => hewn(out, t, outer, light, shift));
  const top = at(0, 0, front + 0.02);
  cap(boss, top, t => hewn(out, t, outer, light, shift));
  const solid = out.length / STRIDE;
  const shine: Tri = (t, ks) => t.forEach((p, i) => glow(out, p, ks[i]));
  const behind = ring(1, -d / 2);
  band(ring(1, seam), behind, shine, 0.12, 0.8);
  cap(behind, at(0, 0, -d / 2), shine, 0.8, 0.35);
  if (rnd(1, 6) < RUNES.has[row]) {
    const half = RUNES.wide / 2;
    const s = RUNES.size / 2;
    for (const [x0, y0, x1, y1] of RUNES.strokes[Math.floor(rnd(2, 6) * RUNES.strokes.length)]) {
      const l = Math.hypot(x1 - x0, y1 - y0);
      const [nx, ny] = [(-(y1 - y0) / l) * half, ((x1 - x0) / l) * half];
      const q = [
        at(x0 * s + nx, y0 * s + ny, front + 0.035),
        at(x0 * s - nx, y0 * s - ny, front + 0.035),
        at(x1 * s - nx, y1 * s - ny, front + 0.035),
        at(x1 * s + nx, y1 * s + ny, front + 0.035),
      ];
      shine([q[0], q[1], q[2]], [1, 1, 1]);
      shine([q[0], q[2], q[3]], [1, 1, 1]);
    }
  }
  return solid;
};

/** Stone `k` cracked through, all light: bright at its edges, veined to its middle. */
const crack = (out: Out, k: number) => {
  const { d, at, ring, rnd } = shapeOf(k);
  const shine: Tri = (t, ks) => t.forEach((p, i) => glow(out, p, ks[i]));
  const front = ring(1.03, d / 2 + 0.03);
  band(ring(1.03, -d / 2), front, shine, 0.9, 0.7);
  const mid = at(0.2 * (rnd(3, 6) - 0.5), 0.2 * (rnd(4, 6) - 0.5), d / 2 + 0.03);
  front.forEach((p, i) =>
    shine([p, front[(i + 1) % front.length], mid], i % 2 ? [0.9, 0.3, 1] : [0.3, 0.9, 1]),
  );
};

/** A rock of about `size` round `c`: two uneven rings between two points, `long` along its axis; `lit`: its last side is a broken, glowing face. */
const rock = (out: Out, c: Vec3, size: number, seed: number, light: number, lit?: Out) => {
  const rnd = (i: number, j: number) => hash(seed, i, 80 + j);
  const n = 6;
  const long = lerp(0.8, 1.5, rnd(0, 1));
  const turn = [rnd(1, 1) * 6, rnd(2, 1) * 6];
  const put = (x: number, y: number, z: number): Vec3 => {
    const [cs, sn] = [Math.cos(turn[0]), Math.sin(turn[0])];
    const [y1, z1] = [y * cs - z * sn, y * sn + z * cs];
    const [ct, st] = [Math.cos(turn[1]), Math.sin(turn[1])];
    return [c[0] + x * ct + z1 * st, c[1] + y1, c[2] - x * st + z1 * ct];
  };
  const ring = (j: number, y: number) =>
    Array.from({ length: n }, (_, i): Vec3 => {
      const a = ((i + 0.5 * rnd(i, j)) * 2 * Math.PI) / n;
      const r = size * lerp(0.65, 1.1, rnd(i, j + 2));
      return put(
        Math.cos(a) * r,
        size * (y * long + 0.25 * (rnd(i, j + 4) - 0.5)),
        Math.sin(a) * r,
      );
    });
  const [a, b] = [ring(2, -0.4), ring(3, 0.4)];
  const tri: Tri = t => hewn(out, t, c, light, 5 * rnd(3, 1));
  band(a, b, tri);
  cap(a, put(0, -0.75 * size * long, 0), tri);
  const top = put(0, 0.6 * size * long, 0);
  if (lit) {
    cap(b, top, (t, ks) => t.forEach((p, i) => glow(lit, p, ks[i])), 0.35, 1);
  } else {
    cap(b, top, tri);
  }
};

/** Where stone `k` lies in the floor before the assembly, round him: its bearing and its distance. */
export const spotOf = (k: number): [yaw: number, r: number] => [
  // Its beat's eight round the circle, the beats a third of the way on.
  ((Math.floor(k / 3) + (k % 3) / 3 + 0.2 * (hash(k, 1, 72) - 0.5)) * 2 * Math.PI) / (STONES / 3),
  lerp(RAISE.spots[0], RAISE.spots[1], hash(k, 2, 72)),
];

/** The holes of the beat `g`, round his place on the floor. */
const scars = (out: Out, g: number, light: number) => {
  for (let k = g; k < STONES; k += 3) {
    const [yaw, r] = spotOf(k);
    const [x, z] = [-Math.sin(yaw) * r, -Math.cos(yaw) * r];
    const line = Array.from({ length: SCARS.points }, (_, i): Vec3 => {
      const a = (i * 2 * Math.PI) / SCARS.points;
      const l = lerp(SCARS.r[0], SCARS.r[1], hash(k, i, 73));
      return [x + Math.cos(a) * l, 0.012, z + Math.sin(a) * l * 0.8];
    });
    const [cr, cg, cb] = SCARS.deep;
    cap(line, [x, 0.012, z], t =>
      t.forEach(p => out.push(p[0], p[1], p[2], 0, 1, 0, cr, cg, -1, cb)),
    );
    for (let i = 0; i < SCARS.slabs; i++) {
      const a = ((i + hash(k, i, 74)) * 2 * Math.PI) / SCARS.slabs;
      const at: Vec3 = [x + Math.cos(a) * 0.5, 0.01, z + Math.sin(a) * 0.42];
      rock(out, at, lerp(0.06, 0.15, hash(k, i, 75)), k * 9 + i, light);
    }
  }
};

/** The shell's meshes: each stone and the same cracked through, the splinters, the loose rocks by group, the holes by beat. */
export interface Kit {
  stones: Lit[];
  hot: Lit[];
  shards: Lit[];
  rocks: Mesh[];
  scars: Mesh[];
}

let kit: Kit | undefined;
/** Each stone's first vertex of light, told as its mesh is made: a load given up half-way leaves its meshes made. */
const lit = new Array<number>(STONES).fill(0);

/** Makes the shell's meshes, `lights` the old stone's tints (palace.ts): a yield between two lots. */
export function* warmShell(lights: number[]): Generator<undefined, void, undefined> {
  if (kit) {
    return;
  }
  // A tint's light is 1 over twice its index (shape/textured.ts lightOf()): less of it is darker.
  const tone = (i: number) =>
    CUT.dark - 1 + lights[Math.floor(hash(i, 3, 76) ** 1.4 * lights.length)];
  const made: Kit = { stones: [], hot: [], shards: [], rocks: [], scars: [] };
  for (let k = 0; k < STONES; k++) {
    const m = mesh(`shell/stone/${k}`, out => (lit[k] = carve(out, k, tone(k))));
    made.stones.push({ m, run: [lit[k], m.count] });
    const hot = mesh(`shell/hot/${k}`, out => crack(out, k));
    made.hot.push({ m: hot, run: [0, hot.count] });
    if (k % 8 === 7) {
      yield;
    }
  }
  for (let i = 0; i < SHARDS.shapes; i++) {
    const m = mesh(`shell/shard/${i}`, out => {
      const face: number[] = [];
      rock(out, [0, 0, 0], 1, 300 + i, tone(i), face);
      out.push(...face);
    });
    // Its broken face is its last cap: six triangles.
    made.shards.push({ m, run: [m.count - 18, m.count] });
  }
  made.rocks = ROCKS.map((g, j) =>
    mesh(`shell/rocks/${j}`, out => {
      for (let i = 0; i < g.n; i++) {
        const a = ((i + 0.7 * hash(i, j, 77)) * 2 * Math.PI) / g.n;
        const r = lerp(g.r[0], g.r[1], hash(i, j, 78));
        const y = lerp(g.y[0], g.y[1], hash(i, j, 79));
        const size = lerp(g.size[0], g.size[1], hash(i, j, 80) ** 1.5);
        rock(out, [Math.cos(a) * r, y, Math.sin(a) * r], size, 400 + j * 40 + i, tone(i + j));
      }
    }),
  );
  made.scars = [0, 1, 2].map(g => mesh(`shell/scars/${g}`, out => scars(out, g, tone(g))));
  kit = made;
  yield;
}

/** What warmShell() made. */
export const kitOf = (): Kit | undefined => kit;
