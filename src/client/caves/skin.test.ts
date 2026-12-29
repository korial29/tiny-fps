// The caves' drawn rock (skin.ts, caves.ts) against what stands (shared/caves/): near it wherever he walks or a
// xenomorph clings, whole, and its small pieces out of his way.
import { drowned } from './flow/stretch';
import { beforeAll, expect, it } from 'vitest';
import { spanAt } from '../../shared/caves/layout';
import { CAVES } from '../../shared/caves/level';
import { trunkBrushes } from '../../shared/caves/trunks';
import { PLAYER_H } from '../../shared/constants/core';
import { STRIDE } from '../mesh';
import type { Decor } from '../render/scene';
import { drive } from '../render/tasks';
import caves from './caves';
import { SKIN } from './data';

let d: Decor;
beforeAll(async () => {
  d = await drive(caves(CAVES));
}, 60_000);

/** Metres from (x, y, z) to the nearest place of the other kind, rock or air, looked for along the axes. */
const off = (x: number, y: number, z: number) => {
  const in_ = !spanAt(x, y, z);
  for (let r = 0.02; r < 1; r += 0.02) {
    for (const [a, b, c] of [
      [r, 0, 0],
      [-r, 0, 0],
      [0, r, 0],
      [0, -r, 0],
      [0, 0, r],
      [0, 0, -r],
    ]) {
      if (!spanAt(x + a, y + b, z + c) !== in_) {
        return r;
      }
    }
  }
  return 1;
};

it('draws finite rock within reach of what stands, a ceiling a little deeper', () => {
  const { land } = d;
  expect(SKIN.near + SKIN.chip).toBeLessThanOrEqual(0.151);
  const gaps: number[] = [];
  for (let o = 0; o < land.length; o += STRIDE * 97) {
    expect(land.slice(o, o + STRIDE).every(Number.isFinite)).toBe(true);
    if (land[o + 4] > -0.5) {
      gaps.push(off(land[o], land[o + 1], land[o + 2]));
    }
  }
  gaps.sort((a, b) => a - b);
  // The points sit in the middle of the brushes' half-metre steps: on a slope one is a step's half from both.
  expect(gaps[Math.floor(gaps.length * 0.5)]).toBeLessThan(0.16);
  expect(gaps[Math.floor(gaps.length * 0.95)]).toBeLessThan(0.36);
});

it('keeps the small pieces out of a body’s way: nothing in the open between his knees and his head', () => {
  const { v } = d.dressing!;
  // The clearing's fallen trunks are solid: he meets them, not what grows on them.
  const trunks = trunkBrushes();
  let [all, met] = [0, 0];
  for (let o = 0; o < v.length; o += STRIDE * 31) {
    const [x, y, z] = [v[o], v[o + 1], v[o + 2]];
    const s = spanAt(x, y, z);
    all++;
    // Weed is soft, and he swims over it.
    if (!s || drowned([x, y, z]) || y - s[0] < 0.5 || y - s[0] > PLAYER_H) {
      continue;
    }
    const on = trunks.some(
      ({ min, max }) =>
        x > min[0] - 0.4 && x < max[0] + 0.4 && z > min[2] - 0.4 && z < max[2] + 0.4,
    );
    // Off the walls by more than his radius.
    const open = [0, 1, 2, 3, 4, 5, 6, 7].every(a =>
      spanAt(x + 0.7 * Math.cos((a * Math.PI) / 4), y, z + 0.7 * Math.sin((a * Math.PI) / 4)),
    );
    met += open && !on ? 1 : 0;
  }
  expect(all).toBeGreaterThan(20_000);
  expect(met / all).toBeLessThan(0.01);
});
