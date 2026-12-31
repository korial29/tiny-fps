// The marine fighting with his sabre and his shield of light (src/client/gladius/motion/), first and third person: pose-report's
// moves (gladius.ts there), all of them in one by default (gladall: draw, guard, a block, a parry, slash, return cut, slash, thrust,
// put away). Motion: --frames 560 --warmup 0 --fps 60; one move with --move gladslash. Never move a camera: add one.
const orbit = (deg, away = 3.6, more = {}) => ({
  orbit: { away, fov: 40, deg, eye: 1.5, at: 1, ...more },
});
export const gladiusFight = {
  kind: 'scene',
  page: { role: 'marine', body: 0, gladius: true, set: { ammo: -1 }, move: 'gladall' },
  cams: {
    // His own eyes, with the feel of a match; as his foe has him, from each side, from behind.
    fightfp: { fp: { pitch: 0, fov: 70, feel: true } },
    fightfpdown: { fp: { pitch: -0.5, fov: 70 } },
    fightfoe: orbit(18),
    fightright: orbit(-60),
    fightleft: orbit(75),
    fightback: orbit(155),
    // The right hand and the left forearm, near.
    fighthilt: { orbit: { away: 1.5, fov: 34, deg: -25, eye: 1.3, at: 1.12, aside: 0.15 } },
    fightshield: { orbit: { away: 1.6, fov: 36, deg: 25, eye: 1.4, at: 1.2, aside: -0.05 } },
    // The woman: her thinner forearm in the bracelet, her own eyes.
    fightshe: { ...orbit(18), as: { role: 'marine', body: 1 } },
    fightshearm: {
      orbit: { away: 1.6, fov: 36, deg: 25, eye: 1.4, at: 1.2, aside: -0.05 },
      as: { role: 'marine', body: 1 },
    },
  },
  defaults: ['fightfp', 'fightfoe'],
};
/** The astronaut with them, on Tranquility, which alone has his suit: a man, and a woman. */
export const gladiusAstro = {
  ...gladiusFight,
  page: { ...gladiusFight.page, map: 'tranquility', floor: true },
  cams: {
    astrofp: gladiusFight.cams.fightfp,
    astrofoe: orbit(18),
    astroright: orbit(-60),
    astroleft: orbit(75),
    astroshe: gladiusFight.cams.fightshe,
  },
  defaults: ['astrofoe'],
};
