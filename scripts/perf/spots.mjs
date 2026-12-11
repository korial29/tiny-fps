// The spots a run visits, from the command line: the maps' fixed perf cameras, or a targeted set.
import { TARGETS } from '../shots/cameras/index.mjs';
import { characterSpots, heading, pointSpots } from './lod.mjs';

export const CHARACTERS = ['ninja', 'marine', 'hunter', 'xeno', 'astronaut'];
export const ROLES = { marine: 0, ninja: 1, astronaut: 2, xeno: 3, hunter: 4 };
const FOV = 75;

const cam = (map, name) => {
  const c = TARGETS[map]?.cams[name];
  if (!c?.eye) {
    throw new Error(`${map} has no camera ${name} with an eye and a look`);
  }
  return c;
};

/** The runners of the `close` spot: a row of five, one of each class the map offers in turn, 3 m ahead. */
const closeRunners = () => [-2, -1, 0, 1, 2].map(k => ({ d: 3, side: k * 1.1, swing: 0.5 }));

/** The normal sweep's spots of `map`: base, busy and heavy at the map's perf cameras, close with its runners. */
export const mapSpots = map => {
  const { perf } = TARGETS[map];
  return Object.entries(perf).map(([name, camName]) => {
    const { eye, at } = cam(map, camName);
    return {
      name,
      cam: camName,
      eye,
      at,
      fov: FOV,
      ...(name === 'close' ? { runners: closeRunners(), lod: 'lod 3 (d<4), five runners' } : {}),
    };
  });
};

/**
 * What a run visits: `[{ map, spots: [{ name, eye, at, runners?, dist?, lod? }] }]`. Modes, in order:
 * a character target (on `opts.map`), a map target with `--at` or `--cams`, else the sweep of
 * `opts.maps` and `opts.spots`.
 */
export const plan = opts => {
  const t = opts.target;
  if (t && (CHARACTERS.includes(t) || (TARGETS[t] && TARGETS[t].kind === 'model'))) {
    const role = ROLES[t];
    const map = opts.map;
    if (!TARGETS[map]?.perf) {
      throw new Error(`unknown map ${map}`);
    }
    return [{ map, spots: characterSpots(cam(map, TARGETS[map].perf.close), role) }];
  }
  if (t && !TARGETS[t]) {
    throw new Error(`unknown target ${t}: ${[...CHARACTERS, ...Object.keys(TARGETS)].join(', ')}`);
  }
  if (t) {
    if (opts.at) {
      const dir = heading({ at: opts.at, look: opts.look, yaw: opts.yaw });
      return [{ map: t, spots: pointSpots(t, opts.at, dir) }];
    }
    if (opts.cams) {
      return [
        {
          map: t,
          spots: opts.cams.map(name => ({ name, cam: name, ...cam(t, name), fov: FOV })),
        },
      ];
    }
  }
  const maps = t ? [t] : opts.maps;
  return maps.map(map => ({
    map,
    spots: mapSpots(map).filter(s => opts.spots.includes(s.name)),
  }));
};

/** Path fragments that say a map is the one a change touches (for --quick). */
const MAP_PATHS = {
  highline: ['highline', 'shared/map', 'maps/highline'],
  tranquility: ['moon', 'station'],
  landfall: ['beach', 'landfall', 'seabed', 'palms', 'jungle', 'foliage'],
  seraphfall: ['seraph'],
};

/** The maps among `files` (changed paths) that a change touches, Highline when none shows. */
export const affectedMaps = files => {
  const hit = Object.keys(MAP_PATHS).filter(m =>
    files.some(f => MAP_PATHS[m].some(p => f.includes(p))),
  );
  return hit.length ? hit : ['highline'];
};

/** --quick: the two worst spots of each group: the heaviest view, then the runners close, the crowd or the high view. */
const WORST = ['heavy', 'close', 'crowd', 'over'];
export const quick = groups =>
  groups.map(g => ({
    ...g,
    spots: WORST.map(n => g.spots.find(s => s.name === n))
      .filter(Boolean)
      .slice(0, 2),
  }));
