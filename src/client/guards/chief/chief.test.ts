// The chief's bare head: his face's own pieces go with his skin whatever it says, his hair covers his scalp, and he alone is so.
import { beforeAll, describe, expect, it } from 'vitest';
import { POSE } from '../../face/expression';
import { CH, CHANNELS, KIND } from '../../face/features';
import { load } from '../../pose/report/run';
import { ID } from '../../render/store';
import { JOINT as J } from '../../rig';
import { REST_AT } from '../../dictator/wear';
import { cross, dot, sub } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { palette } from '../../skin/head';
import type { Skin } from '../../skin/lofts';
import { body } from '../../skin/pose';
import { HEAD, TRAIT } from '../data/chief';
import { STRIDE } from '../../mesh';
import { face, own, spotsOf } from './face';
import { hairOf } from './hair';

/**
 * The drawn skin of his face by x and y: the corners of its foremost triangle there, each with its share of the place. Under his traits, as
 * his pieces are laid: they move the skin by millimetres, and the bare marine's vertex nearest to a piece is another part of the face.
 */
const skinUnder = (man: Skin) => {
  const v = Float64Array.from(man.v);
  for (const [ch, k] of TRAIT) {
    man.m[ch]?.i.forEach((i, e) =>
      [0, 1, 2].forEach(r => (v[i * 6 + r] += k * man.m[ch].d[e * 6 + r])),
    );
  }
  const tris = Array.from({ length: man.t.length / 3 }, (_, t) => [
    ...man.t.slice(t * 3, t * 3 + 3),
  ]).filter(t => t.every(i => man.g[i] === KIND.HEAD && v[i * 6 + 2] < 0));
  return (x: number, y: number): [vertex: number, share: number][] => {
    let [best, front]: [[number, number][], number] = [[], Infinity];
    for (const t of tris) {
      const [a, b, c] = t.map(i => [v[i * 6] - x, v[i * 6 + 1] - y]);
      const s = [b[0] * c[1] - b[1] * c[0], c[0] * a[1] - c[1] * a[0], a[0] * b[1] - a[1] * b[0]];
      const all = s[0] + s[1] + s[2];
      const share = s.map(k => k / all);
      const z = t.reduce((sum, i, k) => sum + share[k] * v[i * 6 + 2], 0);
      if (share.every(k => k >= 0) && z < front) {
        [best, front] = [t.map((i, k) => [i, share[k]]), z];
      }
    }
    expect(best, `skin at ${x},${y}`).toHaveLength(3);
    return best;
  };
};

describe('the bare head of the guards’ chief', () => {
  let man: Skin;
  beforeAll(async () => {
    await load();
    man = body(3);
  }, 60000);

  it('has its scar, lines and brows move as the skin under them, whatever he says', () => {
    const drawn = (w: Float32Array) => {
      const out: number[] = [];
      face(out, 3, REST_AT[J.HEAD], ID, w);
      return out;
    };
    const rest = drawn(new Float32Array(CHANNELS));
    const spots = spotsOf(3);
    const on = skinUnder(man);
    const under = spots.map(({ d }, i) =>
      d.length ? on(rest[i * STRIDE], rest[i * STRIDE + 1]) : [],
    );
    for (const [name, pose] of Object.entries({
      ...POSE,
      TALK: [
        [CH.JAW, 0.6],
        [CH.GRIT, 0.4],
        [CH.BROW_UP, 0.6],
      ],
    })) {
      const w = new Float32Array(CHANNELS);
      pose.forEach(([ch, k]) => (w[ch] = k));
      const now = drawn(w);
      expect(now.every(Number.isFinite)).toBe(true);
      spots.forEach(({ d }, i) => {
        if (!d.length) {
          return;
        }
        const at = rest.slice(i * STRIDE, i * STRIDE + 3);
        const moved = [0, 0, 0];
        under[i].forEach(([k, share]) =>
          man.m.forEach((m, ch) => {
            const e = w[ch] ? m.i.indexOf(k) : -1;
            if (e >= 0) {
              [0, 1, 2].forEach(r => (moved[r] += share * w[ch] * m.d[e * 6 + r]));
            }
          }),
        );
        const off = Math.hypot(...moved.map((c, r) => now[i * STRIDE + r] - at[r] - c));
        expect(off, `${name} ${at}`).toBeLessThan(0.0025);
      });
    }
  }, 60000);

  it('covers his scalp: no bare skin through his hair, at any level', () => {
    const hub: Vec3 = [0, 1.695, 0.008];
    for (const [lod, skin] of [
      [3, 3],
      [1, 1],
    ]) {
      const v = hairOf(lod);
      const sheet = Array.from({ length: v.length / STRIDE / 3 }, (_, t) =>
        [0, 1, 2].map(k => v.slice((t * 3 + k) * STRIDE, (t * 3 + k) * STRIDE + 3) as Vec3),
      );
      const m = body(skin);
      m.g.forEach((kind, i) => {
        const p = [...m.v.slice(i * 6, i * 6 + 3)] as Vec3;
        // The top and the back, in from the hair's edge.
        if (kind !== KIND.HEAD || p[1] < 1.64 || p[2] < 0.03 || Math.abs(p[0]) > 0.055) {
          return;
        }
        const d = sub(p, hub);
        const over = sheet.some(([a, b, c]) => {
          const n = cross(sub(b, a), sub(c, a));
          const t = dot(n, sub(a, hub)) / dot(n, d);
          const q = hub.map((h, r) => h + t * d[r]) as Vec3;
          return (
            t > 1 &&
            [
              [a, b],
              [b, c],
              [c, a],
            ].every(([x, y]) => dot(cross(sub(y, x), sub(q, x)), n) >= -1e-10)
          );
        });
        expect(over, `level ${lod}: ${p}`).toBe(true);
      });
    }
  }, 60000);

  it('is his own: his colours, and no scalp painted as hair', () => {
    const c = palette([1, 1, 1]);
    const w = new Float32Array(CHANNELS);
    own(c, w);
    expect(c).toContainEqual(HEAD.iris);
    expect(c.filter(rgb => rgb === HEAD.skin).length).toBeGreaterThan(0);
    expect(w[CH.JAW]).toBe(0);
    expect(w[CH.HAIR]).toBe(0);
  });
});
