// The bots' map of a world: a navigation mesh of the floor a body's middle may stand on, made from
// the brushes alone (their tops less what stands on them, docs/BOTS.md) and the relief, joined by
// portals where a body walks, steps or drops from one to the next, and by a link where it jumps
// and pulls itself up (a crate, a ledge). HIGHLINE's routes, the moon's crossings, Landfall's way
// round the tail and Seraphfall's three routes (routes.ts) add their jumps, slides and hangs as
// links, flown as the tests fly them. A way is A* over the rectangles, then the funnel pulls it straight through the
// portals.
export type { Edge, Nav, Poly, Step, Vec3 } from './nav/types';
export { PASS } from './nav/types';
export { WADE } from './nav/constants';
export { ROUTES, end } from './nav/crossings';
export { barred, heightAt } from './nav/geometry';
export { ashore, locate, stoops } from './nav/locate';
export { navBuilt, navOf } from './nav/build';
export { funnel, path } from './nav/path';
export { ahead } from './nav/short';
