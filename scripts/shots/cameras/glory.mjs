// The fists' glory kill in its killer's own eyes (src/client/glory/, demo/shots/glory.ts): the foe
// before him, the lock from 0.25 s after the reset, 88 ticks, the kill, his fall and the gun back up.
// Fixed cameras, never moved to flatter a result. The scene `kick` plays the whole move at 60 fps.
const target = (role, foe) => ({
  kind: 'standin',
  page: {
    role,
    body: 0,
    floor: true,
    pixel: true,
    set: { ammo: 30, mag: 12 },
    glory: { move: 'kick', role: foe },
  },
  cams: {
    // The killer's screen as a match draws it.
    eyes: { glory: { fov: 70 } },
    // The same kill from the side, the killer not drawn: the foe's pose alone.
    side: { glory: { fov: 70, side: [2.6, 1.1] } },
  },
  defaults: ['eyes'],
  scenes: {
    kick: { cams: 'eyes', frames: '150', warmup: '1', speed: '0' },
    strip: { cams: 'eyes', frames: '25', fps: '10', warmup: '1', speed: '0' },
    side: { cams: 'side', frames: '25', fps: '10', warmup: '1', speed: '0' },
  },
});

export const glory = target('marine', 'marine');
export const gloryNinja = target('ninja', 'marine');
export const gloryHunter = target('hunter', 'marine');
export const gloryXeno = target('marine', 'xeno');
