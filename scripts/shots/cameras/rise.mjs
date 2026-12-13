// A man killed by a crawler's latch, whose body rises as its zombie (src/shared/survival/crawler/
// zombie.ts, src/client/survival/rise/): down from the reset, lying ZOMBIE_RISE (2 s), then the
// zombie in his place gets up over RISE (3 s). Fixed cameras, never moved to flatter a result.
const rise = {
  kind: 'standin',
  page: { role: 'marine', body: 0, rise: true, color: '#ffffff' },
  cams: {
    // From ahead on his left, a little over him: the body on the ground and the zombie standing.
    threeq: { orbit: { away: 3.6, fov: 40, deg: 40, eye: 1.7, at: 0.6 } },
    // From his left, level: the rise's profile.
    side: { orbit: { away: 3.6, fov: 40, deg: 90, eye: 1, at: 0.6 } },
    // Three-quarters from his side, a little over the body: the convulsions and the get-up.
    rise: { orbit: { away: 3.2, fov: 40, deg: 60, eye: 1.4, at: 0.55 } },
  },
  defaults: ['threeq'],
  scenes: {
    // The whole of it at `--fps 2`: 2 s lying, 3 s rising, half a second up.
    rise: { cams: 'threeq', frames: '12', warmup: '1', speed: '0' },
  },
};
export default rise;

/** The same rise, his body thrown on its back first: the Hunter, whose talons grow out of his hide, and the ninja. */
const as = role => ({
  ...rise,
  page: { ...rise.page, role, set: { fell: 48 } },
});
export const riseHunter = as('hunter');
export const riseNinja = as('ninja');
