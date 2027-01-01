// The maps that come in a lazy chunk of their own: the caves' (shared/caves/registry.ts) and the insurgent
// city's (shared/revolt/registry.ts). The mount waits for them (entry.ts), and never plays another map in their place.
import { CAVES_MAP } from '../../shared/caves/data';
import { loadCaves } from '../../shared/caves/load';
import { cavesLevel } from '../../shared/caves/registry';
import { loadRevolt } from '../../shared/revolt/load';
import { revoltMaps } from '../../shared/revolt/registry';
import { REVOLT_MAP } from '../../shared/uprising/data';

/** What loads the map `key` while it is not in; none for a map that is there. */
export const lateMap = (key?: string): (() => Promise<void>) | undefined =>
  key === CAVES_MAP && !cavesLevel()
    ? loadCaves
    : key === REVOLT_MAP && !revoltMaps()
      ? loadRevolt
      : undefined;

/** Has the map `key` on its way, if it is one of them: whoever needs it then waits for the same load, or tries again. */
export const fetchMap = (key?: string): void => void lateMap(key)?.().catch(() => {});
