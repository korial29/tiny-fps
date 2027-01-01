// What an embedding page needs to build its own menus: the maps, the modes and the classes by key.
// A plain table, not MAPS: importing src/shared/maps.ts would pull every map's geometry into the
// main bundle. catalog.test.ts checks the table against MAPS.
import { ROLE, roleOf, rolesOf } from '../../shared/kit';
import { defaultModeOn, playsOn, type GameMode } from '../../shared/mode';

export type ClassKey = 'marine' | 'ninja' | 'astronaut' | 'xeno' | 'hunter';

/** The public class names, by the number the wire carries (ROLE). */
const ROLE_OF: Record<ClassKey, number> = {
  marine: ROLE.MARINE,
  ninja: ROLE.NINJA,
  astronaut: ROLE.ASTRONAUT,
  xeno: ROLE.XENO,
  hunter: ROLE.HUNTER,
};

/** The ROLE number of a class name; undefined for anything else. */
export const roleNumber = (key: string | undefined): number | undefined =>
  key !== undefined && Object.hasOwn(ROLE_OF, key) ? ROLE_OF[key as ClassKey] : undefined;

/** The name of a ROLE number. */
export const roleKey = (role: number | undefined): ClassKey | undefined =>
  (Object.keys(ROLE_OF) as ClassKey[]).find(k => ROLE_OF[k] == role);

/** The maps, by key (the one TinyFpsOptions.map takes); `helmets` is the moon's, which decides the classes. */
export const MAP_LIST: readonly { key: string; name: string; helmets: boolean }[] = [
  { key: 'highline', name: 'Highline', helmets: false },
  { key: 'tranquility', name: 'Tranquility', helmets: true },
  { key: 'landfall', name: 'Landfall', helmets: false },
  { key: 'seraphfall', name: 'Seraphfall', helmets: false },
  // In deathmatch and survival alone (the user, 2027-01-01; SOME_MODES in src/shared/mode.ts).
  { key: 'revolt', name: 'The Insurgent City', helmets: false },
];

export const MAP_KEYS: readonly string[] = MAP_LIST.map(m => m.key);

export const MODES: readonly { key: GameMode; name: string }[] = [
  { key: 'ctf', name: 'Capture the flag' },
  { key: 'survival', name: 'Survival' },
  { key: 'deathmatch', name: 'Deathmatch' },
];

/** The landing: offered on Landfall alone, where its own map is (docs/ASSAULT.md). */
const LANDING = { key: 'assault', name: 'The landing' } as const;

/** What the landing is, in a line (the mode list of a menu). */
export const LANDING_PITCH = 'Attack from the sea, take a bunker, then the summit.';

const SOME = MODES.filter(m => playsOn(m.key, 'revolt'));

/** The modes a map offers: MODES, plus the landing on Landfall, less those the insurgent city does not play. */
export const modesOn = (map?: string): readonly { key: GameMode; name: string }[] =>
  map == 'landfall' ? [LANDING, ...MODES] : map == 'revolt' ? SOME : MODES;

/** The mode played when `mode` is asked on the map: itself if the map offers it, else the map's default. */
export const modeOn = (mode: string | undefined, map?: string): GameMode =>
  modesOn(map).find(m => m.key == mode)?.key ?? defaultModeOn(map);

export const CLASSES: readonly { key: ClassKey; name: string }[] = [
  { key: 'marine', name: 'Marine' },
  { key: 'ninja', name: 'Ninja' },
  { key: 'astronaut', name: 'Astronaut' },
  { key: 'xeno', name: 'Xeno' },
  { key: 'hunter', name: 'Hunter' },
];

const helmetsOf = (map?: string) => ({
  helmets: MAP_LIST.find(m => m.key == map)?.helmets ?? false,
});

/**
 * The class keys a person may pick on the map in the mode, the default first. An unknown map is
 * Highline. In survival the xeno is the bots' alone.
 */
export const classesFor = (map?: string, mode?: GameMode): ClassKey[] =>
  rolesOf(helmetsOf(map))
    .filter(r => mode != 'survival' || r != ROLE.XENO)
    .map(r => roleKey(r)!);

/** The class played when `key` is asked on the map in the mode: the key if offered, else the default. */
export const classOn = (key: string | undefined, map?: string, mode?: GameMode): ClassKey => {
  const all = classesFor(map, mode);
  const n = roleOf(roleNumber(key), helmetsOf(map));
  return all.find(k => ROLE_OF[k] == n) ?? all[0];
};
