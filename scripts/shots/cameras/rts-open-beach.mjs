// The tactics' open maps on Landfall (src/shared/gen/open/beach/, the user, 2026-12-22,
// `--seed <n>`): the same frame as Highline's (rts-open.mjs), whose cameras it shares: 136 to 152 m
// wide (x), 214 to 228 m long, red's flag at high z, the ground at y 12, the sea past x 0.
// Never moved to flatter a result; add a camera under a new name instead.
import open from './rts-open.mjs';

const free = (eye, at, fov = 50) => ({ eye, at, fov });
const shared = ['open-above', 'open-tactics', 'open-base', 'open-plaza', 'open-plaza-high'];

export default {
  ...open,
  page: { ...open.page, map: 'landfall' },
  cams: {
    ...Object.fromEntries(shared.map(k => [k, open.cams[k]])),
    // The ramps' and the bridges' cameras by plan, Highline's.
    'ramp-boulevards': open.cams['ramp-boulevards'],
    'ramp-crown': open.cams['ramp-crown'],
    'ramp-diagonal': open.cams['ramp-diagonal'],
    // Beside a bridge of the plan of canals (seed 1), and low over a river's bank by it.
    'bridge-canals': free([60, 13.7, 172], [66, 12.4, 140], 75),
    'river-canals': free([48, 19, 158], [58, 11, 140], 60),
    // At eye height by a bay of the plan of bays (seeds 4, 30, 36).
    'bay-bays': free([46, 13.7, 176], [22, 11.5, 140], 75),
    // At a spawn's eye before red's flag, looking back at its palisade and the jungle behind it.
    'open-screen': free([70, 13.7, 176], [73, 14.5, 215], 75),
    // From the middle of the map at eye height, out over the sea's side and over the jungle's.
    'open-sea': free([30, 13.7, 95], [-20, 12.5, 88], 75),
    'open-jungle': free([110, 13.7, 95], [150, 14, 88], 75),
    // At the bank's foot, down along it: no boot sunk, no hard line.
    'bank-foot': free([6, 13.7, 95], [0.5, 11.6, 90], 60),
    // Low over the sea, the whole clearing before the jungle and the volcano.
    'open-coast': free([-46, 40, 150], [70, 10, 108], 55),
  },
};
