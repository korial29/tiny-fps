// What the menus tell and show of the insurgent city without its map, which comes in a lazy chunk (registry.ts):
// its words, its sky and its first slab, over which the character screen stands the classes (hud/cast/warm.ts
// studioOf()). The maps spread it (level.ts, arena.ts), so the words are written once. Light: the entries carry it.
import { TEX } from '../types';
import type { GameMode } from '../mode';
import { REVOLT_MAP } from '../uprising/data';
import type { TeamDef, WorldDef } from '../world';

const gate: TeamDef = { base: [0, 0, 38], spawns: [[0, 0, 38, 0]] };

/** The uprising's. Its brush is the city's first (layout.ts) and its floor data.ts KILL (registry.test.ts). */
export const REVOLT_CARD: WorldDef = {
  armor: true,
  name: 'The Insurgent City',
  tag: 'A rising city by night',
  lore: 'The city was ours for a week. Tonight its people hold the streets, and three transmitters call the rest to join them. Silence them, and their leader will have to come out.',
  // The moon high behind the garrison: the faces the player comes to are lit, the lanes are not.
  sun: { dir: [-0.42, 0.72, 0.55], color: [0.5, 0.58, 0.8] },
  sky: [
    [0.016, 0.022, 0.055],
    [0.13, 0.085, 0.1],
  ],
  fog: [0.07, 0.055, 0.075, 0.003],
  teams: [gate, gate],
  floor: -8,
  brushes: [
    {
      min: [-48, -2, -48],
      max: [48, -0.1, 48],
      top: TEX.STONE,
      side: TEX.STONE,
      tint: [0.5, 0.52, 0.58],
    },
  ],
};

/** The modes the menus offer it in (mode.ts SOME_MODES), without the uprising's rules. */
export const ARENA_CARD: WorldDef = {
  ...REVOLT_CARD,
  tag: 'A looted city by night',
  lore: 'The transmitters called, and nobody came to put the fires out. Shops, shutters and roofs belong to whoever is still standing, and the masts blink over it all.',
};

/** The card of the map `key` in `mode`, for the map that comes in a chunk; none for the others: their own map tells it. */
export const cardOf = (key: string | undefined, mode?: GameMode): WorldDef | undefined =>
  key !== REVOLT_MAP
    ? undefined
    : mode == 'deathmatch' || mode == 'survival' || mode == 'ctf'
      ? ARENA_CARD
      : REVOLT_CARD;
