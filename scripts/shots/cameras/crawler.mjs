// The survival crawler's stand-in (src/client/survival/crawler/standin.ts), drawn as survival draws
// a crawler: a xeno runner with the crawler kind. Its fixed cameras, close for a body 0.4 m long:
// never moved to flatter a result. `--set mode:1` puts it in a leap.
const orbit = (deg, eye = 0.5) => ({ orbit: { away: 2.2, fov: 30, deg, eye, at: 0.2 } });

export default {
  // A stand-in, not a model: none of the model cameras or crops (cameras/model.mjs).
  kind: 'standin',
  page: { role: 'xeno', body: 0, kind: 'crawler' },
  cams: {
    // From its left, level with it: the legs' steps and a leap's reach.
    side: orbit(90),
    // From ahead on its left, a little over it: the legs round the body.
    threeq: orbit(45, 0.9),
  },
  defaults: ['side', 'threeq'],
  scenes: {
    walk: { cams: 'side', frames: '8', speed: '3' },
    leap: { cams: 'side', frames: '8', speed: '9', set: 'mode:1' },
  },
};
