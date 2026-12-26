// Kazehime, boss of the Hyoko capital (src/client/kaze/, docs/KAZEHIME.md), 3 m tall, as she hangs at rest, in
// her looks: `spirit*` half transparent, `whole*`, `eye*` torn and lit, `dead*`, `fallen*` on the floor; and her
// shrines, `shrine`, `shrinestruck`, `shrinebroken`. Fixed cameras: never move one, add one.
const BODY = { away: 11, eye: 1.9, at: 1.75 };
const views = (name, kaze) => ({
  [name]: { orbit: { ...BODY, fov: 21, deg: 0 }, kaze },
  [`${name}q`]: { orbit: { ...BODY, fov: 21, deg: 38 }, kaze },
  [`${name}side`]: { orbit: { ...BODY, fov: 21, deg: 90 }, kaze },
  [`${name}back`]: { orbit: { ...BODY, fov: 21, deg: 180 }, kaze },
  [`${name}backq`]: { orbit: { ...BODY, fov: 21, deg: 215 }, kaze },
  // From a player's eyes, his own field of view, 8 m off, and 20 m off from ahead, from her side, from behind.
  [`${name}player`]: { orbit: { away: 8, fov: 70, deg: 20, eye: 1.6, at: 1.7 }, kaze },
  [`${name}player20`]: { orbit: { away: 20, fov: 70, deg: 15, eye: 1.6, at: 1.7 }, kaze },
  [`${name}player20side`]: { orbit: { away: 20, fov: 70, deg: 90, eye: 1.6, at: 1.7 }, kaze },
  [`${name}player20back`]: { orbit: { away: 20, fov: 70, deg: 190, eye: 1.6, at: 1.7 }, kaze },
  // The close level (under 4 m): her face, each hand on its fan, the circle, the hem.
  [`${name}face`]: { orbit: { away: 2.6, fov: 14, deg: 14, eye: 2.62, at: 2.6 }, kaze },
  [`${name}bust`]: { orbit: { away: 3.4, fov: 30, deg: 24, eye: 2.4, at: 2.3 }, kaze },
  [`${name}hand`]: { orbit: { away: 2.6, fov: 18, deg: 40, eye: 1.8, at: 1.66, aside: 0.7 }, kaze },
  [`${name}handin`]: {
    orbit: { away: 2.6, fov: 18, deg: -40, eye: 1.8, at: 1.66, aside: 0.25 },
    kaze,
  },
  [`${name}circle`]: { orbit: { away: 3.6, fov: 52, deg: 200, eye: 2.4, at: 2.2 }, kaze },
  [`${name}hem`]: { orbit: { away: 3.4, fov: 30, deg: 30, eye: 1.3, at: 0.6 }, kaze },
  // The near level seen as large as the close one, at 8 m.
  [`${name}near`]: { orbit: { away: 8, fov: 29, deg: 38, eye: 1.9, at: 1.75 }, kaze },
});
const shrines = Object.fromEntries(
  ['shrine', 'shrinestruck', 'shrinebroken'].flatMap((name, shrine) => [
    [name, { orbit: { away: 3.8, fov: 40, deg: 28, eye: 1.6, at: 1.1 }, shrine }],
    [`${name}back`, { orbit: { away: 3.8, fov: 40, deg: 205, eye: 1.6, at: 1.1 }, shrine }],
    [`${name}far`, { orbit: { away: 14, fov: 40, deg: 28, eye: 1.6, at: 1.1 }, shrine }],
  ]),
);

export default {
  kind: 'scene',
  page: { role: 'marine', body: 0, kaze: true },
  cams: {
    ...views('spirit', 0),
    ...views('whole', 1),
    ...views('eye', 2),
    ...views('dead', 3),
    ...views('fallen', 4),
    // Her joints tried far from her rest (demo/shots-kaze.ts tried()): arms, a hand open, the cloth blown.
    ...views('tried', 5),
    ...shrines,
  },
  defaults: ['whole', 'wholeq', 'wholeside', 'wholeback'],
};

/** Beside a marine of 1.8 m, 3 m ahead of her: her size, and a shrine's. */
export const kazeScale = {
  kind: 'scene',
  page: { role: 'marine', body: 0, kaze: true, zap: { foe: 3 } },
  cams: {
    scale: { orbit: { away: 11, fov: 24, deg: 90, eye: 1.8, at: 1.75 }, kaze: 1 },
    scaleq: { orbit: { away: 10, fov: 28, deg: 48, eye: 1.8, at: 1.75 }, kaze: 1 },
    scaleeye: { orbit: { away: 10, fov: 28, deg: 48, eye: 1.8, at: 1.75 }, kaze: 2 },
    scaleshrine: { orbit: { away: 8, fov: 28, deg: 60, eye: 1.6, at: 1.2 }, shrine: 0 },
  },
  defaults: ['scale', 'scaleq'],
};
