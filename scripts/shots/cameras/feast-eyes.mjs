// The xeno's glory kill in its killer's own eyes (src/client/xeno/feast/eyes/, demo/shots/feast.ts): its
// prey before it, the lock from 0.5 s after the reset, 120 ticks, the kill, its meal and the player's
// aim back. Fixed cameras, never moved to flatter a result. `whole` plays all of it at 60 fps.
const target = (foe, pixel = true) => ({
  kind: 'standin',
  page: { role: 'xeno', body: 0, floor: true, pixel, glory: { role: foe } },
  cams: {
    // The killer's screen as a match draws it, its vision on.
    eyes: { glory: { fov: 70 }, see: 'xeno' },
    // The same without its vision: the prey and the map in their own colours.
    plain: { glory: { fov: 70 } },
    // The same kill as any other player sees it, square from the side: [across, ahead, up] from his feet.
    outside: { glory: { fov: 55, eye: [3.4, -0.5, 1.4], at: [0, -0.5, 1] } },
  },
  defaults: ['eyes', 'outside'],
  scenes: {
    // 0.5 s before the lock, its 2 s, and 2.8 s after the kill.
    whole: { cams: 'eyes', frames: '318', fps: '60', warmup: '1', speed: '0' },
    outside: { cams: 'outside', frames: '318', fps: '60', warmup: '1', speed: '0' },
    plain: { cams: 'plain', frames: '318', fps: '60', warmup: '1', speed: '0' },
  },
});

export const feastEyes = target('marine');
export const feastEyesNinja = target('ninja');
export const feastEyesHunter = target('hunter');
