// The caves in the registry at once, for a host with no chunk to wait for: the server's and the room
// entry's builds, as server/tactics.ts registers the generators.
import { CAVES } from '../../caves/level';
import { registerHost, registerLevel } from '../../caves/registry';
import * as host from './host';

/** Called as those entries start, before any Room is made. */
export const readyCaves = (): void => {
  registerLevel(CAVES);
  registerHost(host);
};
