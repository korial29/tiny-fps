// The insurgent city's maps (docs/UPRISING.md) come in a lazy chunk: some 14 KB gzip that no other match needs.
// This table is the entries' tie to it, as the caves' (caves/registry.ts): the chunk registers itself here once
// loaded (load.ts, ready.ts), and mapOf() (maps.ts) reads it. No DOM, no Node API.
import type { revoltIn } from './revolt-maps';

/** The city as a mode plays it (revolt-maps.ts revoltIn()). */
export type RevoltMaps = typeof revoltIn;

const table: { maps?: RevoltMaps } = {};

export const registerRevolt = (maps: RevoltMaps): void => void (table.maps = maps);

/** The city's maps; none until their chunk is in. */
export const revoltMaps = (): RevoltMaps | undefined => table.maps;
