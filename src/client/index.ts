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

import { loadClasses } from './classes/kit';

// The classes' models come in a chunk of their own (classes/kit.ts), asked for right after the
// page's first picture: the menu paints without them, and they are in by the time a match starts.
if (typeof requestAnimationFrame == 'function') {
  requestAnimationFrame(() => setTimeout(() => void loadClasses()));
}
