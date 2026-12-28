// The xeno under the rock, close, in the pose-report yard (src/client/pose/report/hang.ts): a played move,
// `--move hangwait` by default. The eye goes with it, below the ceiling's level, so the slab hides nothing.
const orbit = (deg, eye, away = 2.7, fov = 60) => ({ orbit: { away, deg, eye, at: 0.1, fov } });

export default {
  kind: 'model',
  page: { role: 'xeno', move: 'hangwait' },
  defaults: ['side', 'front', 'below'],
  // Degrees round it from its nose, over its right side.
  cams: {
    side: orbit(-90, -0.25),
    front: orbit(-25, -0.7),
    back: orbit(150, -0.6),
    // The whole fall, from the side, at the height it hangs from.
    fall: { orbit: { away: 5.2, deg: -80, eye: -2.3, at: -1.75, fov: 62, level: true } },
    below: orbit(-50, -2, 1.7, 65),
  },
};
