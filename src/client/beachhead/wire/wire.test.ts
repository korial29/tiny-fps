// What is drawn of the barbed wire against what it holds (the user, 2027-01-01: "one sees it better and
// avoids crossing it"): as wide, as high and as long, no more.
import { describe, expect, it } from 'vitest';
import { wireAt } from '../../../shared/assault/wire';
import { BEACHHEAD } from '../../../shared/beachhead/level';
import { WIRES } from '../../../shared/beachhead/wires';
import { build } from '../../../shared/world';
import { STRIDE } from '../../mesh';
import { offFloor } from '../trench/field';
import { wireSteps } from './index';
import { along, spotAt } from './strip';

const tiles = wireSteps(WIRES).all();
const world = build(BEACHHEAD);
/** The drawn points of a step, by half metres: x, y, z. */
const pointsOf = (step: 'near' | 'far' | 'rough') => {
  const by = new Map<string, number[][]>();
  for (const t of tiles) {
    const v = t[step];
    for (let i = 0; i < v.length; i += STRIDE) {
      const k = `${Math.floor(v[i] * 2)} ${Math.floor(v[i + 2] * 2)}`;
      by.set(k, [...(by.get(k) ?? []).slice(-400), v.slice(i, i + 3)]);
    }
  }
  return by;
};

describe.each(['near', 'far', 'rough'] as const)('the barbed wire drawn %s', step => {
  const by = pointsOf(step);
  // Turns 1.6 m apart.
  const coarse = step === 'rough';

  it('stays within 0.15 m of the strips that hold a body', () => {
    const out: string[] = [];
    for (const l of by.values()) {
      for (const [x, y, z] of l) {
        // Feet low in the wire at the drawn place, and the drawn place's own height.
        const held = WIRES.some(r => {
          const [len, at] = along(r);
          const [dx, dz] = [(r.b[0] - r.a[0]) / len, (r.b[2] - r.a[2]) / len];
          const d = Math.min(Math.max((x - r.a[0]) * dx + (z - r.a[2]) * dz, 0), len);
          const [px, pz, line] = at(d, 0);
          return Math.hypot(x - px, z - pz) <= r.half + 0.15 && y <= line + r.high + 0.15;
        });
        if (!held) {
          out.push([x, y, z].map(v => v.toFixed(2)).join(' '));
        }
      }
    }
    expect(out.slice(0, 5)).toEqual([]);
  });

  it('fills their width and their height', () => {
    const bare: string[] = [];
    let n = 0;
    for (const r of WIRES) {
      const [l, at] = along(r);
      for (let d = 0; d <= l; d += 0.5) {
        for (let c = -1.75; c <= 1.75; c += 0.5) {
          const p = at(d, c);
          const spot = spotAt(r, p);
          // By a bank or a trench the earth takes its place.
          if (!spot || spot.top - spot.y < 0.9 || offFloor(p[0], p[1]) < 2) {
            continue;
          }
          n++;
          let [low, high, near] = [Infinity, -Infinity, Infinity];
          for (let i = -2; i <= 2; i++) {
            for (let j = -2; j <= 2; j++) {
              for (const [x, y, z] of by.get(
                `${Math.floor(p[0] * 2) + i} ${Math.floor(p[1] * 2) + j}`,
              ) ?? []) {
                near = Math.min(near, Math.hypot(x - p[0], z - p[1]));
                if (Math.hypot(x - p[0], z - p[1]) < 0.9) {
                  [low, high] = [Math.min(low, y), Math.max(high, y)];
                }
              }
            }
          }
          if (
            near > (coarse ? 0.8 : 0.45) ||
            high < spot.top - (coarse ? 0.45 : 0.35) ||
            low > spot.y + (coarse ? 0.8 : 0.55)
          ) {
            bare.push(
              `${p.map(v => v.toFixed(1))}: ${near.toFixed(2)} off, ${(high - spot.top).toFixed(2)} ${(low - spot.y).toFixed(2)}`,
            );
          }
        }
      }
    }
    expect(n).toBeGreaterThan(1000);
    // Far off, the stand-in's turns are wide apart: a bare place in a hundred.
    expect(
      bare.length,
      `${bare.length} of ${n}: ${bare.slice(0, 8).join('; ')}`,
    ).toBeLessThanOrEqual(coarse ? 0.01 * n : 0);
  });
});

it('leaves every way a body is not held open', () => {
  for (const t of tiles) {
    for (let i = 0; i < t.near.length; i += 3 * STRIDE) {
      const [x, , z] = t.near.slice(i, i + 3);
      const y = Math.min(...WIRES.map(r => r.a[1])) - 1;
      const held = Array.from({ length: 30 }, (_, k) => y + 0.4 * k).some(
        h => wireAt(world, { x, y: h, z }, 0.15) !== undefined,
      );
      expect(held, `${x} ${z}`).toBe(true);
      expect(offFloor(x, z), `${x} ${z}`).toBeGreaterThan(-0.05);
    }
  }
});
