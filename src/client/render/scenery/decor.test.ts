// A map's scenery on its way (decor.ts): asked for once more when its chunk fails, and one build
// for the page and the game that ask together.
import { beforeEach, expect, it, vi } from 'vitest';
import type { WorldDef } from '../../../shared/world';
import type { Decor } from '../scene';

const chunk = vi.hoisted(() => ({
  load: undefined as unknown as (def: unknown, crests: unknown) => Promise<unknown>,
  crests: false,
}));
vi.mock('./registry', () => ({
  sceneryFor: () => ({ crests: chunk.crests, load: chunk.load }),
}));
const { decor } = await import('./decor');

const made = {} as Decor;
beforeEach(() => {
  vi.restoreAllMocks();
  chunk.crests = false;
});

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

it('builds a map with crests once for a pair, and again for another, keeping the last alone', async () => {
  chunk.crests = true;
  const load = vi.fn((_: unknown, crests: unknown) => Promise.resolve({ crests } as never));
  chunk.load = load;
  const def = {} as WorldDef;
  const [a, b] = [decor(def, [[4], [0]]), decor(def, [[4], [0]])];
  expect(await a).toBe(await b);
  expect(load).toHaveBeenCalledTimes(1);
  expect(decor(def, [[4], [0]])).toBe(await a);
  const bare = await decor(def, [[], []]);
  expect(bare).not.toBe(await a);
  expect(load).toHaveBeenLastCalledWith(def, [[], []]);
  expect(decor(def, [[], []])).toBe(bare);
  // One kept a map: the first pair's is built afresh.
  expect(decor(def, [[4], [0]])).toBeInstanceOf(Promise);
  expect(load).toHaveBeenCalledTimes(3);
});

it('keeps the pair asked last, whichever build ends first', async () => {
  chunk.crests = true;
  const done: (() => void)[] = [];
  chunk.load = (_, crests) => new Promise(ok => done.push(() => ok({ crests })));
  const def = {} as WorldDef;
  const [old, late] = [decor(def, [[4], [0]]), decor(def, [[1], []])];
  done[1]();
  const kept = await late;
  done[0]();
  expect(await old).not.toBe(kept);
  expect(decor(def, [[1], []])).toBe(kept);
});

it('builds a map without crests once, whatever the pair', async () => {
  const load = vi.fn(() => Promise.resolve(made));
  chunk.load = load;
  const def = {} as WorldDef;
  await decor(def, [[4], [0]]);
  expect(decor(def, [[], []])).toBe(made);
  expect(load).toHaveBeenCalledTimes(1);
});
