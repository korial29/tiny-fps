// A survival crawler latched on a man's face (src/client/survival/crawler/grip.ts), its 2 s lock
// running from the reset: from his own eyes and from beside him. Fixed cameras, never moved to
// flatter a result. `--fps 4 --frames 8` spans the whole lock.
export default {
  kind: 'standin',
  page: { role: 'marine', body: 0, latch: true },
  cams: {
    // His own eyes, level: what the victim sees.
    fp: { fp: { pitch: 0, fov: 70 } },
    // From ahead on his left, level with his head: the crawler round his face.
    head: { orbit: { away: 2.2, fov: 30, deg: 50, eye: 1.7, at: 1.55 } },
  },
  defaults: ['fp', 'head'],
  scenes: {
    fp: { cams: 'fp', frames: '8', warmup: '1', speed: '0' },
    head: { cams: 'head', frames: '8', warmup: '1', speed: '0' },
  },
};
