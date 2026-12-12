// The Hunter's pistol reloaded: the pistol's scene and cameras (reload.mjs), his own body and skin.
import reload from './reload.mjs';

export default {
  ...reload,
  page: {
    ...reload.page,
    role: 'hunter',
    set: { ...reload.page.set, ammo: 10, mag: 1, side: 30, sideMag: 1, sided: true },
  },
};
