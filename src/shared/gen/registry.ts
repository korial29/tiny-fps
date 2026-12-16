// The maps drawn from a seed come in a lazy chunk of their own (gen/generators.ts): only the
// conquest's lesser territories play them (the user, 2026-12-16), so neither browser library
// carries the generator. This table is the entry's tie to it: the chunk registers its `generated`
// here once loaded (load.ts loadGenerators(), which only the client imports), and mapOf()
// (maps.ts) reads it. The local host's library never loads it: the page hands its room the map
// it drew (local/index.ts localSocket()).
// No DOM, no Node API.
import type { WorldDef } from '../world';

/** A key's map drawn from a seed (gen/index.ts generated()): none for a key with no generator or no seed that passes. */
export type Generated = (key: string, seed: number) => WorldDef | undefined;

const table: { generated?: Generated } = {};

/** Puts the generator in the table: the chunk's, or the tests' setup's. */
export const register = (g: Generated): void => {
  table.generated = g;
};

/** The registered generator; none until the chunk is in. */
export const generator = (): Generated | undefined => table.generated;
