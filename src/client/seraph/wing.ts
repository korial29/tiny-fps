// Seraphfall's wing, red's, all of it drawn only (docs/SERAPH.md): what makes the outline of an
// angel from afar. Nothing of it stands where a runner goes: the arm's bones pass on the head's
// side of the lanes with their coverts, the secondaries trail from a spar on the tail's side, and
// the primaries fan out from under the perch, past the map's edge.
import { cross } from '../brick';
import { unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { LANE, PERCH, WING } from '../../shared/seraph/frame';
import { chain } from './chain';
import { plume } from './feather';
import { along, ball, lerp, rnd, tube } from './mesh';
import { old } from './rib';
import { smooth, vane } from './underwing';

/** The arm: the shoulder, the elbow, the wrist and the hand's end past the perch. */
export const SHOULDER: Vec3 = [63, 17.5, WING.root - 0.5];
const ELBOW: Vec3 = [75, 12.5, 131];
export const WRIST: Vec3 = [78, 11.5, 160];
const HAND: Vec3 = [66, 11, WING.tip + 4];
/** The spar the secondaries trail from: along the tail's side of the lanes, under them. */
const SPAR = { x: PERCH.x[0] - 0.8, y: 8.5 };
/** Where the primaries leave from: under the perch's rim. */
const QUILLS = PERCH.x[0] - 1;

/**
 * A bone of the arm from `a` to `b`, `r` thick at its waist: a shaft that swells to a knuckle at
 * either end, bowed up a little, and the joint at `b` two condyles side by side.
 */
const bone = (o: number[], a: Vec3, b: Vec3, r: number) => {
  const n = 12;
  const path = Array.from({ length: n + 1 }, (_, i): Vec3 => {
    const t = i / n;
    return [
      lerp(a[0], b[0], t),
      lerp(a[1], b[1], t) + 0.6 * Math.sin(Math.PI * t),
      lerp(a[2], b[2], t),
    ];
  });
  // The waist, then the flare into each end: no step where the shaft meets the joint.
  tube(
    o,
    path,
    i => {
      const e = Math.abs(1 - (2 * i) / n);
      const k = 0.78 + 0.5 * e ** 4;
      return [r * k, r * k * 0.88];
    },
    12,
    q => old(q),
  );
  const way = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
  const side = unit(cross(way, [0, 1, 0]));
  for (const s of [-1, 1]) {
    ball(o, along(b, side, s * r * 0.55), [r * 1.05, r * 1.15, r * 1.05], 7, q => old(q, 1.05));
  }
};

export const wing = (o: number[]) => {
  ball(o, SHOULDER, [2.4, 2.4, 2.4], 9, q => old(q, 1.05));
  bone(o, SHOULDER, ELBOW, 1.5);
  bone(o, ELBOW, WRIST, 1.25);
  bone(o, WRIST, HAND, 0.95);
  // The coverts: short feathers off the arm toward the lanes, steep as a blind's slats, stopping short of them.
  const arm = [SHOULDER, ELBOW, WRIST, HAND];
  let id = 0;
  for (let k = 0; k < 3; k++) {
    const [a, b] = [arm[k], arm[k + 1]];
    const n = Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 3);
    for (let i = k ? 0 : 1; i < n; i++) {
      const t = (i + 0.5) / n;
      const root: Vec3 = [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - 0.3, lerp(a[2], b[2], t)];
      // Short of the Halo's lane, and of the perch's flank.
      const reach = root[0] - (root[2] > PERCH.z[0] - 3 ? PERCH.x[1] + 1 : LANE.halo[1] + 3.5);
      if (reach > 2.5) {
        plume(o, root, [-1, -0.22, 0.2], Math.min(reach, 10), 1.7, 0.95, 0.1, 9, false, id++);
      }
    }
  }
  const under = o.length;
  // The blind: long feathers from under the arm to under the Ribs' lane, between the routes' heights
  // and on edge like a blind's slats: a wall of feathers from afar, lines from over them, and no
  // floor to anyone. Short of the rib arcade near the body, and of the stair's well near the perch.
  const [z0, z1] = [WING.root + 3, PERCH.z[0] - 1.5];
  const slats: number[] = [];
  for (let z = z0; z < z1; z += 3.6) {
    slats.push(z);
  }
  // From the perch's end: a runner under them looks toward the body, and the nearest drawn first
  // hide the rest from the depth test before they are shaded.
  for (let k = slats.length - 1; k >= 0; k--) {
    const z = slats[k];
    const to = z < WING.root + 14 || z > PERCH.z[0] - 24 ? LANE.ribs[1] + 3 : LANE.ribs[0] + 3.5;
    const from = lerp(ELBOW[0], WRIST[0], (z - ELBOW[2]) / (WRIST[2] - ELBOW[2])) - 3.5;
    vane(o, [from, 8.2, z], [-1, -0.03, 0.03], from - to - 4 * rnd(z, 5), 2.9, -1, 0.07, 7, id + k);
  }
  id += slats.length;
  smooth(o, under);
  // The secondaries: long feathers off the spar, toward the tail and down, each over the next; a
  // row of coverts over their roots.
  tube(
    o,
    [z0 - 4, lerp(z0, z1, 0.33), lerp(z0, z1, 0.66), z1 + 2].map((z, i): Vec3 => [
      SPAR.x + (i == 0 ? 3 : 0),
      SPAR.y + 0.5 * i,
      z,
    ]),
    () => [0.8],
    7,
    q => old(q),
  );
  const m = 18;
  for (let i = 0; i < m; i++) {
    const t = i / (m - 1);
    const root: Vec3 = [SPAR.x - 0.3, SPAR.y + 1.5 * t - 0.2, lerp(z0, z1, t)];
    const way: Vec3 = [-1, -0.1, 0.08 + 0.55 * t * t];
    plume(o, root, way, 33 + 12 * t + 3 * rnd(i), 4.4, 0.14, 0.2, 16, true, id++);
    plume(
      o,
      [root[0], root[1] + 0.9, root[2] + 1.8],
      way,
      13 + 2 * rnd(i, 2),
      2.9,
      0.42,
      0.25,
      8,
      false,
      id++,
    );
  }
  // The primaries: the longest, fanned out from the tail's corner of the perch round to its back.
  const p = 12;
  for (let j = 0; j < p; j++) {
    const a = ((24 + (80 * j) / (p - 1)) * Math.PI) / 180;
    const root: Vec3 =
      j < 3
        ? [QUILLS, 11.5, PERCH.z[0] + 2.5 + 5 * j]
        : [PERCH.x[0] + 2 + 4.2 * (j - 3), 11.5, PERCH.z[1] + 1.2];
    const way: Vec3 = [-Math.cos(a), -0.1, Math.sin(a)];
    plume(
      o,
      root,
      way,
      40 + 14 * Math.sin((Math.PI * j) / (p - 1)) + 2 * rnd(j, 3),
      4.3,
      0.16,
      0.14,
      18,
      true,
      id++,
    );
    plume(o, [root[0], root[1] + 0.7, root[2]], way, 14, 2.8, 0.42, 0.22, 9, false, id++);
  }
};

/** Red's hangers, drawn only: the chains the low platforms hang by, from the spar and from under the bones over them. */
export const hangers = (o: number[]) => {
  // Great links, few of them: each one round enough to pass close by.
  const size = [5.6, 2.6, 0.28];
  for (const [a, b] of [
    [
      [SPAR.x, SPAR.y - 0.5, 144],
      [25.3, -6.7, 141.5],
    ],
    [
      [SPAR.x, SPAR.y - 0.5, 122],
      [25.3, -6.7, 122],
    ],
    [
      [39, 9.6, 149],
      [38.7, -6.2, 150],
    ],
    [
      [43.6, 9.8, 127.5],
      [43.7, -6.7, 128.5],
    ],
    [
      [36.4, 9, 123],
      [36.3, -6.7, 127.5],
    ],
  ] as Vec3[][]) {
    chain(o, a, b, size, undefined, 1, 0, [6, 5]);
  }
};

/**
 * Where red's three chains to the Gate take the body: the wing's wrist and elbow, and the shoulder
 * blade, on the rib arch on the tail's side of the arcade (out of the routes' lines of sight).
 */
export const HOLDS: Vec3[] = [
  [WRIST[0], WRIST[1] + 1, WRIST[2]],
  [ELBOW[0], ELBOW[1] + 1, ELBOW[2]],
  [30.5, 19.5, WING.root + 7.5],
];
