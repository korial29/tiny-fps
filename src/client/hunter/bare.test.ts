import { expect, it } from 'vitest';
import { STRIDE } from '../mesh';
import type { Vec3 } from '../mesh';
import { rankedOf } from '../armor/rank/pieces';
import { RANK_MAX } from '../../shared/rank/data';
import { hunterKey, hunterPieces } from '../soldier/hunter';
import { JOINT } from '../rig';
import { HEAD_PARTS, unmasked } from './animation';
import { hunter } from './model';
import { HEAD_AHEAD, HEAD_RISE, HIDE_SPOT } from './constants';
import { NECK_TURN, SEAT, TEETH } from './data/face';
import { bareHead } from './model/bare';
import { faceAt, lips } from './model/face';

// The conquest's character picture (the user, 2026-12-23): the Krigare without his helmet.
const HELMET = Object.keys(hunter(1)).filter(n => HEAD_PARTS.test(n) && !n.startsWith('Dreads'));
const floats = (rig: ReturnType<typeof hunterPieces>) =>
  rig.pieces.filter(p => p.joint === JOINT.HEAD).reduce((n, p) => n + p.vertices.length, 0) +
  // What moves on it (life.test.ts, drape.test.ts): the dreadlocks and the bare head's eyes.
  (rig.life?.eyes?.length ?? 0) +
  (rig.life?.hair?.vertices.length ?? 0);

it('puts the bare head in place of every part of the helmet, its own dreadlocks in', () => {
  expect(HELMET).toContain('Mask lining');
  expect(HELMET).toContain('Rangefinder');
  const parts = unmasked(1);
  expect(HELMET.filter(n => n in parts)).toEqual([]);
  expect(Object.keys(parts)).toEqual(
    expect.arrayContaining(['Dreads1', 'Bare skull', 'Bare crown', 'Bare eyes', 'Bare fangs']),
  );
});

it('draws the bare head at every rank in the picture and never in the match', () => {
  const dreads = hunter(1)['Dreads1'].length + hunter(1)['Dreads-1'].length;
  const bare = Object.values(bareHead(1)).reduce((n, v) => n + v.length, 0);
  const neck = bareHead(1)['Bare neck'].length;
  const match = hunterPieces(1);
  const keys = new Set(match.pieces.map(p => hunterKey(1, p)));
  for (let rank = 1; rank <= RANK_MAX; rank++) {
    const cover = rankedOf(rank)!.cover;
    const rig = hunterPieces(1, false, cover, true);
    expect(floats(rig)).toBe(bare - neck);
    // The neck twists between the chest and the head, whole.
    const bands = rig.bands.filter(b => b.b === JOINT.HEAD || b.b === JOINT.NECK);
    expect(bands.reduce((n, b) => n + b.vertices.length, 0)).toBe(neck);
    // The meshes are kept apart from the match's.
    expect(rig.pieces.filter(p => keys.has(hunterKey(1, p, cover, true)))).toEqual([]);
  }
  const helmet = HELMET.reduce((n, name) => n + hunter(1)[name].length, 0);
  expect(floats(match)).toBe(dreads + helmet);
  expect(hunterPieces(1)).toBe(match);
  // Far too, where he has no yoke.
  expect(floats(hunterPieces(0, false, undefined, true))).toBeGreaterThan(0);
});

type P = Vec3;
const cross = (a: P, b: P): P => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const dot = (a: P, b: P) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const less = (a: P, b: P): P => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const points = (v: number[]): P[] =>
  Array.from({ length: v.length / STRIDE }, (_, i) => v.slice(i * STRIDE, i * STRIDE + 3) as P);
/** How far the ray from `o` along `d` meets the first of the triangles `t`, Infinity past them all. */
const meets = (o: P, d: P, t: P[]) => {
  let near = Infinity;
  for (let i = 0; i < t.length; i += 3) {
    const [e, f, s] = [less(t[i + 1], t[i]), less(t[i + 2], t[i]), less(o, t[i])];
    const h = cross(d, f);
    const det = dot(e, h);
    const q = cross(s, e);
    const [u, v, far] = [dot(s, h) / det, dot(d, q) / det, dot(f, q) / det];
    if (Math.abs(det) > 1e-12 && u >= 0 && v >= 0 && u + v <= 1 && far > 0) {
      near = Math.min(near, far);
    }
  }
  return near;
};

// The helmet is seated low, its chin on the chest: bare, the head is held SEAT.lift higher so his neck
// shows. Its size is what must fit the shell, so the lift is taken off here.
it('fits under the helmet, the dreadlocks apart (the user, 2026-12-23)', () => {
  const shell = ['Cranial shell', 'Visor grille', 'Mandible shell'].flatMap(n =>
    points(hunter(1)[n]),
  );
  const middle: P = [0, 1.72 + HEAD_RISE, 0.02 - HEAD_AHEAD];
  const chin = SEAT.at - 0.005 + HEAD_RISE;
  const seen = new Set<string>();
  let [least, met] = [Infinity, 0];
  for (const [name, v] of Object.entries(bareHead(1))) {
    expect(v.every(Number.isFinite)).toBe(true);
    for (const p of /^Dreads|neck/.test(name) ? [] : points(v)) {
      const key = p.map(x => x.toFixed(3)).join();
      p[1] -= SEAT.lift;
      if (p[1] > chin && !seen.has(key)) {
        seen.add(key);
        const to = less(p, middle);
        const far = Math.hypot(...to);
        const wall = meets(middle, to.map(x => x / far) as P, shell);
        met += +(wall < Infinity);
        least = Math.min(least, wall - far);
      }
    }
  }
  expect(met).toBeGreaterThan(1000);
  expect(least).toBeGreaterThan(0.005);
}, 30_000);

it('keeps the fangs behind the lips, the upper canines the longest', () => {
  for (const [x, , tip] of TEETH) {
    expect(lips(x, tip)).toBeLessThan(0.9);
  }
  for (const [x, y, z] of points(bareHead(1)['Bare fangs'])) {
    const [dx, dy] = [
      x / SEAT.size[0],
      SEAT.chin + (y - HEAD_RISE - SEAT.lift - SEAT.at) / SEAT.size[1],
    ];
    expect((z + HEAD_AHEAD) / SEAT.size[2]).toBeGreaterThan(faceAt(dx, dy)[2] + 0.001);
  }
  const long = TEETH.map(([, root, tip]) => Math.abs(root - tip));
  expect(long[0]).toBeGreaterThan(1.6 * Math.max(...long.slice(1)));
});

it('shows his neck between the jaw and the collar (the user, 2026-12-23)', () => {
  const parts = unmasked(1);
  const ahead = (name: string) =>
    points(parts[name]).filter(p => Math.abs(p[0]) < 0.03 && p[2] < 0);
  const jaw = Math.min(...ahead('Bare skull').map(p => p[1]));
  const collar = Math.max(...ahead('Yoke').map(p => p[1]));
  expect(jaw - collar).toBeGreaterThan(0.038);
  // A column under the jaw's corners, three quarters of the face's width (the user, 2026-12-25: at 60 %,
  // a stalk), hardly wider where the trapezius leaves it.
  const width = (name: string, from: number, to: number) => {
    const at = points(parts[name]).filter(p => p[1] > from && p[1] < to);
    return Math.max(...at.map(p => p[0])) - Math.min(...at.map(p => p[0]));
  };
  const face = width('Bare skull', 0, 9);
  const low = NECK_TURN[0] + HEAD_RISE;
  expect(width('Bare neck', jaw + 0.035, jaw + 0.06) / face).toBeGreaterThan(0.72);
  // 0.8 until the face was made finer on the same neck (the user, 2027-01-01).
  expect(width('Bare neck', jaw + 0.035, jaw + 0.06) / face).toBeLessThan(0.84);
  expect(width('Bare neck', low + 0.005, low + 0.02) / face).toBeLessThan(1);
  // Its foot is in the shoulders' skin, and the stump of the body's own neck inside it.
  const skin = points(parts['Marine anatomy']);
  const foot = Math.min(...points(parts['Bare neck']).map(p => p[1]));
  expect(foot).toBeLessThan(
    Math.max(...skin.filter(p => Math.hypot(p[0], p[2]) > 0.13).map(p => p[1])) - 0.01,
  );
  expect(Math.max(...skin.map(p => p[1]))).toBeLessThan(low);
});

it("paints his face and neck in the body's hide and spots (the user, 2026-12-23)", () => {
  const parts = unmasked(1);
  type Tint = [number, number, number];
  /** The mean colour of the part `name` where `at` holds, its spots and stripes apart, and how many those are. */
  const tints = (name: string, at: (p: P) => boolean) => {
    const v = parts[name];
    const sum: Tint = [0, 0, 0];
    let [n, dots] = [0, 0];
    for (let i = 0; i < v.length; i += STRIDE) {
      if (!at(v.slice(i, i + 3) as P)) {
        continue;
      }
      const c = [v[i + 6], v[i + 7], v[i + 9]];
      if (c.every((x, k) => x === HIDE_SPOT[k])) {
        dots++;
      } else {
        n++;
        c.forEach((x, k) => (sum[k] += x));
      }
    }
    return { mean: sum.map(x => x / n), dots };
  };
  const neck = tints('Bare neck', ([, y]) => y > 1.82);
  const body = tints(
    'Marine anatomy',
    ([x, y, z]) => y > 1.76 && y < 1.83 && Math.hypot(x, z) < 0.24,
  );
  neck.mean.forEach((x, k) => expect(Math.abs(x / body.mean[k] - 1)).toBeLessThan(0.08));
  expect(neck.dots).toBeGreaterThan(0);
  // The cheeks: the same tint, their light and hollows evening out.
  const face = tints(
    'Bare skull',
    ([x, y, z]) => y > 1.88 && y < 2.01 && Math.abs(x) > 0.065 && z < -0.03,
  );
  face.mean.forEach((x, k) => {
    expect(Math.abs(x / neck.mean[k] - 1)).toBeLessThan(0.12);
    expect(Math.abs(x / face.mean[0] - neck.mean[k] / neck.mean[0])).toBeLessThan(0.05);
  });
  expect(face.dots).toBeGreaterThan(0);
});
