// The xeno's own hands as it sets off, runs and stops (2026-12-30: the guard yields to the bare hands'
// swing, src/client/xeno/swipe/lope.ts). The xeno target's own camera.
import xeno from './xeno.mjs';

const { fplevel } = xeno.cams;

export default {
  kind: 'model',
  page: xeno.page,
  // Its own eyes, level; `stopfp`: it stops dead 1.4 s in.
  cams: { fplevel, stopfp: { ...fplevel, then: [1.4, { vz: 0 }] } },
  scenes: {
    // From the guard, a run (7 m/s) and the stop, back to the guard.
    runstop: { cams: 'stopfp', frames: '150', warmup: '1', speed: '7' },
    // A jump from a run on the yard's floor (pose-report's `jump`).
    runjump: { move: 'jump', cams: 'fplevel', frames: '90', warmup: '1' },
  },
  defaults: ['fplevel'],
};
