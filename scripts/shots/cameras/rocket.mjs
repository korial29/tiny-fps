// The rocket launcher in another player's view (the user, 2026-12-22: carried and fired on the
// shoulder, not at the hip): a marine in the pose-report yard, the launcher in hand, a foe 5 m
// ahead, fired at twice. `ready` cameras before the first shot, the others in the aim after it.
// Never move a camera: add one.
const HITS = [
  [1, 0.1],
  [2.2, -0.1],
];
export default {
  kind: 'scene',
  page: {
    role: 'marine',
    body: 0,
    move: 'idle',
    zap: { foe: 5, hits: HITS },
    set: { rocketed: 1, rockets: 4 },
  },
  cams: {
    // From his left, at his height: the tube on the shoulder, its rear past it, the elbows.
    rside: { eye: [-2.6, 1.4, 39.6], at: [0, 1.15, 39.6], fov: 40, settle: 75 },
    // From ahead on his right: the right eye behind the tube, the hands on the grips.
    rfront: { eye: [1.6, 1.5, 37.4], at: [0, 1.15, 39.6], fov: 40, settle: 75 },
    // From behind on his right, over the shoulder.
    rback: { eye: [1.4, 1.8, 42.4], at: [0, 1.2, 39.4], fov: 40, settle: 75 },
    // Close on the head, the right shoulder and the tube from ahead on his right: the clearance.
    rclose: { eye: [0.9, 1.65, 38.4], at: [0.1, 1.5, 39.6], fov: 26, settle: 75 },
    // The same views standing ready, before the first shot.
    rsideready: { eye: [-2.6, 1.4, 39.6], at: [0, 1.15, 39.6], fov: 40, settle: 40 },
    rfrontready: { eye: [1.6, 1.5, 37.4], at: [0, 1.15, 39.6], fov: 40, settle: 40 },
    // His own eyes: the first person must not move.
    rfp: { fp: { pitch: -0.05, fov: 70 }, settle: 75 },
  },
  defaults: ['rside', 'rfront', 'rback', 'rclose', 'rsideready', 'rfp'],
};
