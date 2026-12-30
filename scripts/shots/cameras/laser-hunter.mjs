// The Hunter with his wrist laser in hand (2026-12-30: the arm up to fire alone, the wrist blades put
// away), on a map's floor with the state a match gives him: held keys choose the laser (shared/gun.ts)
// and FIRE goes on top of them. The hunter target's own cameras: never move one, add one.
import { modelCams } from './model.mjs';
import hunter from './hunter.mjs';

const { fplevel, side, threeq, wallside } = hunter.cams;
const { hand } = modelCams();
const HELD = [
  ['RAIL', 0, 99],
  ['RIFLE', 0, 99],
];

export default {
  kind: 'model',
  page: {
    role: 'hunter',
    body: 0,
    floor: true,
    set: { wield: false, flaked: true, flak: 90, shells: 3, ammo: -1 },
    keys: HELD,
  },
  cams: {
    ...{ fplevel, side, threeq, wallside, hand },
    // The same eyes and side with one shot at 0.7 s, on a plain run (scenes runshot, runshot3p).
    shotfp: { ...fplevel, then: [0.7, { shots: 1 }] },
    shotside: { ...wallside, then: [0.7, { shots: 1 }] },
  },
  scenes: {
    // At rest, FIRE held 0.6 s from 0.5 s, the arm's linger and its way down: in his own eyes, then
    // as others see him.
    burst: {
      ...{ cams: 'fplevel', frames: '170', warmup: '30' },
      keys: 'RAIL:0-99,RIFLE:0-99,FIRE:1-1.6',
    },
    burst3p: {
      ...{ cams: 'side,threeq', frames: '170', warmup: '30' },
      keys: 'RAIL:0-99,RIFLE:0-99,FIRE:1-1.6',
    },
    // On the run, shots at irregular gaps (pose-report's `runshoot`), then none.
    run: { move: 'runshoot', cams: 'fplevel', frames: '150', warmup: '1' },
    run3p: { move: 'runshoot', cams: 'wallside', frames: '150', warmup: '1' },
    // On the run, his bare hands' swing, one shot, and the swing again.
    runshot: { move: 'run', cams: 'shotfp', frames: '150', warmup: '1' },
    runshot3p: { move: 'run', cams: 'shotside', frames: '150', warmup: '1' },
    // The blades in hand, the laser from 0.3 s in, the blades again from 1.4 s.
    draw: {
      ...{ cams: 'fplevel,threeq', frames: '130', warmup: '30' },
      set: 'blade:true,wield:true,flaked:false',
      keys: 'BLADE:0-0.8,RAIL:0.8-1.9,RIFLE:0.8-1.9,BLADE:1.9-99',
    },
  },
  defaults: ['fplevel', 'threeq'],
};
