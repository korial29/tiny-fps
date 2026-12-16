// The maps drawn from a seed come in a lazy chunk of their own (gen/generators.ts): only the
// conquest's lesser territories play them (the user, 2026-12-16), so neither browser library
// carries the generator. This table is the entry's whole tie to it: the chunk registers its
// `generated` here once loaded, and mapOf() (maps.ts) reads it. Each library (client, local host)
// has its own copy of this table: each loads the chunk before it builds a world from a seed.
// No DOM, no Node API.
import type { WorldDef } from '../world';

/** A key's map drawn from a seed (gen/index.ts generated()): none for a key with no generator or no seed that passes. */
export type Generated = (key: string, seed: number) => WorldDef | undefined;

const table: { generated?: Generated } = {};
let loading: Promise<void> | undefined;

/** Puts the generator in the table: the chunk's, or the tests' setup's. */
export const register = (g: Generated): void => {
  table.generated = g;
};

/** The registered generator; none until the chunk is in. */
export const generator = (): Generated | undefined => table.generated;

/** Loads the chunk and registers its generator, once: await it before a world is built from a seed. */
export const loadGenerators = (): Promise<void> =>
  (loading ??= import('./generators').then(
    m => register(m.generated),
    (e: unknown) => {
      // A failed load can be tried again (the match then plays the hand-made map, mapOf()).
      loading = undefined;
      throw e;
    },
  ));
