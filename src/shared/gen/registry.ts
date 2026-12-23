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

/** Whether a map has a nav route from the first team's flag stand to the second's (escort, vip/route.ts). */
export type Routed = (def: WorldDef) => boolean;

/** The tactics' open map of a key from a seed (gen/open/index.ts openOf()): none for a key without a setting. */
export type Opener = Generated;

const table: { generated?: Generated; routed?: Routed; open?: Opener } = {};

/** Puts the generator, and the route check that rides in its chunk, in the table: the chunk's, or the tests' setup's. */
export const register = (g: Generated, routed?: Routed, open?: Opener): void => {
  table.generated = g;
  table.routed = routed;
  table.open = open;
};

/**
 * Whether escort can be played on `def` (the conquest's uprising draw): the chunk's check, which
 * reads the nav; true while the chunk is out, where only the hand-made maps are drawn (and every one
 * of them has a route, gen/route.test.ts).
 */
export const routable: Routed = def => table.routed?.(def) ?? true;

/** The registered generator; none until the chunk is in. */
export const generator = (): Generated | undefined => table.generated;

/** The registered open maps' generator (the tactics mode, the user, 2026-12-22); none until the chunk is in. */
export const opener = (): Opener | undefined => table.open;
