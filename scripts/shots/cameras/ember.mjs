// A dead body burning away in red (src/client/soldier/ember/): the runner dies 0.3 s after the reset,
// falls limp, burns and is gone 1.7 s later. Fixed cameras, never moved to flatter a result.
const dies = [0.3, { down: 120, hp: 0 }];
const target = role => ({
  kind: 'standin',
  page: { role, body: 0, floor: true, pixel: true, set: { ammo: 30, mag: 12 } },
  cams: {
    // From 5 m at a player's eye height; and from 12 m, as in a match.
    near: { orbit: { away: 5, fov: 55, deg: 40, eye: 1.6, at: 0.6 }, then: dies },
    far: { orbit: { away: 12, fov: 60, deg: 40, eye: 1.6, at: 0.8 }, then: dies },
  },
  defaults: ['near'],
  scenes: {
    // The whole of it at real speed; and the sheet's frames, a tenth of a second apart.
    death: { cams: 'near', frames: '135', fps: '60', warmup: '1', speed: '0' },
    strip: { cams: 'near', frames: '22', fps: '10', warmup: '1', speed: '0' },
  },
});

export const emberMarine = target('marine');
export const emberXeno = target('xeno');
