// The spots a run visits, from the command line: the maps' fixed perf cameras, or a targeted set.
import { TARGETS } from '../shots/cameras/index.mjs';
import { aside, characterSpots, heading, pointSpots, runnerLod } from './lod.mjs';

export const CHARACTERS = ['ninja', 'marine', 'hunter', 'xeno', 'astronaut'];
export const ROLES = { marine: 0, ninja: 1, astronaut: 2, xeno: 3, hunter: 4 };
/**
 * Survival's creatures, measured in a survival room on the branch alone, `versus` a runner held at the
 * same spots of the same build: a base from before them has none to measure.
 */
export const CREATURES = {
  crawler: { role: ROLES.xeno, kind: 'CRAWLER', versus: 'xeno' },
  zombie: { role: ROLES.marine, kind: 'ZOMBIE', versus: 'marine' },
};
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

/**
 * The normal sweep's spots of `map`: base, busy and heavy at the map's perf cameras, close with its
 * runners, and hot (the user's own lag spot, 2026-12-18) where the map has one. A camera may stage its
 * spot: `runners` before it (an `attack` among them swings on and on), `ship` the own player at a
 * ship's stick, hovering at the eye.
 */
export const mapSpots = map => {
  const { perf } = TARGETS[map];
  return Object.entries(perf).map(([name, camName]) => {
    const { eye, at, runners, ship } = cam(map, camName);
    return {
      name,
      cam: camName,
      eye,
      at,
      fov: FOV,
      ...(name === 'close' ? { runners: closeRunners(), lod: 'lod 3 (d<4), five runners' } : {}),
      ...(runners
        ? {
            runners,
            lod: `${runnerLod(runners[0].d).name}${runners[0].attack ? `, a ${runners[0].attack} cut` : ''}`,
          }
        : {}),
      ...(ship ? { ship: true, lod: 'in a ship' } : {}),
    };
  });
};

/**
 * What a run visits: `[{ map, spots: [{ name, eye, at, runners?, dist?, lod? }] }]`. Modes, in order:
 * a character target (on `opts.map`), a map target with `--at` or `--cams`, else the sweep of
 * `opts.maps` and `opts.spots`. A creature's group also has its room's `mode`, the runner it is
 * measured `versus` and that runner's spots (`twin`).
 */
export const plan = opts => {
  const t = opts.target;
  const creature = CREATURES[t];
  if (t && (creature || CHARACTERS.includes(t) || TARGETS[t]?.kind === 'model')) {
    const map = opts.map;
    if (!TARGETS[map]?.perf) {
      throw new Error(`unknown map ${map}`);
    }
    const before = cam(map, TARGETS[map].perf.close);
    if (creature) {
      const { role, kind, versus } = creature;
      const spots = aside(characterSpots(before, role, kind));
      const twin = aside(characterSpots(before, ROLES[versus]));
      return [{ map, mode: 'survival', spots, versus, twin }];
    }
    return [{ map, spots: characterSpots(before, ROLES[t]) }];
  }
  if (t && !TARGETS[t]) {
    throw new Error(
      `unknown target ${t}: ${[...CHARACTERS, ...Object.keys(CREATURES), ...Object.keys(TARGETS)].join(', ')}`,
    );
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
  // A map without the spots asked (Highline has no `hot`) is left out of the run.
  return maps
    .map(map => ({
      map,
      spots: mapSpots(map).filter(s => opts.spots.includes(s.name)),
    }))
    .filter(g => g.spots.length);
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

/** Whether a visit of `g` times the one-off events: `events` true, or 'attack' (--hot) where a spot stages one. */
export const eventsIn = (events, g) =>
  events === 'attack' ? g.spots.some(s => s.runners?.some(r => r.attack)) : !!events;
