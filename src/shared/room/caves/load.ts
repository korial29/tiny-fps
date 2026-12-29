// Loads what the caves' host runs (host.ts) into the registry, with their map: the same-browser host's
// (local/index.ts), before it makes the room. No page that only plays imports it. No DOM, no Node API.
import { loadCaves } from '../../caves/load';
import { registerHost } from '../../caves/registry';
import { twice } from '../../twice';

let loading: Promise<void> | undefined;

/** Loads the host's part and the map, once: await it before a Room of the caves (Rules.escape) is made. */
export const loadCavesHost = (): Promise<void> =>
  (loading ??= Promise.all([twice(() => import('./host')), loadCaves()]).then(
    ([host]) => registerHost(host),
    (e: unknown) => {
      // A failed load can be tried again.
      loading = undefined;
      throw e;
    },
  ));
