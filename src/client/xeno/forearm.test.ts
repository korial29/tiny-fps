import { beforeAll, describe, expect, it } from 'vitest';
import { shape } from '../body/hand-shape';
import { STRIDE, MOTTLED } from '../mesh';
import { load } from '../pose/report/run';
import { beast } from '../skin/pose';
import { Verts } from '../verts';
import { CHITIN_X, TUBE_BLUE, WET_SHADE } from './data/common';
import { PLATES, SHELL_FROM, SHELL_TO } from './data/forearm';
import { banded, forearm, relief } from './forearm';

// The user, 2026-12-30: "améliorer le rendu des bras du xeno": in its own eyes its forearms were thin
// smooth sticks, its claws of its skin's tone.
describe("the xeno's own forearm", () => {
  beforeAll(load);
  const made = (left: boolean) => {
    const v = new Verts();
    forearm(v, left);
    return v.a.slice(0, v.length);
  };
  /** The shell's width across the back of the hand's way, `down` metres under the elbow. */
  const wide = (v: ArrayLike<number>, down: number) => {
    const x: number[] = [];
    for (let i = 0; i < v.length; i += STRIDE) {
      if (Math.abs(v[i + 1] + down) < 0.006) {
        x.push(v[i]);
      }
    }
    return Math.max(...x) - Math.min(...x);
  };

  it('is a muscle under the elbow tapering to the wrist', () => {
    const v = made(false);
    const [belly, wrist] = [wide(v, 0.1), wide(v, 0.19)];
    expect(belly).toBeGreaterThan(0.075);
    expect(belly).toBeLessThan(0.1);
    // Under the hand's 51 mm: the flat wrist (WRIST_X) stays the skin's.
    expect(wrist).toBeLessThan(0.05);
    expect(SHELL_TO).toBeLessThan(0.21);
    expect(v.every(Number.isFinite)).toBe(true);
  });

  it('has plates that stand out over 2 mm, dark in their grooves', () => {
    const at = (f: number) => relief((4 + f) / PLATES.n, PLATES.turn);
    const [root, edge] = [at(0.01), at(0.99 - PLATES.edge)];
    expect(edge[0] - root[0]).toBeGreaterThan(0.002);
    expect(edge[1] / root[1]).toBeGreaterThan(3);
    // Its ends sunk under the skin.
    expect(relief(0, 0)[0]).toBeLessThan(0);
    expect(relief(1, 0)[0]).toBeLessThan(0);
    expect(SHELL_FROM).toBeGreaterThan(0);
  });

  it('is mirrored on the left, facing out as the right does', () => {
    const [r, l] = [made(false), made(true)];
    expect(l.length).toBe(r.length);
    for (const v of [r, l]) {
      let out = 0;
      const n = v.length / STRIDE / 3;
      for (let i = 0; i < v.length; i += STRIDE * 3) {
        const p = [0, 1, 2].map(k => [0, 1, 2].map(d => v[i + k * STRIDE + d]));
        const [a, b] = [1, 2].map(k => p[k].map((x, d) => x - p[0][d]));
        const f = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
        out += +(f[0] * v[i + 3] + f[1] * v[i + 4] + f[2] * v[i + 5] >= 0);
      }
      expect(out / n).toBeGreaterThan(0.97);
    }
  });

  it("tones the wrist's bands on the skin's own vertices, moving none", () => {
    const s = beast(2);
    const b = banded(s);
    expect(b.v).toBe(s.v);
    expect(b.t).toBe(s.t);
    expect(banded(s)).toBe(b);
    expect([...b.cm].filter(Boolean).length).toBeGreaterThan(300);
  });

  it('has claws at least twice as light as its skin, polished, on wet fingers', () => {
    const { v, claws } = shape(0.2, CHITIN_X, 0, 0, undefined, CHITIN_X, 0, false, false, true);
    expect(claws).toHaveLength(5);
    const horn = (i: number) => claws.some(c => i >= c.from && i < c.to);
    const skins = new Set<number>();
    for (let i = 0; i < v.length; i += 10) {
      if (horn(i)) {
        expect(v[i + 9]).toBe(MOTTLED);
        expect(v[i + 6]).toBeGreaterThan(CHITIN_X[0] * 2);
      } else {
        expect(v[i + 9]).toBe(TUBE_BLUE);
        skins.add(v[i + 7] / WET_SHADE);
      }
    }
    // The knuckles against the joints' hollows.
    expect(Math.max(...skins) / Math.min(...skins)).toBeGreaterThan(3);
  });
});
