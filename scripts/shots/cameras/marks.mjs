// The marks of shots (src/client/marks/, the user, 2026-12-28), laid by script on a map's walls and
// ground (demo/shots-marks.ts Fly.marks): each map's file gives the places. Never move a camera: add
// one under a new name.
const free = ({ eye, at, fov = 70 }) => ({ eye, at, fov });

/** One of each weapon across the frame, small arms close together as a burst lands. */
const HITS = [
  ['PLASMA', -0.72, 0.42],
  ['PLASMA', -0.5, 0.2],
  ['PLASMA', -0.62, -0.12, 2],
  ['LASER', -0.3, 0.5],
  ['LASER', -0.22, 0.3],
  ['LASER', -0.32, 0.08],
  ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => [
    'PELLET',
    0.12 + 0.09 * Math.cos(i * 2.4) * Math.sqrt(i / 3),
    0.3 + 0.16 * Math.sin(i * 2.4) * Math.sqrt(i / 3),
  ]),
  ['SHARD', 0.02, -0.12],
  ['SHARD', 0.14, -0.2],
  ['SHARD', 0.22, -0.08],
  ['STEEL', 0.5, 0.42],
  ['STEEL', 0.62, 0.2],
  ['STEEL', 0.48, 0.02, 1.6],
  ['TESLA', 0.74, 0.44],
  ['TESLA', 0.78, 0.36],
  ['TESLA', 0.82, 0.3],
];

/** A map's cameras: `wall` close on a wall; `blast` an explosion at a wall's foot or on the ground; `far` both from down the field; `ground` the shots on the ground at the feet; `glass` on a pane, where the map has one. */
export const marks = ({ wall, blast, far, ground, glass }) => {
  const [w, b, f, g] = [wall, blast, far, ground].map(free);
  const boom = [
    ['BOOM', 0, 0],
    ['BOOM', 0.55, 0.1, 1.9],
  ];
  return {
    marks_wall: { ...w, marks: { hits: HITS } },
    marks_blast: { ...b, marks: { hits: boom } },
    marks_ground: { ...g, marks: { hits: HITS } },
    ...(glass && { marks_glass: { ...free(glass), marks: { hits: HITS } } }),
    marks_far: {
      ...f,
      marks: { hits: [...HITS, ['BOOM', 0.1, -0.6], ['BOOM', -0.6, -0.7, 1.9]], from: w },
    },
  };
};
