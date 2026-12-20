export type {
  MatchResult,
  PlayerInfo,
  SocketLike,
  TinyFps,
  TinyFpsEvent,
  TinyFpsOptions,
} from './play/types';
export { tinyFps } from './play/entry';
export { CLASSES, MAP_KEYS, MAP_LIST, MODES, classesFor } from './catalog';
export type { ClassKey } from './catalog';
// The classes' models come in a chunk of their own: a page asks for it once its menu is painted,
// and tinyFps() asks for it anyway (package.json has no side effects: importing this does not).
export { loadClasses } from './classes/kit';
// So does the weapons' and vehicles' drawing code, the same way.
export { loadWeapons } from './weapons/kit';
// And the character screen's first picture (hud/cast/warm.ts): a page builds it while its menu
// idles, so the screen shows its runner at once.
export { warmLobby } from './hud/cast/warm';
// And the maps drawn from a seed (the conquest's lesser territories): tinyFps() loads them before
// it builds such a map; a page may ask earlier.
export { loadGenerators } from '../shared/gen/load';
