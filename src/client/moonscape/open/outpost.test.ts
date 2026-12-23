// The open Tranquility's drawing (outpost.ts): every vertex sound, its banks closed over its walls, the
// sky clear for the planes, each cover drawn no wider than its box and up to its top.
import { describe, expect, it } from 'vitest';
import { openPlan } from '../../../shared/gen/open';
import { STACK } from '../../../shared/gen/open/types';
import { STRIDE } from '../../mesh';
import { drive } from '../../render/tasks';
import { clump } from './clumps';
import { feet } from '../../open/feet';
import { fieldOf } from '../../open/field';
import { banks, beyondEdge, level, regolith, stones } from './ground';
import outpost from './outpost';
import { PEBBLES } from './data';
import { MOON_SHADER } from '../shader';
import { OUTPOST_SHADER } from './shader';

/** Metres a drawing may pass its box by; the most vertices of a map. */
const [SKIN, MOST] = [0.4, 260_000];

describe.each([1, 2, 4, 7, 9, 14])('the open Tranquility of seed %i', seed => {
  const { plan, def } = openPlan('tranquility', seed)!;

  it('draws sound vertices, few enough', async () => {
    const { land } = await drive(outpost(def));
    expect(land.length % STRIDE).toBe(0);
    expect(land.length / STRIDE).toBeLessThan(MOST);
    expect(land.every(Number.isFinite)).toBe(true);
    // The planes fly from 20 m over the ground: nothing stands that high within 40 m of the site.
    const { w, l, ground } = { ...fieldOf(def.open!), ground: def.open!.ground };
    let high = 0;
    for (let i = 0; i < land.length; i += STRIDE) {
      const [x, y, z] = [land[i], land[i + 1], land[i + 2]];
      if (x > -40 && x < w + 40 && z > -40 && z < l + 40) {
        high = Math.max(high, y - ground);
      }
    }
    expect(high).toBeLessThan(18);
  });

  it('runs its outlines closed, a metre and a half apart, along the ground they bound', () => {
    const f = fieldOf(def.open!);
    expect(f.lines.length).toBeGreaterThan(1);
    for (const line of f.lines) {
      line.forEach(([x, z], i) => {
        const [u, v] = line[(i + 1) % line.length];
        expect(Math.hypot(u - x, v - z)).toBeLessThan(1.8);
        expect(Math.abs(f.past(x, z))).toBeLessThan(0.3);
      });
    }
  });

  it('starts its banks at the walls, no boot sunk before them', () => {
    const open = def.open!;
    const f = fieldOf(open);
    const lines = f.lines.map(l => feet(f, l));
    const o: number[] = [];
    banks(o, open, f, lines, regolith(0));
    stones(o, open, lines);
    beyondEdge(o, open, f, regolith(0));
    let sunk = 0;
    for (let k = 0; k < o.length; k += STRIDE) {
      // Where a body's middle can stand, half a wall and a shoulder in from the floor's edge.
      if (f.edge(o[k], o[k + 2]) < -0.75) {
        sunk = Math.max(sunk, o[k + 1] - open.ground);
      }
    }
    expect(sunk).toBeLessThan(0.08);
  });

  it('lays its stone on the ground and the banks without drawing it out', () => {
    const open = def.open!;
    const f = fieldOf(open);
    /** By how much each triangle's texture is longer one way than the other, sorted. */
    const drawn = (o: number[]) => {
      const out: number[] = [];
      for (let i = 0; i < o.length; i += 3 * STRIDE) {
        const at = (k: number, c: number) => o[i + k * STRIDE + c] - o[i + c];
        const [a, b] = [1, 2].map(k => [at(k, 0), at(k, 1), at(k, 2)]);
        const m = Math.hypot(...a);
        const x = (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / m;
        const y = Math.sqrt(Math.max(0, Math.hypot(...b) ** 2 - x * x));
        if (m < 0.05 || y < 0.05) {
          continue;
        }
        const g = [6, 7].map(c => [at(1, c) / m, (at(2, c) - (at(1, c) / m) * x) / y]);
        const e = (g[0][0] ** 2 + g[0][1] ** 2 + g[1][0] ** 2 + g[1][1] ** 2) / 2;
        const d = Math.abs(g[0][0] * g[1][1] - g[0][1] * g[1][0]);
        out.push((e + Math.sqrt(Math.max(0, e * e - d * d))) / d);
      }
      return out.sort((p, q) => p - q);
    };
    const ground: number[] = [];
    level(ground, open, f, regolith(0));
    const flat = drawn(ground);
    // It was 1.9 and 5.9 before 2026-12-23, streaks from a fighter's eye.
    expect(flat[Math.floor(0.9 * flat.length)]).toBeLessThan(1.6);
    expect(flat.at(-1)).toBeLessThan(2.4);
    const lines = f.lines.map(l => feet(f, l));
    const bank: number[] = [];
    banks(bank, open, f, lines, regolith(0));
    const slope = drawn(bank);
    expect(slope[Math.floor(0.5 * slope.length)]).toBeLessThan(1.7);
  });

  it('draws each cover within its box, and up to its top', () => {
    for (const c of def.open!.clumps) {
      const o: number[] = [];
      clump(o, c, 0);
      // A peak's foot spreads in its crater, under the ground a body walks on.
      const shown = (i: number) => c.k !== STACK || o[i - (i % STRIDE) + 1] > 0;
      const along = (k: number) => o.filter((_, i) => i % STRIDE === k && shown(i));
      const [x, z] = [along(0), along(2)];
      expect(Math.min(...x), c.k).toBeGreaterThan(c.q[0] - SKIN);
      expect(Math.max(...x), c.k).toBeLessThan(c.q[2] + SKIN);
      expect(Math.min(...z), c.k).toBeGreaterThan(c.q[1] - SKIN);
      expect(Math.max(...z), c.k).toBeLessThan(c.q[3] + SKIN);
      const y = def.open!.ground + c.h;
      const box = def.brushes.filter(
        b =>
          b.min[0] >= c.q[0] - 0.01 &&
          b.max[0] <= c.q[2] + 0.01 &&
          b.min[2] >= c.q[1] - 0.01 &&
          b.max[2] <= c.q[3] + 0.01 &&
          b.max[1] > y + 0.2,
      );
      const top = Math.max(...box.map(b => b.max[1])) - y;
      expect(Math.max(...along(1)), c.k).toBeGreaterThan(top - SKIN);
    }
    expect(plan.kind).toBeTruthy();
  });
});

describe("its regolith from a fighter's eye", () => {
  it('is its own alone, under MOON: the hand-made map keeps its shader', () => {
    const [own, hand] = [OUTPOST_SHADER, MOON_SHADER].map(s => s.glsl!);
    expect(JSON.stringify(hand)).not.toMatch(/\bpb\(|\bpz\b/);
    expect(own).toMatchObject({ ...hand, head: own.head, stone: own.stone, surface: own.surface });
    expect(own.stone).toContain(hand.stone);
    for (const part of [own.head, own.stone, own.surface]) {
      expect(part!.replace(/#ifdef MOON\n[\s\S]*?#endif\n/g, '')).not.toMatch(
        /\bpb\(|\bpz\b|\bpk\b/,
      );
    }
  });

  it('shows its stones to a fighter, never to the commander, who stands 23 m off at the closest', () => {
    expect(PEBBLES.far[1]).toBeLessThan(23);
  });
});
