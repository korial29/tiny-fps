// The latch (latch.mjs) on the other roles' heads: the ninja's hood, the astronaut's helmet (his
// map, tranquility, puts it on) and the Hunter's mask. The same fixed cameras as the marine's.
import latch from './latch.mjs';

const on = role => ({ ...latch, page: { ...latch.page, role } });

export const latchNinja = on('ninja');
export const latchAstro = on('astro');
// The Hunter stands a fifth taller (his stature, 1.2): the close cameras raised to his head.
export const latchHunter = {
  ...on('hunter'),
  cams: {
    ...latch.cams,
    mask: { orbit: { away: 1.1, fov: 30, deg: 0, eye: 2.05, at: 1.95 } },
    nape: { orbit: { away: 1.1, fov: 30, deg: 215, eye: 2.15, at: 1.95 } },
  },
};
