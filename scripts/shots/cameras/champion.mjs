// A conquest capital's champion (the user, 2026-12-18: in gold, his health in view): the farfoe
// scene's foe (farfoe.mjs, Highline's Spine) as the champion of rank 7, at 60 % of his health,
// that many metres ahead. His tag and bar are the match's HTML over the canvas (demo/shots-champion.ts).
// Never move a camera: add one.
const scene = (foe, role) => ({
  kind: 'scene',
  page: {
    map: 'highline',
    role: 'marine',
    body: 0,
    set: { x: 13, y: 26, z: 205, yaw: 0, ground: true },
    zap: { foe, champion: { rank: 7, hp: 0.6 }, ...(role && { role }) },
  },
  cams: {
    // His own eyes, level, as in a match.
    fp: { fp: { pitch: -0.02, fov: 70 }, settle: 30 },
    // The same eyes zoomed (a scope's field): the champion a few times larger.
    scope: { fp: { pitch: -0.01, fov: 20 }, settle: 30 },
  },
  defaults: ['fp', 'scope'],
});
export const champion6 = scene(6);
export const champion40 = scene(40);
// A Hunter champion (the user, 2026-12-19: his armour and helmet alone in gold), 6 m ahead.
export const championHunter = scene(6, 'hunter');
