// The motion of a perf scene (scripts/perf/ --hot, the user, 2026-12-18: a tour that keeps moving, never
// a still view of a wall): a scene with `move` goes from its camera to `move`'s and back, a triangle wave
// of MOVE_PERIOD seconds from the moment it is pinned, the same path every run so runs compare.
type Vec3 = [number, number, number];

/** Seconds out and back: a scene recorded 5 s after its 1.5 s settle sees most of one way and the turn. */
export const MOVE_PERIOD = 10;

export interface Moving {
  eye: Vec3;
  at: Vec3;
  /** Where the eye and the look point go to, and come back from. */
  move?: { eye: Vec3; at: Vec3 };
}

export interface Pose {
  eye: Vec3;
  at: Vec3;
  /** The eye's speed, m/s: handed to the held player or ship so the prediction moves with it. */
  v: Vec3;
}

const lerp = (a: Vec3, b: Vec3, f: number): Vec3 => [
  a[0] + (b[0] - a[0]) * f,
  a[1] + (b[1] - a[1]) * f,
  a[2] + (b[2] - a[2]) * f,
];

/** The pose of scene `s` at `t` seconds since it was pinned. */
export const poseAt = (s: Moving, t: number): Pose => {
  if (!s.move) {
    return { eye: s.eye, at: s.at, v: [0, 0, 0] };
  }
  const u = (((t % MOVE_PERIOD) + MOVE_PERIOD) % MOVE_PERIOD) / MOVE_PERIOD;
  const out = u < 0.5;
  const f = out ? 2 * u : 2 - 2 * u;
  const df = (out ? 2 : -2) / MOVE_PERIOD;
  const { eye, at } = s.move;
  return {
    eye: lerp(s.eye, eye, f),
    at: lerp(s.at, at, f),
    v: [(eye[0] - s.eye[0]) * df, (eye[1] - s.eye[1]) * df, (eye[2] - s.eye[2]) * df],
  };
};
