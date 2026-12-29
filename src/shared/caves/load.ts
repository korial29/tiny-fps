// Loads the caves' map (level.ts) into the registry: the page's, before the match is mounted
// (client/play/entry.ts), and the host's with its rules (room/caves/load.ts). Apart from the registry,
// which maps.ts imports: only who imports this file emits the chunk. No DOM, no Node API.
import { twice } from '../twice';
import { registerLevel } from './registry';

let loading: Promise<void> | undefined;

/** Loads the map and registers it, once: await it before a world is built from it. */
export const loadCaves = (): Promise<void> =>
  (loading ??= twice(() => import('./level')).then(
    m => registerLevel(m.CAVES),
    (e: unknown) => {
      // A failed load can be tried again.
      loading = undefined;
      throw e;
    },
  ));
