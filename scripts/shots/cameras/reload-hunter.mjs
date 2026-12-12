// The Hunter's pistol reloaded: the pistol's scene and cameras (reload.mjs), his own body and skin.
import reload from './reload.mjs';

export default {
  ...reload,
  page: {
    ...reload.page,
    role: 'hunter',
    // His pistol is in hand while its key is asked for.
    keys: [['FISTS', 0, 9], ...reload.page.keys],
    set: { ...reload.page.set, ammo: 10, mag: 1, side: 30, sideMag: 1, sided: true },
  },
};
