// The maps a room can play, by the key `Rules.map` and the roster carry.
import { ALTAR } from './altar/level';
import { BEACH } from './beach';
import { BEACHHEAD } from './beachhead/level';
import type { BossKind } from './boss/kinds';
import { CAVES_MAP } from './caves/data';
import { cavesLevel } from './caves/registry';
import { DEN } from './den/level';
import { FORT_KEY } from './fort/data';
import { FORT } from './fort/level';
import { generator } from './gen/registry';
import { HIGHLINE } from './map';
import type { GameMode } from './mode';
import { MOON, MOON_SURVIVAL } from './moon';
import { PALACE_KEY } from './palace/data';
import { PALACE } from './palace/level';
import { revoltMaps } from './revolt/registry';
import { SERAPH } from './seraph';
import { REVOLT_MAP } from './uprising/data';
import type { WorldDef } from './world';
import { YARD } from './yard/level';

export const MAPS: Record<string, WorldDef> = {
  highline: HIGHLINE,
  tranquility: MOON,
  landfall: BEACH,
  seraphfall: SERAPH,
};

/**
 * The arenas: maps a game mode plays of its own, out of the maps' rotation and the menus (MAPS):
 * the Dictator's palace, the boss mode's (boss/data.ts BOSS_MAP; the user, 2026-12-19: a new
 * throne room for his fight); the night fort, the infiltration's (docs/INFILTRATION.md, the user,
 * 2026-12-28). mapOf() and mapKey() know them; the map picks (room/receive.ts) do not. Two more are
 * apart, their maps in a lazy chunk: the caves, the conquest's first level (docs/CAVES.md, the user,
 * 2026-12-28; caves/registry.ts), and the insurgent city, the uprisings' (docs/UPRISING.md, the user,
 * 2027-01-01; revolt/registry.ts), which the map picks know in the modes it is offered in (mode.ts SOME_MODES).
 */
export const ARENAS: Record<string, WorldDef> = {
  [PALACE_KEY]: PALACE,
  [FORT_KEY]: FORT,
};

/**
 * A map's own variant in a game mode, where it has one: Tranquility in survival has no ships and no
 * orbital station (the user, 2026-12-11, MOON_SURVIVAL). Landfall in the landing ('assault') is its
 * own asymmetric map, the beachhead (the user, 2026-12-19, docs/ASSAULT.md): barges, a beach under
 * fire, a hill with two bunkers and a command post; the symmetric Landfall stays for the others.
 * The insurgent city's variants come with it (revolt/revolt-maps.ts).
 */
const VARIANTS: Partial<Record<GameMode, Record<string, WorldDef>>> = {
  survival: { tranquility: MOON_SURVIVAL },
  assault: { landfall: BEACHHEAD },
};

/**
 * A map's own variant in a boss's fight (Rules.boss), before its mode's: the Jarl fights in his den, a
 * closed part of Landfall (den/, docs/JARL.md; the user, 2026-12-25: no new map, the capital keeps its
 * identity); the Dreadnought in its yard, a closed part of Highline (yard/, docs/DREADNOUGHT.md); Kazehime at her
 * altar (altar/, docs/KAZEHIME.md), the ruined nave over Seraphfall.
 */
const DENS: Partial<Record<BossKind, Record<string, WorldDef>>> = {
  jarl: { landfall: DEN },
  dreadnought: { highline: YARD },
  kazehime: { seraphfall: ALTAR },
};

/** The fallback's warning is said once. */
let warned = false;

/**
 * The map of a key, in the game `mode` when given (its variant there, the same object each call):
 * an unknown or missing key is HIGHLINE. With a `seed`, a key with a generator (gen/) gives its
 * map drawn from the seed instead, the same for every caller (the conquest's lesser territories,
 * the user, 2026-12-16). In mode 'boss', `boss` is who is fought: his own variant first (DENS). The room and the client both build their world from it, each once its
 * library has loaded the generators' chunk (gen/registry.ts loadGenerators()). Before that, a
 * seed plays the hand-made map, with a warning: host and client fall back alike. The caves and the
 * insurgent city too are there once their chunk is in (caves/registry.ts, revolt/registry.ts): neither a page nor
 * a host starts them without it.
 */
export const mapOf = (key?: string, mode?: GameMode, seed?: number, boss?: BossKind): WorldDef => {
  const gen = generator();
  if (seed !== undefined && key !== undefined && !gen && !warned) {
    warned = true;
    console.warn(
      `mapOf(): seed ${seed} without the generators' chunk: the hand-made map is played`,
    );
  }
  const drawn = seed !== undefined && key !== undefined ? gen?.(key, seed) : undefined;
  if (drawn) {
    return drawn;
  }
  if (key === CAVES_MAP) {
    const caves = cavesLevel();
    if (caves) {
      return caves;
    }
    console.warn('mapOf(): the caves without their chunk: Highline is played');
  }
  if (key === REVOLT_MAP) {
    const city = revoltMaps();
    if (city) {
      return city(mode);
    }
    console.warn('mapOf(): the insurgent city without its chunk: Highline is played');
  }
  const den = mode === 'boss' && boss ? DENS[boss] : undefined;
  if (den && key !== undefined && Object.hasOwn(den, key)) {
    return den[key];
  }
  const own = mode && VARIANTS[mode];
  return (
    (key !== undefined &&
      ((own && Object.hasOwn(own, key) && own[key]) ||
        (Object.hasOwn(MAPS, key) && MAPS[key]) ||
        (Object.hasOwn(ARENAS, key) && ARENAS[key]))) ||
    HIGHLINE
  );
};

/** The key of a known map (an arena's too), else 'highline'. */
export const mapKey = (key?: string): string =>
  key !== undefined &&
  (Object.hasOwn(MAPS, key) ||
    Object.hasOwn(ARENAS, key) ||
    key === CAVES_MAP ||
    key === REVOLT_MAP)
    ? key
    : 'highline';
