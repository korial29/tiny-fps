// A xenomorph's glory kill on a man (shared/room/hunter.ts feast()), seen from the victim's own
// eyes: the xenomorph a metre on his right, its lock running from the reset (demo/shots/main.ts
// cfg.feast). Fixed camera, never moved to flatter a result. `--fps 6 --frames 8` spans its
// first 1.5 s.
export default {
  kind: 'standin',
  page: { role: 'marine', body: 0, feast: true },
  cams: {
    // The victim's screen as a match draws it: out of his eyes to the kill camera (play/victim/).
    victim: { victim: { fov: 70 } },
    // His own eyes, level, as he looked before it seized him.
    fp: { fp: { pitch: 0, fov: 70 } },
    // Both bodies from ahead on his left, a little over his waist: the prey's throes and its hold.
    pair: { orbit: { away: 4, fov: 34, deg: 40, eye: 1.4, at: 1 } },
  },
  defaults: ['fp'],
  scenes: {
    victim: { cams: 'victim', frames: '8', warmup: '1', speed: '0' },
    fp: { cams: 'fp', frames: '8', warmup: '1', speed: '0' },
  },
};
