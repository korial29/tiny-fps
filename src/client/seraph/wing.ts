// Seraphfall's wing, red's (docs/SERAPH.md): what makes the outline of an angel from afar. A runner
// walks its two long bones (limb.ts): the arm on the head's side of the lanes, the spar on the
// tail's. Its feathers are drawn only: they droop and are seen through, so nobody takes them for a
// floor. The coverts hang off the arm, the secondaries trail from the spar, and the primaries fan
// out from under the perch, past the map's edge.
import type { Vec3 } from '../mesh';
import { LANE, PERCH, WING } from '../../shared/seraph/frame';
import { ARM, SPAR, SWELL } from '../../shared/seraph/limb';
import { chain } from './chain';
import { plume } from './feather';
import { limb } from './limb';
import { ball, lerp, rnd } from './mesh';
import { old } from './rib';
import { smooth, vane } from './underwing';

/**
 * Where the arm leaves the body, under its first boxes: the arm before the head hangs from it too.
 * Its ball stays under the arm's top by more than a lip (reach.test.ts): the drop from the arm's
 * root to the basin's rim goes over it.
 */
export const SHOULDER: Vec3 = [62.4, 11, 110.2];
/** Where the primaries leave from: under the perch's rim. */
const QUILLS = PERCH.x[0] - 1;

/** The point of a limb's top at z, along its path. */
const along2 = (path: Vec3[], z: number): Vec3 => {
  const k = Math.max(
    1,
    path.findIndex(p => p[2] >= z),
  );
  const [a, b] = [path[k - 1], path[k]];
  const t = (z - a[2]) / (b[2] - a[2]);
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), z];
};

/** Red's wing: its bones to `o`, its feathers to `veil`, which is drawn see-through. */
export const wing = (o: number[], veil: number[]) => {
  ball(o, SHOULDER, [2.4, 2.4, 2.4], 9, q => old(q, 1.05));
  limb(o, ARM, 2.2, SWELL.arm);
  limb(o, SPAR, 3.2, SWELL.spar);
  // The coverts: short feathers hanging off the arm's flank toward the lanes.
  let id = 0;
  for (let z = ARM[0][2] + 4; z < ARM[3][2] - 2; z += 3) {
    const [x, top] = along2(ARM, z);
    plume(veil, [x - 1.1, top - 1, z], [-0.62, -1, 0.15], 7.5, 1.7, 0.5, 0.1, 9, false, id++);
  }
  const under = veil.length;
  // The blind: long feathers from under the arm toward the Ribs' lane, on edge like a blind's slats,
  // drooping clear of the Chains: nothing a runner would take for a floor or a wall.
  const [z0, z1] = [WING.root + 3, PERCH.z[0] - 1.5];
  let k = 0;
  for (let z = z1 - 1; z > z0; z -= 5.4, k++) {
    const from = along2(ARM, z)[0] - 2;
    const len = Math.min(26, (from - LANE.ribs[1] - 4) * 1.06) - 4 * rnd(z, 5);
    vane(veil, [from, 9.5, z], [-1, -0.42, 0.03], len, 2.9, -1, 0.12, 7, id + k);
  }
  id += k;
  smooth(veil, under);
  // The secondaries: long feathers off the spar's flank, toward the tail and well down, each over the
  // next; a row of coverts over their roots, under the spar's top.
  const m = 18;
  for (let i = 0; i < m; i++) {
    const t = i / (m - 1);
    const [sx, top] = along2(SPAR, lerp(SPAR[0][2], SPAR[1][2], t));
    const root: Vec3 = [sx - 1.1, top - 1.2, lerp(z0, z1, t)];
    const way: Vec3 = [-1, -0.42, 0.08 + 0.55 * t * t];
    plume(veil, root, way, 33 + 12 * t + 3 * rnd(i), 4.4, 0.14, 0.3, 13, true, id++);
    plume(
      veil,
      [root[0], root[1] + 0.45, root[2] + 1.8],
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
    const way: Vec3 = [-Math.cos(a), -0.38, Math.sin(a)];
    plume(
      veil,
      root,
      way,
      40 + 14 * Math.sin((Math.PI * j) / (p - 1)) + 2 * rnd(j, 3),
      4.3,
      0.16,
      0.3,
      15,
      true,
      id++,
    );
    plume(veil, [root[0], root[1] + 0.7, root[2]], way, 14, 2.8, 0.42, 0.22, 9, false, id++);
  }
};

/**
 * Red's hangers, drawn only: chains from the spar and from under the bones over the low platforms,
 * down past those platforms' edges and on under them, where they hang: clear of a runner's body over
 * a floor, and of a floor's edge at its height (reach.test.ts), where a link would be walked through.
 */
export const hangers = (o: number[]) => {
  // Great links, few of them: each one round enough to pass close by.
  const size = [5.6, 2.6, 0.28];
  for (const [a, b] of [
    // Past the anchor's and the walk round's edge at x 26, toward the tail.
    [
      [SPAR[0][0], 8.4, 144],
      [23, -9, 140],
    ],
    [
      [SPAR[0][0], 8, 122],
      [22.6, -9, 122],
    ],
    // Past the deck's edge at x 44, toward the head.
    [
      [44.6, 9.6, 149],
      [47.6, -9, 150],
    ],
    // Either side of the tongue, past its edges at x 37 and x 43.
    [
      [44.4, 9.8, 127.5],
      [45.4, -9, 128.5],
    ],
    [
      [35.4, 9, 123],
      [34.6, -9, 127.5],
    ],
  ] as Vec3[][]) {
    chain(o, a, b, size, undefined, 1, 0, [6, 5]);
  }
};

/**
 * Where red's three chains to the Gate take the body: the arm past its wrist and past its elbow, each
 * through the great link round it (a runner goes through the link too), and the shoulder blade, on
 * the rib arch on the tail's side of the arcade (out of the routes' lines of sight).
 */
export const RINGS: Vec3[] = [167, 138].map(z => {
  const [x, top] = along2(ARM, z);
  return [x, top - 2.5, z];
});
export const HOLD: Vec3 = [30.5, 19.5, WING.root + 7.5];
