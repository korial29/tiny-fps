// A survival zombie (src/shared/survival/crawler/zombie.ts): the victim's class, body and colours
// (an allied bot's white here), the crawler riding its head. Fixed cameras.
export default {
  kind: 'standin',
  page: { role: 'marine', body: 0, kind: 'zombie', color: '#ffffff' },
  cams: {
    // From ahead on his left, the whole body.
    threeq: { orbit: { away: 4, fov: 34, deg: 40, eye: 1.4, at: 1 } },
    // Close on its head from ahead on its left: the crawler riding it.
    head: { orbit: { away: 1.6, fov: 30, deg: 40, eye: 1.7, at: 1.55 } },
    // Close on its hands from ahead on its left, and from its left: the talons.
    hands: { orbit: { away: 1.3, fov: 34, deg: 25, eye: 1.4, at: 1.15 } },
    handside: { orbit: { away: 1.3, fov: 34, deg: 90, eye: 1.3, at: 1.15 } },
  },
  defaults: ['threeq'],
  scenes: {
    // A swipe of its claws (the xenomorph's, its kit's), from the reset: half a second at 60 fps
    // (scenes take no `fps`).
    swipe: {
      cams: 'threeq',
      frames: '30',
      warmup: '1',
      speed: '0',
      keys: 'FIRE:0.05-0.15',
    },
  },
};
