// A survival crawler shot dead on a floor, and one shot off a zombie's head: the burst of its plates,
// its legs and its ichor, and the splat left under it (src/client/survival/burst/). It dies 0.1 s after
// the reset. Fixed cameras, never moved to flatter a result.
const dies = [0.1, { down: 400, hp: 0 }];
/** In a match, from 8 m at a player's eye height. */
const far = at => ({ orbit: { away: 8, fov: 70, deg: 225, eye: 1.6, at }, then: dies });
const scenes = {
  // The whole of it at `--fps 15`; add `--fps 60 --frames 60` for the GIFs.
  burst: { cams: 'close,far', frames: '8', warmup: '2', speed: '0' },
};

export const burst = {
  kind: 'standin',
  page: { role: 'xeno', body: 0, kind: 'crawler', floor: true },
  cams: {
    close: { orbit: { away: 2.6, fov: 40, deg: 45, eye: 1.3, at: 0.25 }, then: dies },
    far: far(0.4),
  },
  defaults: ['close'],
  scenes,
};

export const burstZombie = {
  kind: 'standin',
  page: { role: 'marine', body: 0, kind: 'zombie', color: '#ffffff', floor: true },
  cams: {
    close: { orbit: { away: 3.6, fov: 45, deg: 45, eye: 1.7, at: 1.1 }, then: dies },
    far: far(1),
  },
  defaults: ['close'],
  scenes,
};
