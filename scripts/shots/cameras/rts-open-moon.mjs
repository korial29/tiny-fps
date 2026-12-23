// The tactics' open maps on Tranquility (src/shared/gen/open/moon/, the user, 2026-12-22,
// `--seed <n>`): the same frame as Highline's (rts-open.mjs), whose cameras it shares: 136 to 152 m
// wide (x), 214 to 228 m long, red's flag at high z, the ground at y 12, the plain round it at y 0.
// Never moved to flatter a result; add a camera under a new name instead.
import open from './rts-open.mjs';

const free = (eye, at, fov = 50) => ({ eye, at, fov });
const shared = ['open-above', 'open-tactics', 'open-base', 'open-plaza', 'open-plaza-high'];

export default {
  ...open,
  page: { ...open.page, map: 'tranquility' },
  cams: {
    ...Object.fromEntries(shared.map(k => [k, open.cams[k]])),
    // The ramps' and the bridges' cameras by plan, Highline's.
    'ramp-boulevards': open.cams['ramp-boulevards'],
    'ramp-crown': open.cams['ramp-crown'],
    'ramp-diagonal': open.cams['ramp-diagonal'],
    'bridge-canals': open.cams['bridge-canals'],
    // At eye height before the great crater of the plan of craters (seeds 4, 30, 36).
    'crater-mare': free([70, 13.7, 84], [46, 10.5, 69], 75),
    // At a spawn's eye before red's flag, looking back at its screen and the base behind it.
    'open-screen': free([70, 13.7, 176], [73, 14.5, 215], 75),
    // At a bank's foot on the west edge, down along it: no boot sunk, no hard line (the user, 2026-12-23).
    'bank-foot': free([6, 13.7, 95], [0.5, 11.6, 90], 60),
    // From the middle of the map at eye height, out over the west edge: the plain, the ranges.
    'open-out': free([40, 13.7, 95], [-20, 14, 80], 75),
  },
};
