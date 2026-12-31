// The marine's gladius of light in his right hand and the shield his left bracelet throws (src/client/gladius/,
// demo/shots-gladius.ts), in a still display pose: `gladius` over the sky, `gladius-cave` in the dark of the caves, where it will
// be found. `gladius: [blade, shield]` is how far each is deployed. Fixed cameras: never move one, add one.
const orbit = (away, fov, deg, eye, at, aside = 0) => ({
  orbit: { away, fov, deg, eye, at, aside },
});
const cams = {
  // The whole marine: from ahead, in three quarters on his left and on his right, from each side and behind.
  gladfront: orbit(6, 21, 0, 1.2, 0.98),
  gladthreeq: orbit(6, 21, 40, 1.2, 0.98),
  gladright: orbit(6, 21, -40, 1.2, 0.98),
  gladside: orbit(6, 21, 90, 1.2, 0.98),
  gladback: orbit(6, 21, 160, 1.4, 0.98),
  // As a foe has him before him in a fight, and across a cave.
  gladfoe: orbit(3, 60, 12, 1.6, 1.1),
  gladfar: orbit(14, 12, 20, 1.6, 1),
  // His own eyes: level, looking down, and the shield alone put away.
  gladfp: { fp: { pitch: 0, fov: 70 } },
  gladfpdown: { fp: { pitch: -0.5, fov: 70 } },
  gladfpsword: { fp: { pitch: 0, fov: 70 }, gladius: [1, 0] },
  // Close: the hilt in the hand, from ahead on his right and from outside; the bracelet, the shield put away, over the plate and,
  // at the first rank, over the sleeve.
  gladhilt: orbit(1.3, 32, -25, 1.3, 1.12, 0.2),
  gladhiltside: orbit(1.5, 42, -65, 1.3, 1.1, 0.2),
  gladhiltnear: orbit(0.75, 26, -20, 1.2, 1.06, 0.27),
  gladhiltunder: orbit(0.75, 26, -15, 0.75, 1.0, 0.3),
  // The same in his own eyes, the eye turned onto each wrist.
  gladfphilt: { fp: { pitch: 0, fov: 26, aim: [-28, -24] } },
  gladfpbrace: { fp: { pitch: 0, fov: 26, aim: [20, -28] }, gladius: [1, 0] },
  gladbrace: { ...orbit(1.2, 26, 15, 1.4, 1.2, -0.12), gladius: [1, 0] },
  gladbracetop: { ...orbit(1.2, 26, 55, 1.75, 1.2, -0.05), gladius: [1, 0] },
  gladbracesleeve: { ...orbit(1.2, 26, 15, 1.4, 1.2, -0.12), gladius: [1, 0], rank: 1 },
  gladbracelit: orbit(1.2, 40, 15, 1.4, 1.2, -0.12),
  // The two deploying.
  ...Object.fromEntries(
    [0, 25, 50, 75, 100].map(k => [
      `gladopen${k}`,
      { ...orbit(4, 28, 14, 1.35, 1.12), gladius: [k / 100, k / 100] },
    ]),
  ),
  ...Object.fromEntries(
    [0, 25, 50, 75, 100].map(k => [
      `gladfpopen${k}`,
      { fp: { pitch: 0, fov: 70 }, gladius: [k / 100, k / 100] },
    ]),
  ),
};
const defaults = ['gladfront', 'gladthreeq', 'gladside', 'gladfp', 'gladhilt', 'gladbrace'];
export const gladius = {
  kind: 'scene',
  page: { role: 'marine', body: 0, gladius: true, set: { ammo: -1 } },
  cams,
  scenes: {
    look: { cams: 'gladfront,gladthreeq,gladside,gladfp,gladhilt,gladbrace' },
    deploy: { cams: 'gladopen0,gladopen25,gladopen50,gladopen75,gladopen100' },
    deployfp: { cams: 'gladfpopen0,gladfpopen25,gladfpopen50,gladfpopen75,gladfpopen100' },
  },
  defaults,
};
/** In the caves, on the floor where he wakes: the rock leaves room for the near cameras alone. */
export const gladiusCave = {
  ...gladius,
  page: { ...gladius.page, map: 'caves', mode: 'survival', floor: true },
  defaults: ['gladopen100', 'gladfp', 'gladfoe', 'gladbracelit'],
};
