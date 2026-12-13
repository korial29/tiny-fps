// The laser rifle reloaded (the user, 2026-12-12): the pistol's scene and cameras (reload.mjs), the
// rifle in hand. Motion from its start: --frames 108 --warmup 57. Never move a camera: add one.
import reload from './reload.mjs';

const { ammo, mag, ...place } = reload.page.set;
export default {
  ...reload,
  page: {
    ...reload.page,
    keys: [['RIFLE', 0, 9], ...reload.page.keys],
    set: { ...place, ammo, mag, rifle: 120, clip: 20, rifled: true },
  },
};
