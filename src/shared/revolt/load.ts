// Loads the insurgent city's maps (revolt-maps.ts) into the registry: the page's, before the match is mounted
// (client/play/late.ts), and the same-browser host's, before it makes the room or takes the pick of its
// next map (local/index.ts). Apart from the registry, which maps.ts imports: only who imports this file emits the chunk.
import { twice } from '../twice';
import { registerRevolt } from './registry';

let loading: Promise<void> | undefined;

/** Loads the maps and registers them, once: await it before a world is built from one. */
export const loadRevolt = (): Promise<void> =>
  (loading ??= twice(() => import('./revolt-maps')).then(
    m => registerRevolt(m.revoltIn),
    (e: unknown) => {
      // A failed load can be tried again.
      loading = undefined;
      throw e;
    },
  ));
