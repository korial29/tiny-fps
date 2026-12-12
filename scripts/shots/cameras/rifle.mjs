// The laser rifle's rounds on a foe (the user, 2026-12-12: the pistol's impact on the body): the
// pistol's scene and cameras, struck by half a second of fire at 20 a second wandering over his
// chest, then by one round. Motion: --frames 110 --warmup 50.
import pistol from './pistol.mjs';

const HITS = [
  ...Array.from({ length: 10 }, (_, k) => [1 + k * 0.05, 0.24 * Math.sin(k * 1.3)]),
  [2.1, 0.22],
];
export default {
  ...pistol,
  page: {
    ...pistol.page,
    zap: { foe: 5, hits: HITS, rifle: true },
    set: { ammo: -1, rifle: 60, clip: 30, rifled: true },
  },
};
