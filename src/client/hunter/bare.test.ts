import { expect, it } from 'vitest';
import { STRIDE } from '../mesh';
import type { Vec3 } from '../mesh';
import { rankedOf } from '../armor/rank/pieces';
import { RANK_MAX } from '../../shared/rank/data';
import { hunterKey, hunterPieces } from '../soldier/hunter';
import { JOINT } from '../rig';
import { HEAD_PARTS, unmasked } from './animation';
import { hunter } from './model';
import { SEAT, TEETH } from './data/face';
import { bareHead } from './model/bare';
import { faceAt, lips } from './model/face';
import { HEAD_RISE } from './model/fit';

// The conquest's character picture (the user, 2026-12-23): the Krigare without his helmet.
const HELMET = Object.keys(hunter(1)).filter(n => HEAD_PARTS.test(n) && !n.startsWith('Dreads'));
const floats = (rig: ReturnType<typeof hunterPieces>) =>
  rig.pieces.filter(p => p.joint === JOINT.HEAD).reduce((n, p) => n + p.vertices.length, 0);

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
    expect(floats(rig)).toBe(bare - neck - bareHead(1)['Nape cord'].length);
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
  const middle: P = [0, 1.72 + HEAD_RISE, 0.02];
  const chin = SEAT.at - 0.005 + HEAD_RISE;
  const seen = new Set<string>();
  let [least, met] = [Infinity, 0];
  for (const [name, v] of Object.entries(bareHead(1))) {
    expect(v.every(Number.isFinite)).toBe(true);
    for (const p of /^Dreads|neck|^Nape/.test(name) ? [] : points(v)) {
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
    expect(z / SEAT.size[2]).toBeGreaterThan(faceAt(dx, dy)[2] + 0.001);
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
  expect(jaw - collar).toBeGreaterThan(0.08);
  // As wide as his jaw at least, and in the shoulders' skin at its foot.
  const neck = points(parts['Bare neck']);
  const wide = neck.filter(p => p[1] < jaw && p[1] > jaw - 0.02).map(p => p[0]);
  expect(Math.max(...wide)).toBeGreaterThan(0.1);
  const skin = points(parts['Marine anatomy']).filter(p => Math.hypot(p[0], p[2]) < 0.2);
  expect(Math.min(...neck.map(p => p[1]))).toBeLessThan(Math.max(...skin.map(p => p[1])) - 0.07);
});
