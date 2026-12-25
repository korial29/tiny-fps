// The Dreadnought, boss of the Terran capital (src/client/dread/, docs/DREADNOUGHT.md), 4 m tall, as it
// stands, in its looks: `whole*` FORTRESS, `open*` its vents up, `core*` its front plates torn off,
// `coreopen*` both, `dead*` dark. The sky behind it. Fixed cameras: never move one, add one.
const BODY = { away: 14, eye: 2.4, at: 2.02 };
const views = (name, dread) => ({
  [name]: { orbit: { ...BODY, fov: 21, deg: 0 }, dread },
  [`${name}q`]: { orbit: { ...BODY, fov: 21, deg: 38 }, dread },
  [`${name}side`]: { orbit: { ...BODY, fov: 21, deg: 90 }, dread },
  [`${name}back`]: { orbit: { ...BODY, fov: 21, deg: 180 }, dread },
  [`${name}backq`]: { orbit: { ...BODY, fov: 21, deg: 215 }, dread },
  // From a player's eyes, his own field of view, 8 m off and 20 m off, ahead and behind.
  [`${name}player`]: { orbit: { away: 8, fov: 70, deg: 20, eye: 1.6, at: 2 }, dread },
  [`${name}player20`]: { orbit: { away: 20, fov: 70, deg: 20, eye: 1.6, at: 2 }, dread },
  [`${name}player20back`]: { orbit: { away: 20, fov: 70, deg: 200, eye: 1.6, at: 2 }, dread },
  // The close level (under 4 m): the hull, the gun, the fist, the reactor, a foot.
  [`${name}hull`]: { orbit: { away: 3.6, fov: 40, deg: 24, eye: 2.9, at: 2.75 }, dread },
  [`${name}gun`]: {
    orbit: { away: 3.7, fov: 34, deg: -52, eye: 2.1, at: 1.95, aside: 0.9 },
    dread,
  },
  [`${name}fist`]: {
    orbit: { away: 3.7, fov: 34, deg: 30, eye: 1.7, at: 1.35, aside: -1.15 },
    dread,
  },
  [`${name}reactor`]: { orbit: { away: 3.6, fov: 40, deg: 196, eye: 2.9, at: 2.7 }, dread },
  [`${name}foot`]: { orbit: { away: 3.6, fov: 36, deg: 34, eye: 1.6, at: 0.75 }, dread },
  // The levels as they are met, seen as large as the close one: near at 8 m, far at 14 m.
  [`${name}near`]: { orbit: { away: 8, fov: 36, deg: 38, eye: 2.4, at: 2.02 }, dread },
});

export default {
  kind: 'scene',
  page: { role: 'marine', body: 0, dread: true },
  cams: {
    ...views('whole', 0),
    ...views('open', 1),
    ...views('core', 2),
    ...views('coreopen', 3),
    ...views('dead', 4),
    // Its joints tried far from its stand (demo/shots-dread.ts tried()): squat, racks open, fist shut.
    ...views('tried', 5),
    // The three front plates loose before it.
    ...views('torn', 6),
  },
  defaults: ['whole', 'wholeq', 'wholeside', 'wholeback'],
};

/** Beside a marine of 1.8 m, 3 m ahead of it: its size. From its side, and from a man's eyes 9 m off. */
export const dreadScale = {
  kind: 'scene',
  page: { role: 'marine', body: 0, dread: true, zap: { foe: 3 } },
  cams: {
    scale: { orbit: { away: 14, fov: 24, deg: 90, eye: 2.2, at: 2.05 }, dread: 0 },
    scalecore: { orbit: { away: 9, fov: 60, deg: 62, eye: 1.6, at: 1.9 }, dread: 2 },
    // Each state beside him, from ahead and from behind.
    ...Object.fromEntries(
      ['whole', 'open', 'core', 'dead'].flatMap((name, i) => {
        const dread = i === 3 ? 4 : i;
        return [
          [`scale${name}q`, { orbit: { away: 12, fov: 28, deg: 48, eye: 2.2, at: 2.05 }, dread }],
          [`scale${name}b`, { orbit: { away: 12, fov: 28, deg: 142, eye: 2.2, at: 2.05 }, dread }],
        ];
      }),
    ),
  },
  defaults: ['scale', 'scalecore'],
};
