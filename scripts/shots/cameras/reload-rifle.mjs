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
  cams: {
    ...reload.cams,
    // The stock against the right shoulder and arm: from ahead on his right, then from behind it, close.
    reloadright: { orbit: { away: 1.6, fov: 40, deg: -65, eye: 1.55, at: 1.3 }, settle: 100 },
    reloadrightback: { orbit: { away: 1.6, fov: 40, deg: -125, eye: 1.75, at: 1.3 }, settle: 100 },
    // As reloadright, at the height of a crouched man (--keys CROUCH:0-9,RIFLE:0-9,RELOAD:1-1.1).
    reloadrightlow: { orbit: { away: 1.6, fov: 40, deg: -65, eye: 1.2, at: 0.95 }, settle: 100 },
  },
};
