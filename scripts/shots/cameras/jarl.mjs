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
/** His head close, in a look. */
const portraits = (name, jarl) => ({
  [`${name}front`]: { orbit: { away: 1.9, fov: 17, deg: 0, eye: 2.25, at: 2.33 }, jarl },
  [`${name}q`]: { orbit: { away: 1.9, fov: 17, deg: 40, eye: 2.28, at: 2.33, aside: 0.28 }, jarl },
  [`${name}side`]: { orbit: { away: 1.9, fov: 28, deg: 90, eye: 2.3, at: 2.33 }, jarl },
  [`${name}top`]: { orbit: { away: 2.2, fov: 17, deg: 30, eye: 3.1, at: 2.38 }, jarl },
  [`${name}bust`]: { orbit: { away: 3.2, fov: 25, deg: 14, eye: 2, at: 2.03 }, jarl },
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
    // His helmet and his bare face at the close level: square, three-quarters, side, behind; the bust.
    ...portraits('helm', 0),
    ...portraits('bald', 2),
    // His head alone at the near level, from a player's 6 m, and at the far one, from 14 m.
    helm6: { orbit: { away: 6, fov: 6, deg: 20, eye: 1.7, at: 2.33 }, jarl: 0 },
    bald6: { orbit: { away: 6, fov: 6, deg: 20, eye: 1.7, at: 2.33 }, jarl: 2 },
    helm14: { orbit: { away: 14, fov: 4, deg: 20, eye: 1.6, at: 2.3 }, jarl: 0 },
    // The whole of him from 6 m, framed.
    whole6: { orbit: { away: 6, fov: 29, deg: 24, eye: 1.6, at: 1.3 }, jarl: 0 },
    // In his fight (--move jarl*, src/client/pose/report/jarl.ts), on the floor's level as he leaps: from
    // his left ahead, from his right, square on his side, and as a player sees him 10 m off.
    fight: { orbit: { away: 6, fov: 45, deg: 32, eye: 1.5, at: 1.4, level: true } },
    fightright: { orbit: { away: 6, fov: 45, deg: -48, eye: 1.5, at: 1.4, level: true } },
    fightside: { orbit: { away: 6, fov: 45, deg: 90, eye: 1.5, at: 1.4, level: true } },
    fight10: { orbit: { away: 10, fov: 60, deg: 14, eye: 1.6, at: 1.7, level: true } },
    // On his knees: a player 4.5 m off; and the red in his fist, close.
    fightdown: { orbit: { away: 4.8, fov: 42, deg: 38, eye: 1.6, at: 1.0, level: true } },
    fightheld: { orbit: { away: 3.6, fov: 44, deg: 74, eye: 1.8, at: 1.75, level: true } },
    // From the eyes of the red in his fist.
    heldeyes: { held: { fov: 70 } },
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
