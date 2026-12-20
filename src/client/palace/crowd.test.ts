import { describe, expect, it } from 'vitest';
import { STRIDE } from '../mesh';
import { VERT } from '../render/shader/vert';
import { CROWD_GLSL, MARK, ROW0 } from './crowd';
import { CROWD } from './data';
import { stands } from './stands';

// The crowd's marks (crowd.ts) read back as CROWD_GLSL reads them: the shader's decoding, line for
// line, so that what the stands bake is what the shader moves.
const decode = (z: number, p: number[]) => {
  const q = Math.trunc(0.5 - z) - MARK;
  const arm = (q & 65536) !== 0;
  const a = [...p];
  if (arm) {
    a[1] += ((q >> 8) & 127) * 0.01 - 0.08;
    a[2] -= ((q & 255) - 128) * 0.001;
  }
  const zc = ROW0 + CROWD.gap * Math.floor((a[2] - ROW0) / CROWD.gap + 0.5);
  return { q, arm, a, zc, h: arm ? undefined : (q & 511) * 0.01 };
};

describe('the palace crowd', () => {
  const out: number[] = [];
  stands(out, 0, 0);
  const marked: number[] = [];
  for (let i = 0; i < out.length; i += STRIDE) {
    if (out[i + 8] < -MARK + 1) {
      marked.push(i);
    }
  }

  it('marks its figures with layers float32 keeps whole, under every other', () => {
    expect(marked.length).toBeGreaterThan(50_000);
    for (const i of marked) {
      const z = out[i + 8];
      expect(Number.isInteger(z) && Math.fround(z) === z && -z - MARK < 2 ** 23).toBe(true);
    }
  });

  it('hangs each arm from one shoulder, within a centimetre, and finds its figure on the row', () => {
    // An arm's vertices come one arm at a time: the first one's shoulder is the arm's.
    let shoulder: number[] | undefined;
    let last = -1;
    for (const i of marked) {
      const d = decode(out[i + 8], [out[i], out[i + 1], out[i + 2]]);
      expect(Math.abs(d.zc - out[i + 2])).toBeLessThan(CROWD.gap / 2);
      if (!d.arm) {
        shoulder = undefined;
        expect(d.h).toBeGreaterThanOrEqual(0);
        expect(d.h).toBeLessThan(1.9);
        continue;
      }
      if (!shoulder || (d.q & ~0x7fff) !== last) {
        shoulder = d.a;
        last = d.q & ~0x7fff;
      }
      expect(Math.hypot(d.a[1] - shoulder[1], d.a[2] - shoulder[2])).toBeLessThan(0.012);
    }
  });

  it('is moved only where the map brings its code', () => {
    expect(CROWD_GLSL).toMatch(/^#define CROWD\n/);
    expect(VERT).toMatch(/\n#ifdef CROWD\ncrowd\(\);\n#endif\n/);
    expect(VERT.replace('//CROWD', '')).not.toMatch(/void crowd/);
  });
});
