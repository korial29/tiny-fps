// A survival zombie (src/shared/survival/crawler/zombie.ts): the victim's class and body in the
// xenomorphs' red (XENO_COLOR, as the roster gives it), the crawler riding its head. Fixed cameras.
export default {
  kind: 'standin',
  page: { role: 'marine', body: 0, kind: 'zombie', color: '#ff3d4f' },
  cams: {
    // From ahead on his left, the whole body.
    threeq: { orbit: { away: 4, fov: 34, deg: 40, eye: 1.4, at: 1 } },
    // Close on its head from ahead on its left: the crawler riding it.
    head: { orbit: { away: 1.6, fov: 30, deg: 40, eye: 1.7, at: 1.55 } },
  },
  defaults: ['threeq'],
  scenes: {},
};
