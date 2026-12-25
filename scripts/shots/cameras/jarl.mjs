// The Jarl, boss of the Krigare capital (src/client/jarl/, docs/JARL.md), 2.6 m tall, in his three looks:
// `axe*` the hunt, the mask on and the great axe in hand; `bare*` the same, the axe thrown; `rage*`
// no mask, the two claws. Standing (jarl/stand.ts), the sky behind him. Fixed cameras: never move
// one, add one.
const BODY = { away: 9, eye: 1.5, at: 1.38 };
/** The same views of each look. */
const views = (name, jarl) => ({
  [name]: { orbit: { ...BODY, fov: 21, deg: 0 }, jarl },
  [`${name}q`]: { orbit: { ...BODY, fov: 21, deg: 38 }, jarl },
  [`${name}side`]: { orbit: { ...BODY, fov: 21, deg: 90 }, jarl },
  [`${name}back`]: { orbit: { ...BODY, fov: 21, deg: 180 }, jarl },
  [`${name}face`]: { orbit: { away: 2.4, fov: 24, deg: 24, eye: 2.3, at: 2.33 }, jarl },
  // A player on the floor 6 m off, his eyes at 1.6 m, his own field of view.
  [`${name}player`]: { orbit: { away: 6, fov: 70, deg: 16, eye: 1.6, at: 1.6 }, jarl },
});

export default {
  kind: 'scene',
  page: { role: 'marine', body: 0, jarl: true },
  cams: {
    ...views('axe', 0),
    ...views('bare', 1),
    ...views('rage', 2),
    // His hands on the haft, from ahead on his left and on his right.
    axehands: { orbit: { away: 2.6, fov: 30, deg: 30, eye: 1.6, at: 1.45 }, jarl: 0 },
    axehandr: { orbit: { away: 2.6, fov: 30, deg: -40, eye: 1.6, at: 1.4 }, jarl: 0 },
    // A claw gauntlet close.
    rageclaw: { orbit: { away: 2.2, fov: 34, deg: -35, eye: 1.6, at: 1.45 }, jarl: 2 },
    // The near level (4 to 10 m) and the far one, at their own distances.
    axefar: { orbit: { away: 14, fov: 13.5, deg: 25, eye: 1.5, at: 1.38 }, jarl: 0 },
    ragefar: { orbit: { away: 14, fov: 13.5, deg: 25, eye: 1.5, at: 1.38 }, jarl: 2 },
    // The whole of him at the close level: from 3.8 m, ahead on his left.
    axeclose: { orbit: { away: 3.8, fov: 50, deg: 30, eye: 1.6, at: 1.4 }, jarl: 0 },
    rageclose: { orbit: { away: 3.8, fov: 50, deg: 30, eye: 1.6, at: 1.4 }, jarl: 2 },
  },
  scenes: {
    looks: { cams: 'axe,bare,rage' },
  },
  defaults: [
    'axe',
    'axeq',
    'axeback',
    'axeface',
    'axehands',
    'axeplayer',
    'bare',
    'rage',
    'rageface',
  ],
};
