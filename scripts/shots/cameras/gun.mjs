// The landing's bunker laser gun (src/client/assault/gun/, issue #963) in the first casemate of
// Landfall's landing: its pivot at (101, 18.9, 36), facing the sea (-x), its gunner's feet 0.7 m
// behind it (x 101.7) on the floor 1.4 m under it. `gun` (demo/shots-gun.ts) turns it `aim` degrees
// off its seat (yaw to the left, pitch up), heats it, and mans it with the page's marine. Never
// moved to flatter a result; add a camera under a new name instead.
const PIVOT = [101, 18.9, 36];
const free = (eye, at, fov, gun) => ({ eye, at, fov, gun });
const manned = (aim, heat = 0) => ({ k: 0, aim, heat, man: true });
const nested = (k, aim) => ({ k, aim, heat: 0, man: true });

// A burst (the user, 2026-12-23: his posture as he fires): held, fired, swept over the arc, let go.
const BURST = {
  aim: [
    [0.3, 0, -8],
    [1.6, 1, -10],
    [2.2, 30, -18],
    [2.6, 26, -16],
    [3.6, -38, -30],
    [3.9, -34, -28],
    [4.9, 3, -8],
  ],
  burst: [0.6, 3.9],
};
const firing = k => ({ k, man: true, play: BURST });
/** The bunker's gunner whole, from his left and a little behind. */
const whole = [[102.6, 31.7, 39.2], [101.5, 30.9, 36.1], 52];
const braced = (role, aim = [0, -10]) => ({ ...free(...whole, manned(aim)), as: { role } });

export default {
  kind: 'map',
  page: { map: 'landfall', mode: 'assault', role: 'marine' },
  cams: {
    // His own eyes on the gun, looking down at the beach: the grips, the receiver's top, the slot.
    gunfp: { fp: { pitch: 0, fov: 75, sway: false }, gun: manned([0, -14]) },
    // His own eyes, the gun turned to the left end of its arc and up, half hot.
    gunfpturn: { fp: { pitch: 0, fov: 75, sway: false }, gun: manned([45, 8], 0.6) },
    // From the slope below the casemate: the barrels and the shield in the slit, manned.
    gunslit: free([91, 15.4, 38.5], PIVOT, 40, manned([-10, -16])),
    // Inside, behind his right shoulder: the gunner leaned in, his hands on the grips.
    gunback: free([103.9, 19.6, 34.6], [100.9, 18.4, 36.1], 60, manned([0, -14])),
    // Inside, square on his left: the stance, the elbows, the yoke and the mount on the sill.
    gunside: free([101.3, 18.7, 39.1], [101.2, 18.2, 36], 60, manned([0, -14])),
    // A close-up, nobody on it, hot: the shield, the finned jackets glowing, the mount's bolts.
    gunclose: free([102.1, 19.3, 34.6], [100.6, 18.7, 36.2], 50, { k: 0, heat: 0.85 }),
    // Since 2026-12-22 the casemates stand 12.5 m higher (floor at y 30, the pivot at y 31.4) and the
    // gun aims 45° down: the cameras above that are not his own eyes stayed at the old height, in
    // the rock. Fully down: his own eyes; square on his left; behind his shoulder; from before the slit.
    downfp: { fp: { pitch: 0, fov: 75, sway: false }, gun: manned([0, -42]) },
    downside: free([101.6, 31.5, 38.9], [101.3, 30.9, 36], 60, manned([0, -45])),
    downback: free([103.9, 32.1, 34.6], [100.9, 30.9, 36.1], 60, manned([0, -45])),
    downslit: free([95.5, 32.4, 39.5], [101, 31.1, 36], 40, manned([-10, -42])),
    // The middle nest (2026-12-22), manned: from its open back; square on his left, the tripod's feet on the
    // rock; his own eyes fully down at the seawall's gap; and the south one from the lip by its climb.
    nest: free([107.6, 32.2, 67.6], [103.2, 30, 69.8], 55, nested(3, [0, -20])),
    nestside: free([103.9, 30.6, 66.4], [103.8, 30, 69.6], 55, nested(3, [0, -20])),
    nestfp: { fp: { pitch: 0, fov: 75, sway: false }, gun: nested(3, [0, -38]) },
    nest2: free([106.8, 31.6, 19.2], [103.6, 30, 23], 65, nested(2, [15, -15])),
    // The view to aim (the user, 2026-12-23): his own eyes at the top of the arc, and at its low right
    // corner; the shield's two cheeks from before the middle nest, and from behind his shoulder there.
    // The same view at rest and zoomed (GUN_FOV, 70 to 35 degrees), as the match has it.
    aimfp: { fp: { pitch: 0, fov: 70, sway: false }, gun: manned([0, -14]) },
    zoomfp: { fp: { pitch: 0, fov: 35, sway: false }, gun: manned([0, -14]) },
    // The muzzles reddening (gun/redden.ts): his own eyes at half heat and overheated; from outside.
    warmfp: { fp: { pitch: 0, fov: 70, sway: false }, gun: manned([0, -14], 0.55) },
    hotfp: { fp: { pitch: 0, fov: 70, sway: false }, gun: manned([0, -14], 1) },
    nesthot: free([100.6, 32.3, 68.3], [102.9, 30.6, 69.6], 28, {
      ...nested(3, [0, -20]),
      heat: 1,
    }),
    upfp: { fp: { pitch: 0, fov: 75, sway: false }, gun: manned([0, 25]) },
    cornerfp: { fp: { pitch: 0, fov: 75, sway: false }, gun: manned([-50, -45]) },
    // His own eyes at the lowest aim, over the defenders' banner under the slit (the user, 2026-12-23):
    // nothing of it shows (beachhead/banners.ts; `holder`: blue's hangs there).
    bannerfp: { fp: { pitch: 0, fov: 75, sway: false }, gun: manned([0, -45]), holder: 1 },
    nestfront: free([100.6, 32.3, 68.3], [102.9, 30.6, 69.6], 28, nested(3, [0, -20])),
    nestback: free([104.9, 32.2, 68.2], [102.9, 30.5, 69.9], 45, nested(3, [0, -20])),
    // His whole body as he fires (2026-12-23): in the bunker from his left, close, and in the nest from behind.
    burst: free(...whole, firing(0)),
    burstfront: free([99.2, 31.9, 38.2], [101.4, 31, 36], 45, firing(0)),
    burstnest: free([106.6, 32.6, 67.4], [103.3, 30.5, 69.7], 42, firing(3)),
    // His own eyes as he fires straight ahead (assault/shake.ts): the kick, the barrels in turn.
    firefp: {
      fp: { pitch: 0, fov: 70, sway: false },
      gun: {
        k: 0,
        man: true,
        play: {
          aim: [
            [0, 0, -10],
            [9, 0, -10],
          ],
          burst: [0.2, 1.4],
        },
      },
    },
    // The same, the trigger held through the whole shot (2026-12-24: a stronger kick, bolts as fast as bullets).
    firefphold: {
      fp: { pitch: 0, fov: 70, sway: false },
      gun: {
        k: 0,
        man: true,
        play: {
          aim: [
            [0, 0, -10],
            [9, 0, -10],
          ],
          burst: [0.2, 4],
        },
      },
    },
    // Each class braced there; and aiming up, and fully down.
    bracemarine: braced('marine'),
    bracehunter: braced('hunter'),
    braceninja: braced('ninja'),
    braceastro: braced('astronaut'),
    braceup: braced('marine', [-30, 25]),
    bracedown: braced('marine', [30, -45]),
  },
  defaults: ['gunfp', 'gunfpturn', 'gunslit', 'gunback', 'gunside', 'gunclose'],
};
