// The Hunter's own pistol (sided) as pistol.mjs has the marine's, the same cameras (the user,
// 2026-12-21: check the Hunter's hold in third person too): in the pose-report yard, a foe 5 m
// ahead facing him, struck on one shoulder then the other, then by a series. Never move a camera:
// add one.
const HITS = [
  [1, 0.22],
  [1.5, -0.22],
  [2, 0.15],
  [2.125, 0.2],
  [2.25, -0.2],
  [2.375, 0.2],
];
export default {
  kind: 'scene',
  page: {
    role: 'hunter',
    body: 0,
    move: 'idle',
    zap: { foe: 5, hits: HITS },
    set: { ammo: 30, mag: 15, sided: 1 },
  },
  cams: {
    hold3pside: { eye: [-2.6, 1.4, 39.6], at: [0, 1.15, 39.6], fov: 40, settle: 65 },
    hold3pfront: { eye: [1.6, 1.5, 37.4], at: [0, 1.15, 39.6], fov: 40, settle: 65 },
    hold3pback: { eye: [1.4, 1.8, 42.4], at: [0, 1.2, 39.4], fov: 40, settle: 65 },
    // Wider from his left, for him running at the foe as he fires (--keys FORWARD:1-1.5 --frames 50
    // --warmup 60): the hold on the run, the stride under it.
    hold3prun: { eye: [-5, 1.5, 37.8], at: [0, 1.1, 37.8], fov: 50, settle: 65 },
  },
  defaults: ['hold3pside', 'hold3pfront', 'hold3pback'],
};
