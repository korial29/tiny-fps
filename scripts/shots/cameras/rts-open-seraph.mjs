// The tactics' open maps on Seraphfall (src/shared/gen/open/seraph/, the user, 2026-12-22,
// `--seed <n>`): the same frame as Highline's (rts-open.mjs), whose cameras it shares: 136 to 152 m
// wide (x), 214 to 228 m long, red's flag at high z, the ground at y 12, the lake of lava at y -2.
// Never moved to flatter a result; add a camera under a new name instead.
import open from './rts-open.mjs';

const free = (eye, at, fov = 50) => ({ eye, at, fov });
const shared = ['open-above', 'open-tactics', 'open-base', 'open-plaza', 'open-plaza-high'];

export default {
  ...open,
  page: { ...open.page, map: 'seraphfall' },
  cams: {
    ...Object.fromEntries(shared.map(k => [k, open.cams[k]])),
    // The ramps' and the bridges' cameras by plan, Highline's.
    'ramp-boulevards': open.cams['ramp-boulevards'],
    'ramp-crown': open.cams['ramp-crown'],
    'ramp-diagonal': open.cams['ramp-diagonal'],
    'bridge-canals': open.cams['bridge-canals'],
    // On red's shore before the middle bridge of the isles (seeds 4, 30, 36), at eye height.
    'bridge-isles': free([70, 13.7, 168], [72, 12.4, 120], 75),
    // At a spawn's eye before red's flag, looking back at the choir's screen behind it.
    'open-screen': free([70, 13.7, 176], [73, 14.5, 215], 75),
    // From the middle of the map at eye height, out over the west edge: the crater, the ribs.
    'open-out': free([40, 13.7, 95], [-20, 14, 80], 75),
  },
};
