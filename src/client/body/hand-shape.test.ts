import { describe, expect, it } from 'vitest';
import type { Vec3 } from '../mesh';
import { Verts } from '../verts';
import type { Claws } from './fingers';
import { hand } from './glove';
import { shape } from './hand-shape';

/**
 * FNV-1a over the bytes of the values rounded to float32: one number for a whole sweep of hands.
 * The GPU reads float32, and the last bits of a double differ between platforms (Math.sin and
 * Math.exp on the Mac and on CI's Linux Node), so the doubles themselves are not pinned.
 */
const fnv = (a: Float64Array) => {
  const f = Float32Array.from(a);
  const b = new Uint8Array(f.buffer);
  let h = 0x811c9dc5;
  for (let i = 0; i < b.length; i++) {
    h = Math.imul(h ^ b[i], 0x01000193);
  }
  return h >>> 0;
};

const tint = [0.2, 0.25, 0.3];
const bare = [0.8, 0.6, 0.5];
const hide = [0.5, 0.45, 0.35];
/** Every style of hand: claws, lite, lights, kote, its bare tips, grown, spread, hook, little, talon, part. */
const STYLES: [
  Claws,
  boolean,
  boolean,
  number | undefined,
  number[],
  number,
  number,
  number,
  number,
  number,
  ('hand' | 'claws')?,
][] = [
  [false, false, true, undefined, bare, 1, 1, 0, 0, 1],
  [false, false, false, undefined, tint, 0.9, 1, 0, 0, 1],
  [false, true, false, undefined, bare, 1, 1, 0, 0, 1],
  ['short', false, false, undefined, hide, 1, 3, 0.3, 0, 1],
  ['short', true, false, undefined, hide, 1, 1, 0, 0, 1],
  [true, false, false, undefined, tint, 1.2, 1, 0, 0, 1],
  [true, true, false, undefined, tint, 1.2, 1, 0, 0, 1],
  [false, false, false, -1, tint, 1, 1.5, 0.2, 0.5, 1],
  ['talon', false, false, 3, tint, 1, 1, 0, 0, 0.5, 'hand'],
  ['talon', false, false, 3, tint, 1, 1, 0, 0, 0.5, 'claws'],
  ['hide-talon', false, false, undefined, hide, 1, 1, 0, 0, 1],
  ['hide-talon', true, false, undefined, hide, 1, 1, 0, 0, 0.7],
];

// The hand's build sped up (2026-12-18: its vertices written by index into a store kept from build
// to build, the tubes' corners without arrays, the least used hands forgotten first) is a pure
// speed-up: every double of every style of hand, open to a fist, the same as before it.
describe('the hands built', () => {
  it('are the same to the bit as before the speed-up', () => {
    const hashes = STYLES.map(
      ([claws, lite, lights, kote, b, grow, spread, hook, little, talon, part]) => {
        const out = new Verts();
        const t = claws === 'short' || claws === 'hide-talon' ? hide : tint;
        for (const curl of [0, 0.37, 0.9, 1]) {
          for (const [point, push, cup, to] of [
            [0, 0, 0, undefined],
            [0.6, 0.4, 0.7, [0.1, 0.9, 0.3]],
          ] as const) {
            hand(
              out,
              [1, 2, 3],
              [0.1, -0.9, 0.2],
              [0.9, 0.1, 0.05],
              [0.02, 0.2, -0.95],
              curl,
              t,
              point,
              push,
              to as Vec3 | undefined,
              b,
              cup,
              lite,
              lights,
              claws,
              grow,
              spread,
              hook,
              little,
              kote,
              talon,
              part,
            );
          }
        }
        return fnv(out.a.subarray(0, out.length));
      },
    );
    // Taken from master's build before the speed-up (3eaf232b); the xeno's two (claws `true`) anew on
    // 2026-12-30, its colours, its horn claws and its thicker sinews;
    // the man's (`false` and his zombie's 'talon' hand) the same day, his flattened wrist and its strap.
    expect(hashes).toEqual([
      1405177872, 3903600853, 802002159, 3243872913, 3402163568, 3152903107, 3711465150, 2658406702,
      2615109064, 4221703005, 1702015569, 2558605267,
    ]);
  });

  it('gives the same floats from the kept palm and gear as from a fresh build, for two glove colours', () => {
    const build = (t: number[], curl: number) => {
      const b = shape(curl, t, 0, 0, undefined, bare, 0, false, false);
      return fnv(b.v);
    };
    for (const t of [tint, [0.6, 0.1, 0.1]]) {
      build(t, 0.5);
      // A new curl: the still parts come from the kept copy.
      const kept = build(t, 0.3);
      // More glove colours than the cache keeps push this one out, so the next build is fresh.
      for (let i = 0; i < 80; i++) {
        build([i / 100, 0.5, 0.5], 0.1);
      }
      expect(build(t, 0.3)).toBe(kept);
    }
  });
});
