// The chief's mouth as he speaks (the user, 2026-12-30: his face on the screen, his voice heard, his mouth still).
import { describe, expect, it } from 'vitest';
import { CALM, createFace } from '../../face/expression';
import { CH } from '../../face/features';
import { THREATENS } from '../../sfx/caves/mix';
import { THREAT } from '../../voice/guard/play';
import { speaking } from './speech';
import { WORDS } from './speech.data';

const { at } = THREATENS;
/** How open his mouth is `t` seconds into his line. */
const mouth = (t: number): number => {
  const face = createFace(3);
  face.update(1 / 60, { ...CALM, acted: speaking(at + t) });
  return face.w[CH.JAW] + 0.4 * face.w[CH.GRIT];
};
const over = (from: number, to: number): number[] =>
  Array.from({ length: 41 }, (_, i) => mouth(from + ((to - from) * i) / 40));

describe("the chief's line", () => {
  it('has his mouth shut before it, in its pauses and after it', () => {
    // From the cut to his face on; once his voice is over, his lips close.
    for (const [from, to] of [
      [-0.3, -0.15],
      [1.8, 2],
      [0.98, 1.04],
      [THREAT.clip[1] + 0.1, 4.3],
    ]) {
      expect(Math.max(...over(from, to)), `${from} to ${to}`).toBeLessThan(0.01);
    }
  });

  it('opens it on every word, and closes it on the "v" of "of" and "convict"', () => {
    for (const [word, from, , to] of WORDS) {
      expect(Math.max(...over(from, to)), word).toBeGreaterThan(0.15);
    }
    expect(WORDS.at(-1)![3]).toBeLessThan(THREAT.clip[1]);
    for (const v of [0.29, 1.38]) {
      expect(mouth(v)).toBeLessThan(0.12);
    }
  });

  it('is the same wherever the scene is joined, and leaves his face his own out of it', () => {
    const late = createFace(3);
    const all = createFace(3);
    for (let t = at - 1; t < at + 1; t += 1 / 60) {
      all.update(1 / 60, { ...CALM, acted: speaking(t) });
    }
    for (const face of [late, all]) {
      face.update(1 / 60, { ...CALM, acted: speaking(at + 1) });
    }
    for (const ch of [CH.JAW, CH.GRIT, CH.PRESS, CH.BROW_DOWN, CH.BLINK]) {
      expect(all.w[ch]).toBe(late.w[ch]);
    }
    expect(speaking(at - 1)).toBeUndefined();
    expect(speaking(at + 6)).toBeUndefined();
  });
});
