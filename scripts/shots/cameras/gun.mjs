// The landing's bunker laser gun (src/client/assault/gun/, issue #963) in the first casemate of
// Landfall's landing: its pivot at (101, 18.9, 36), facing the sea (-x), its gunner's feet 0.7 m
// behind it (x 101.7) on the floor 1.4 m under it. `gun` (demo/shots-gun.ts) turns it `aim` degrees
// off its seat (yaw to the left, pitch up), heats it, and mans it with the page's marine. Never
// moved to flatter a result; add a camera under a new name instead.
const PIVOT = [101, 18.9, 36];
const free = (eye, at, fov, gun) => ({ eye, at, fov, gun });
const manned = (aim, heat = 0) => ({ k: 0, aim, heat, man: true });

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
  },
  defaults: ['gunfp', 'gunfpturn', 'gunslit', 'gunback', 'gunside', 'gunclose'],
};
