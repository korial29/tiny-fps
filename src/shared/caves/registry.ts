// The caves (docs/CAVES.md) are played by the conquest's first level alone: their map and what only their
// host runs come in lazy chunks. This table is the entries' tie to them: each chunk registers itself here
// once loaded (load.ts, room/caves/load.ts), mapOf() (maps.ts) reads the map, Room and Ctf the host's part.
// No DOM, no Node API.
import type * as host from '../room/caves/host';
import type { WorldDef } from '../world';

/** What the caves' host runs, as the functions of its chunk's root (room/caves/host.ts). */
export type CavesHost = typeof host;

const table: { level?: WorldDef; host?: CavesHost } = {};

export const registerLevel = (level: WorldDef): void => void (table.level = level);
export const registerHost = (part: CavesHost): void => void (table.host = part);

/** The caves' map; none until its chunk is in. */
export const cavesLevel = (): WorldDef | undefined => table.level;
/** What their host runs; none until its chunk is in. */
export const cavesHost = (): CavesHost | undefined => table.host;
