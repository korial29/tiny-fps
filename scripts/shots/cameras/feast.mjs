// A xenomorph's glory kill on a man (shared/room/hunter.ts feast()), seen from the victim's own
// eyes: the xenomorph a metre on his right, its lock running from the reset (demo/shots.ts
// cfg.feast). Fixed camera, never moved to flatter a result. `--fps 6 --frames 8` spans its
// first 1.5 s.
export default {
  kind: 'standin',
  page: { role: 'marine', body: 0, feast: true },
  cams: {
    // His own eyes, level, as he looked before it seized him.
    fp: { fp: { pitch: 0, fov: 70 } },
  },
  defaults: ['fp'],
  scenes: {
    fp: { cams: 'fp', frames: '8', warmup: '1', speed: '0' },
  },
};
