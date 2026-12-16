// A foe far off on Highline (the user, 2026-12-16: an enemy far away must stay readable in the
// pixel mode, it is an FPS): a marine on the Spine's roof (x 13, z 205, highline.mjs spine) facing
// north (-z) along it, a foe of the other team that many metres ahead of him (`zap`, no bolt out),
// right of the red bench that would hide him at 70 m. Never move a camera: add one.
const scene = foe => ({
  kind: 'scene',
  page: {
    map: 'highline',
    role: 'marine',
    body: 0,
    set: { x: 13, y: 26, z: 205, yaw: 0, ground: true },
    zap: { foe },
  },
  cams: {
    // His own eyes, level, as in a match.
    fp: { fp: { pitch: -0.02, fov: 70 }, settle: 30 },
    // The same eyes zoomed (a scope's field): the foe a few times larger.
    scope: { fp: { pitch: -0.01, fov: 20 }, settle: 30 },
  },
  defaults: ['fp', 'scope'],
});
export const farfoe40 = scene(40);
export const farfoe70 = scene(70);
