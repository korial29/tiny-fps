// A survival crawler latched on a man's face (src/client/survival/crawler/grip.ts), its 2 s lock
// running from the reset: from his own eyes and from beside him. Fixed cameras, never moved to
// flatter a result. `--fps 4 --frames 8` spans the whole lock.
export default {
  kind: 'standin',
  page: { role: 'marine', body: 0, latch: true },
  cams: {
    // The victim's screen as a match draws it: out of his eyes to the kill camera (play/victim/).
    victim: { victim: { fov: 70 } },
    // His own eyes, level: what the victim sees.
    fp: { fp: { pitch: 0, fov: 70 } },
    // From ahead on his left, level with his head: the crawler round his face.
    head: { orbit: { away: 2.2, fov: 30, deg: 50, eye: 1.7, at: 1.55 } },
    // From behind on his right, a little over his head: the legs round the skull and the nape.
    nape: { orbit: { away: 0.9, fov: 30, deg: 215, eye: 1.8, at: 1.6 } },
    // Close on his face from ahead on his left, level: the belly over the face, the legs round it.
    face: { orbit: { away: 0.9, fov: 30, deg: 50, eye: 1.65, at: 1.6 } },
    // Close on his face from straight ahead, a little over it: the belly brow to chin, cheek to cheek.
    mask: { orbit: { away: 0.9, fov: 30, deg: 0, eye: 1.7, at: 1.6 } },
    // His whole body from ahead on his left, a little over his waist: the struggle and the fall to his knee.
    body: { orbit: { away: 3.6, fov: 34, deg: 50, eye: 1.3, at: 0.95 } },
    // The same from his right side, behind his shoulder: the arms' elbows and the back's twist.
    bodyside: { orbit: { away: 3.6, fov: 34, deg: 120, eye: 1.3, at: 0.95 } },
  },
  defaults: ['fp', 'head'],
  scenes: {
    victim: { cams: 'victim', frames: '8', warmup: '1', speed: '0' },
    fp: { cams: 'fp', frames: '8', warmup: '1', speed: '0' },
    head: { cams: 'head', frames: '8', warmup: '1', speed: '0' },
    nape: { cams: 'nape', frames: '8', warmup: '1', speed: '0' },
    face: { cams: 'face', frames: '8', warmup: '1', speed: '0' },
    mask: { cams: 'mask', frames: '8', warmup: '1', speed: '0' },
    struggle: { cams: 'body,bodyside,face', frames: '8', warmup: '1', speed: '0' },
  },
};
