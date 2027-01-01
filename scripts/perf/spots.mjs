// The spots a run visits, from the command line: the maps' fixed perf cameras, or a targeted set.
import { TARGETS } from '../shots/cameras/index.mjs';
import { ARENA_MODES } from './args.mjs';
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

/** What staged runners do, for the LOD column. */
const staged = runners => {
  const a = runners.filter(r => r.attack);
  const what = a.length ? `, ${a.length} ${a[0].attack === 'saber' ? 'cutting' : 'attacking'}` : '';
  return `${runnerLod(Math.min(...runners.map(r => Math.hypot(r.d, r.side)))).name}${what}`;
};

/**
 * One spot `name` of `map` at the camera `camName`. A camera may stage its spot: `runners` before it
 * (an `attack` among them attacks on and on), `ship` the own player at a ship's stick at the eye,
 * `move` the path the eye and the look go along and back (demo/perf-tour.ts).
 */
const spotOf = (map, name, camName) => {
  const { eye, at, runners, ship, move } = cam(map, camName);
  const lod = [ship && 'in a ship', runners && staged(runners), move && 'moving']
    .filter(Boolean)
    .join(', ');
  return {
    name,
    cam: camName,
    eye,
    at,
    fov: FOV,
    ...(name === 'close' && !runners
      ? { runners: closeRunners(), lod: 'lod 3 (d<4), five runners' }
      : {}),
    ...(runners ? { runners } : {}),
    ...(ship ? { ship: true } : {}),
    ...(move ? { move } : {}),
    ...(lod ? { lod } : {}),
  };
};

/**
 * The normal sweep's spots of `map`: base, busy and heavy at the map's perf cameras, close with its
 * runners, and hot (the user's own lag spot, 2026-12-18) where the map has one.
 */
export const mapSpots = map =>
  Object.entries(TARGETS[map].perf).map(([name, camName]) => spotOf(map, name, camName));

/**
 * The --hot tour of `map` (the user, 2026-12-18: change scene often, keep something moving, never a
 * still wall): its `tour` cameras in turn, each scene moving or fighting, the hot spot among them;
 * the hot spot alone on a map without a tour, none on a map without either.
 */
export const tourSpots = map => {
  const { tour, perf } = TARGETS[map];
  if (tour) {
    return Object.entries(tour).map(([name, camName]) => spotOf(map, name, camName));
  }
  return perf.hot ? [spotOf(map, 'hot', perf.hot)] : [];
};

/**
 * What a run visits: `[{ map, spots: [{ name, eye, at, runners?, dist?, lod? }] }]`. Modes, in order:
 * a character target (on `opts.map`), a map target with `--at` or `--cams`, else the sweep of
 * `opts.maps` and `opts.spots`. A creature's group also has its room's `mode`, the runner it is
 * measured `versus` and that runner's spots (`twin`).
 */
const planOf = opts => {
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
  if (opts.generated !== undefined) {
    // No hand-made camera fits a drawn layout: the page derives each spot's eye from the world (run.mjs).
    return opts.maps.map(map => ({
      map,
      spots: opts.spots.map(name => ({
        name,
        fov: FOV,
        lod: `generated, seed ${opts.generated}, moving`,
      })),
    }));
  }
  if (opts.hot && !opts.spotsGiven && !t) {
    return opts.maps.map(map => ({ map, spots: tourSpots(map) })).filter(g => g.spots.length);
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

/**
 * The groups to play; --game sets the mode of each that does not force its own (a creature's
 * survival room, an arena's mode: the palace is the boss mode's alone).
 */
export const plan = opts => {
  const groups = planOf(opts).map(g =>
    ARENA_MODES[g.map] && !g.mode ? { ...g, mode: ARENA_MODES[g.map] } : g,
  );
  return opts.game ? groups.map(g => ({ mode: opts.game, ...g })) : groups;
};

/** Path fragments that say a map is the one a change touches (for --quick). */
const MAP_PATHS = {
  highline: ['highline', 'shared/map', 'maps/highline'],
  tranquility: ['moon', 'station'],
  landfall: ['beach', 'landfall', 'seabed', 'palms', 'jungle', 'foliage'],
  seraphfall: ['seraph'],
  palace: ['palace', 'boss'],
  fort: ['fort', 'infiltration'],
  revolt: ['revolt', 'uprising'],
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
  events === 'attack' ? g.spots.some(s => s.runners?.some(r => r.attack === 'saber')) : !!events;
