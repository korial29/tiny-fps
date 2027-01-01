// The insurgent city in the registry at once, for a host with no chunk to wait for: the server's and the
// room entry's builds, as the caves' (room/caves/ready.ts).
import { revoltIn } from './revolt-maps';
import { registerRevolt } from './registry';

/** Called as those entries start, before any Room is made. */
export const readyRevolt = (): void => registerRevolt(revoltIn);
