// A map's scenery on its way (decor.ts): asked for once more when its chunk fails, and one build
// for the page and the game that ask together.
import { beforeEach, expect, it, vi } from 'vitest';
import type { WorldDef } from '../../../shared/world';
import type { Decor } from '../scene';

const chunk = vi.hoisted(() => ({ load: undefined as unknown as () => Promise<unknown> }));
vi.mock('./registry', () => ({ sceneryFor: () => ({ load: () => chunk.load() }) }));
const { decor } = await import('./decor');

const made = {} as Decor;
beforeEach(() => vi.restoreAllMocks());

it('tries a scenery whose chunk failed a second time, and shares the build under way', async () => {
  const load = vi.fn(() => Promise.resolve(made)).mockRejectedValueOnce(new Error('offline'));
  chunk.load = load;
  const def = {} as WorldDef;
  const [a, b] = [decor(def), decor(def)];
  expect(await a).toBe(made);
  expect(await b).toBe(made);
  expect(load).toHaveBeenCalledTimes(2);
  // Kept: there at once.
  expect(decor(def)).toBe(made);
});

it('rejects after the second failure, and may be asked again', async () => {
  chunk.load = () => Promise.reject(new Error('offline'));
  const def = {} as WorldDef;
  await expect(decor(def)).rejects.toThrow('offline');
  chunk.load = () => Promise.resolve(made);
  expect(await decor(def)).toBe(made);
});
