import { expect, it, vi } from 'vitest';
import type * as Glove from '../body/glove';
import { Verts } from '../verts';
import { jarlKit, loadJarl } from './kit';

/** What hand() was given to write in. */
const outs = vi.hoisted(() => [] as unknown[]);
vi.mock('../body/glove', async importOriginal => {
  const glove = await importOriginal<typeof Glove>();
  return {
    ...glove,
    hand: (...a: Parameters<typeof glove.hand>) => {
      outs.push(a[0]);
      glove.hand(...a);
    },
  };
});

// 2027-01-01: his hands, built at load into a plain array, left hand()'s copy of the own hands some
// twenty times slower for his whole fight, 5 ms a frame (docs/PERFORMANCE.md, rule 10).
it('builds his hands into a Verts, as the frame does the own ones', async () => {
  await loadJarl();
  jarlKit.steps!().forEach(step => step());
  expect(outs.length).toBeGreaterThan(0);
  expect(outs.every(o => o instanceof Verts)).toBe(true);
}, 60000);
