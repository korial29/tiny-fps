// Where the game switches a level of detail, as the harness stands things at them. Each number is
// the game's own, read by perf.test.mjs from its source so that a change there fails the test:
//   runners: src/client/render/constants.ts [NEAR, CLOSE] (render/fill.ts: d < CLOSE is level 3,
//            d < NEAR level 1, else level 0; d is the horizontal distance to the eye);
//   scenery: src/client/highline/lod.ts DETAIL_NEAR (render/detail/: fine pieces within it of the
//            eye, their stand-ins past it). Only Highline's level hands its detail to layDetail().
export const RUNNER_CLOSE = 4;
export const RUNNER_NEAR = 10;
export const DETAIL_REACH = { highline: 50 };

/** The runner's level of detail at horizontal distance `d`, and its name for the report. */
export const runnerLod = d =>
  d < RUNNER_CLOSE
    ? { lod: 3, name: 'lod 3 (d<4)' }
    : d < RUNNER_NEAR
      ? { lod: 1, name: 'lod 1 (4<=d<10)' }
      : { lod: 0, name: 'lod 0 (d>=10)' };

/** A crawler's level at horizontal distance `d` (src/client/survival/horde.ts lodOf()): its own finest is 2. */
export const crawlerLod = d => (d < RUNNER_CLOSE ? { lod: 2, name: 'lod 2 (d<4)' } : runnerLod(d));

/** The scenery's level at 3D distance `d` from the eye on `map`. */
export const sceneryLod = (map, d) => {
  const reach = DETAIL_REACH[map];
  return reach === undefined
    ? { lod: 0, name: 'single level' }
    : d < reach
      ? { lod: 1, name: `fine (d<${reach})` }
      : { lod: 0, name: `stand-in (d>=${reach})` };
};

const EYE = 1.7;
const sub = (a, b) => a.map((v, i) => v - b[i]);
const hypot = a => Math.hypot(...a);
const unitH = ([x, , z]) => {
  const l = Math.hypot(x, z) || 1;
  return [x / l, z / l];
};

/**
 * A character's spots on a map from its `close` camera `cam` ({ eye, at }): the runner `role` (a
 * ROLE name, or undefined for every class of the map) held `d` metres ahead along the camera's level
 * look. close 3 m (level 3), near 9 m (level 1: NEAR is 10 and the test is d < 10), far 40 m
 * (level 0), crowd: eight of the role 6 to 9.5 m ahead, fanned across the view (level 1). `kind` is a
 * survival creature's, if it is one (CRAWLER or ZOMBIE).
 */
export const characterSpots = (cam, role, kind) => {
  const lodOf = kind === 'CRAWLER' ? crawlerLod : runnerLod;
  const as = kind ? { role, kind } : { role };
  const one = (name, d) => ({
    name,
    dist: d,
    lod: lodOf(d).name,
    eye: cam.eye,
    at: cam.at,
    runners: [{ ...as, d, side: 0, swing: Math.min(1, d / 4) }],
  });
  const crowd = Array.from({ length: 8 }, (_, i) => ({
    ...as,
    d: 6 + (i * 3.5) / 7,
    side: (i - 3.5) * 0.9,
    swing: 0.6,
  }));
  return [
    one('close', 3),
    one('near', 9),
    one('far', 40),
    {
      name: 'crowd',
      dist: 6,
      lod: lodOf(9.5).name,
      eye: cam.eye,
      at: cam.at,
      runners: crowd,
    },
  ];
};

/** Metres to the left of the view the creatures stand at each spot. */
const ASIDE = { close: 0, near: 1.8, far: 17, crowd: 3 };

/**
 * A character's spots with its runners moved left, at the same levels: Highline's crate, right of the
 * `close` camera's middle, hides a crawler (0.45 m tall) whole from 9 m on.
 */
export const aside = spots =>
  spots.map(s => ({
    ...s,
    runners: s.runners.map(r => ({ ...r, side: r.side - ASIDE[s.name] })),
  }));

/**
 * A map detail's spots from its point `at` ([x, y, z], on the floor): the eye 1.7 m over it, `dist` away
 * in 3D, looking at it along the heading `dir` (a horizontal unit vector: the eye stands behind the
 * point, on the side `dir` points away from). close 3 m, near 15 m, far 60 m or 10 m past the
 * scenery's switch distance, over: 45 m up and 35 m back (about 57 m).
 */
export const pointSpots = (map, at, dir) => {
  const [fx, fz] = dir;
  const eyeAt = d => {
    const h = Math.sqrt(Math.max(d * d - EYE * EYE, 0));
    return [at[0] - fx * h, at[1] + EYE, at[2] - fz * h];
  };
  const reach = DETAIL_REACH[map] ?? 0;
  const far = Math.max(60, reach + 10);
  const spot = (name, eye) => {
    const dist = hypot(sub(eye, at));
    return { name, dist, lod: sceneryLod(map, dist).name, eye, at };
  };
  return [
    spot('close', eyeAt(3)),
    spot('near', eyeAt(15)),
    spot('far', eyeAt(far)),
    spot('over', [at[0] - fx * 35, at[1] + 45, at[2] - fz * 35]),
  ];
};

/** The view direction of `--yaw` (radians, 0 looks toward -z) or of `--look` from `at`, as a horizontal unit vector. */
export const heading = ({ at, look, yaw }) =>
  look ? unitH(sub(look, at)) : [-Math.sin(yaw ?? 0), -Math.cos(yaw ?? 0)];
