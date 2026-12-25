// What flies and what marks the floor in the Jarl's fight (src/client/boss/jarl/, docs/JARL.md), in his
// den, from a player's eye (1.7 m over the sand, at 1.25): 10 m before him, from the side, on the mark, from above.
// The page's first fighter is he, the second the red he cuts. A still is `settle` sixtieths after the
// reset, where the acts of `raid` start (demo/shots-raid.ts). Never move a camera: add one.
const [RISE, REST, THROW_WIND, BARE, LEAP_WIND, LEAP, FLURRY, HOWL_WIND, HOWL] = [
  7, 1, 17, 18, 19, 20, 23, 24, 25,
];
const HIM = [61, 1.25, 28];
const front = { eye: [61.7, 2.95, 38], at: [61, 2.6, 28], fov: 75 };
const side = { eye: [54, 2.95, 37], at: [61, 2.4, 34.5], fov: 75 };
const above = { eye: [70, 15, 47], at: [61, 1, 36], fov: 60 };
const close = { eye: [57.6, 2.6, 31.4], at: [60.6, 2.9, 28.4], fov: 60 };

const still = (cam, t, raid) => ({ ...cam, settle: Math.round(t * 60), raid });

/** Told at 0.2 s, off his hand at 1, turned `out` metres off, back in his hand. */
const throws = (out = 22) => ({
  ...{ him: HIM, yaw: 180, out },
  acts: [
    [0, 0, 0.2],
    [0.2, THROW_WIND, 0.8],
    [1, BARE, (2 * out) / 16],
    [1 + (2 * out) / 16, REST, 2],
  ],
});
const T = throws();
const HOME = 1 + 44 / 16;
/** Told at 0.2 s, off the floor at 1, down at 1.65 on the spot 8 m before him. */
const L = {
  ...{ him: HIM, yaw: 180, marks: [[61, 37]] },
  acts: [
    [0, 0, 0.2],
    [0.2, LEAP_WIND, 0.8],
    [1, LEAP, 0.65],
    [1.65, REST, 3],
  ],
};
const DOWN = 1.65;
const one = (act, wind, ticks, more = {}) => ({
  ...{ him: HIM, yaw: 180, rage: true, ...more },
  acts: [[0, 0, 0.2], ...(wind ? [[0.2, wind, 0.8]] : []), [1, act, ticks], [1 + ticks, REST, 3]],
});
const leapfront = { eye: [61.6, 2.95, 46], at: [61, 2.4, 36], fov: 75 };
const leapon = { eye: [61, 2.95, 37.6], at: [61, 2.2, 31], fov: 75 };
const leapside = { eye: [51, 2.95, 40], at: [60, 1.9, 35.5], fov: 75 };
const cutside = { eye: [57, 2.95, 33], at: [61, 2.4, 29.4], fov: 70 };

export default {
  kind: 'map',
  page: {
    ...{ map: 'landfall', mode: 'boss', den: 'jarl', jarl: true },
    squad: [
      [61, 6, 28, 1, 180, 4],
      [63, 6, 30, 0, 40],
      [55, 6, 45, 0, -30],
    ],
  },
  defaults: ['tell10', 'out10', 'near10', 'back10', 'outside', 'outabove', 'markon', 'dust'],
  cams: {
    // The throw: told, just off his hand, half way, about to pass, coming back, one frame before his hand and after.
    tell10: still(front, 0.8, T),
    off10: still(front, 1.08, T),
    out10: still(front, 1.25, T),
    near10: still(front, 1.5, T),
    back10: still(front, HOME - 0.35, T),
    tellside: still(side, 0.8, T),
    outside: still(side, 1.4, T),
    backside: still(side, HOME - 0.5, T),
    tellabove: still(above, 0.8, T),
    outabove: still(above, 1.5, T),
    backabove: still(above, HOME - 0.5, T),
    // The hand and the axe: the release and the catch, close.
    off1: still(close, 1.02, T),
    off2: still(close, 1.07, T),
    off3: still(close, 1.13, T),
    home1: still(close, HOME - 0.1, T),
    home2: still(close, HOME - 0.02, T),
    home3: still(close, HOME + 0.05, T),
    // The leap: told, in the air, about to land, landed; from before the mark, on it, from the side, from above.
    mark10: still(leapfront, 0.7, L),
    mark10b: still(leapfront, 1.45, L),
    land10: still(leapfront, DOWN + 0.2, L),
    dust: still(leapfront, DOWN + 0.45, L),
    markon: still(leapon, 1.1, L),
    markside: still(leapside, 1.3, L),
    dustside: still(leapside, DOWN + 0.3, L),
    markabove: still(above, 1.2, L),
    landabove: still(above, DOWN + 0.25, L),
    // The howl's rings, the red his claws drink, the shock of his rise.
    howl10: still(front, 1.22, one(HOWL, HOWL_WIND, 0.8)),
    howlabove: still(above, 1.3, one(HOWL, HOWL_WIND, 0.8)),
    feed1: still(cutside, 1.78, one(FLURRY, 0, 2.4, { cuts: [1.6] })),
    feed2: still(cutside, 1.92, one(FLURRY, 0, 2.4, { cuts: [1.6] })),
    rise10: still(front, 2.7, one(RISE, 0, 2)),
    riseabove: still(above, 2.75, one(RISE, 0, 2)),
    // For GIFs (--frames, --warmup 1): the throw and the leap whole.
    throwfilm: { ...front, raid: T },
    throwfilmside: { ...side, raid: T },
    throwclose: { ...close, raid: throws(5) },
    leapfilm: { ...leapfront, raid: L },
  },
};
