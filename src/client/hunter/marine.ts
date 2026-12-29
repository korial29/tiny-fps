import { STRIDE, cross, sub, unit } from '../mesh';
import { HUNTER_TALON_CURL } from '../body/data/glove';
import { clamp } from '../../shared/maths/clamp';
import { ease as fade } from '../gait/maths';
import type { Vec3 } from '../mesh';

import { bodied } from '../skin/pose';
import type { Slices } from '../shape/slices';
import { hands } from '../body/hands';
import type { Grip } from '../body/hands';
import { HUNTER_HAND } from '../body/fingers';
import { KIND } from '../face/features';
import { JOINT as J, JOINTS, rest, solve } from '../rig';
import { Verts } from '../verts';
import { CHEST_THIN, HUNTER_FIST, PIT, PIT_ARM, PIT_BACK, graphite, hide } from './constants';
import {
  ABS,
  ARM_CALM,
  ARM_RINGS,
  BICEP,
  BICEP_H,
  BICEP_Y,
  CAP_FINE,
  DELTOID,
  FOREARM,
  FOREARM_H,
  FOREARM_Y,
  GROOVE,
  HOLLOW,
  GROOVE_FINE,
  HOLLOW_SHADE,
  LEFT_OPEN,
  PEC,
  SHOULDER_LINE,
} from './data/marine';
import { ARM_SPAN } from './data/muscle';
import { hideAt } from './model/hide';
import { onSection } from './model/limb';
import { muscledArms } from './model/muscle';
import { seated } from './seat';

export const bell = (x: number) => Math.exp(-x * x);
/** How far ahead the front of the shoulder stands at `p` (GROOVE), and how much of it is the groove's. */
const shoulderFront = ([x, y, z]: Vec3, arm: number): [number, number] => {
  const { from, to, deep, tuck, wide, front } = GROOVE;
  const ax = Math.abs(x);
  const t = (from[1] - y) / (from[1] - to[1]);
  const s = clamp(t);
  const ahead = fade((-z - 0.02) / 0.05);
  const groove =
    ahead *
    bell((ax - from[0] - (to[0] - from[0]) * s) / wide) *
    fade((t + 0.25) / 0.25) *
    fade((1.35 - t) / 0.35);
  const muscle = ahead * bell((ax - front.x) / front.wide) * bell((y - front.y) / front.high);
  return [
    front.out * muscle * (1 - groove) -
      (deep[0] + (deep[1] - deep[0]) * s + tuck * clamp(4 * arm)) * groove,
    groove,
  ];
};
/** The Hunter's parts by level of detail, his zombie's (talons on his hands) three levels on. */
export const built: Record<string, number[]>[] = [];
/** His zombie's talons not grown yet by level of detail, vertex for vertex his part 'Talons'. */
export const stubs: Partial<Record<number, number[]>> = {};

/** Faces coloured between two pauses. */
const FACES = 800;

// In slices, sculpt the Marine's rest skin, including the shared shoulder and crotch vertices.
// Bone weights distinguish the inside of an arm from the adjacent chest wall.
export function* marineBuild(
  lod: 0 | 1 | 2,
  chestFaces: number[],
  swordArm: number[],
  armFaces: number[],
  spotFaces: [number, number][],
  talon = false,
  /** His zombie's talons, grown and not yet, vertex for vertex: apart from his hands. */
  claws: [number[], number[]] = [[], []],
): Slices<number[]> {
  const base = seated(yield* bodied([0, 1, 3][lod]), [0, 1, 3][lod]);
  yield;
  const points: Vec3[] = [];
  const facing: Vec3[] = [];
  const arm: number[] = [],
    leg: number[] = [];
  const faces: number[][] = [];
  const share = (joint: number, limb: 'arm' | 'leg') =>
    Number(
      limb === 'arm'
        ? (joint >= J.ARM_L && joint <= J.HAND_L) ||
            (joint >= J.ARM_R && joint <= J.HAND_R) ||
            joint >= JOINTS
        : joint >= J.THIGH_L && joint < JOINTS,
    );
  for (let i = 0; i < base.w.length; i++) {
    points.push([base.v[6 * i], base.v[6 * i + 1], base.v[6 * i + 2]]);
    facing.push([base.v[6 * i + 3], base.v[6 * i + 4], base.v[6 * i + 5]]);
    const a = base.j[2 * i],
      b = base.j[2 * i + 1],
      w = base.w[i];
    arm.push((1 - w) * share(a, 'arm') + w * share(b, 'arm'));
    leg.push((1 - w) * share(a, 'leg') + w * share(b, 'leg'));
  }
  const splits = new Map<number, number>();
  /** On the shoulder's cap, cut finer at the middle level. */
  const onCap = ([x, y]: Vec3) =>
    lod === 1 && Math.abs(x) > CAP_FINE.x && y > CAP_FINE.y[0] && y < CAP_FINE.y[1];
  function mid(a: number, b: number) {
    const key = Math.min(a, b) * 1048576 + Math.max(a, b);
    const found = splits.get(key);
    if (found !== undefined) {
      return found;
    }
    const i = points.length;
    const p = points[a].map((v, k) => (v + points[b][k]) / 2) as Vec3;
    const n = unit(facing[a].map((v, k) => v + facing[b][k]) as Vec3);
    if (onCap(p)) {
      // Round, not on the edge it cuts: where the planes its two ends face meet, near enough.
      const rise = [a, b].map(e => {
        const d = sub(points[e], p);
        return facing[e][0] * d[0] + facing[e][1] * d[1] + facing[e][2] * d[2];
      });
      p.forEach((v, k) => (p[k] = v + 0.375 * (rise[0] * facing[a][k] + rise[1] * facing[b][k])));
    }
    points.push(p);
    facing.push(n);
    arm.push((arm[a] + arm[b]) / 2);
    leg.push((leg[a] + leg[b]) / 2);
    splits.set(key, i);
    return i;
  }
  for (let i = 0; i < base.t.length; i += 3) {
    const [a, b, c] = base.t.subarray(i, i + 3);
    if ([a, b, c].some(k => base.g[k] !== KIND.BODY || points[k][1] > 1.558)) {
      continue;
    }
    if (lod === 2) {
      const ab = mid(a, b),
        bc = mid(b, c),
        ca = mid(c, a);
      faces.push([a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]);
    } else {
      faces.push([a, b, c]);
    }
  }

  yield;
  if (lod === 1) {
    // Finer at the front of the shoulder and over its cap: an edge there is cut in two, for both its faces.
    const fine = (a: number, b: number) => {
      const [x, y, z] = [0, 1, 2].map(k => (points[a][k] + points[b][k]) / 2);
      if (onCap([x, y, z])) {
        return true;
      }
      const { x: across, y: up } = GROOVE_FINE;
      const ax = Math.abs(x);
      return z < -0.02 && ax > across[0] && ax < across[1] && y > up[0] && y < up[1];
    };
    for (const face of faces.splice(0)) {
      const cuts = [0, 1, 2].map(k => fine(face[k], face[(k + 1) % 3]));
      const n = cuts.filter(Boolean).length;
      // Turned so that an edge cut alone comes first, an edge left whole last.
      const turn = n === 1 ? cuts.indexOf(true) : n === 2 ? (cuts.indexOf(false) + 1) % 3 : 0;
      const [a, b, c] = [0, 1, 2].map(k => face[(turn + k) % 3]);
      if (!n) {
        faces.push(face);
      } else if (n === 1) {
        const ab = mid(a, b);
        faces.push([a, ab, c], [ab, b, c]);
      } else if (n === 2) {
        const [ab, bc] = [mid(a, b), mid(b, c)];
        faces.push([a, ab, c], [ab, bc, c], [ab, b, bc]);
      } else {
        const [ab, bc, ca] = [mid(a, b), mid(b, c), mid(c, a)];
        faces.push([a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]);
      }
    }
  }

  yield;
  // A ring more where the arm's muscles need it: each face across it cut in two, its edges shared.
  for (const at of lod ? ARM_RINGS : []) {
    const rings = new Map<number, number>();
    const cutAt = (a: number, b: number) => {
      const key = Math.min(a, b) * 1048576 + Math.max(a, b);
      const found = rings.get(key);
      if (found !== undefined) {
        return found;
      }
      const t = (at - points[a][1]) / (points[b][1] - points[a][1]);
      const i = points.length;
      points.push(points[a].map((v, k) => v + (points[b][k] - v) * t) as Vec3);
      arm.push(1);
      leg.push(0);
      rings.set(key, i);
      return i;
    };
    for (const [a, b, c] of faces.splice(0)) {
      const over = [a, b, c].map(k => points[k][1] > at);
      const alone = over.findIndex((o, k) => o !== over[(k + 1) % 3] && o !== over[(k + 2) % 3]);
      if (alone < 0 || [a, b, c].some(k => arm[k] < 1)) {
        faces.push([a, b, c]);
        continue;
      }
      const [p, q, r] = [0, 1, 2].map(k => [a, b, c][(alone + k) % 3]);
      const [pq, pr] = [cutAt(p, q), cutAt(p, r)];
      faces.push([p, pq, pr], [pq, q, r], [pq, r, pr]);
    }
  }

  if (lod === 2) {
    // Add intermediate samples for the shallow relief across the Marine's broad torso rings.
    const coarse = faces.splice(0);
    for (const [a, b, c] of coarse) {
      if ([a, b, c].every(k => points[k][1] > 1.02 && points[k][1] < 1.52 && arm[k] < 0.5)) {
        const ab = mid(a, b),
          bc = mid(b, c),
          ca = mid(c, a);
        faces.push([a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]);
      } else {
        faces.push([a, b, c]);
      }
    }
  }
  function shape([x, y, z]: Vec3, armWeight: number, legWeight: number): Vec3 {
    // Fade into the shared shoulder ring before the sleeve joins the trunk.
    armWeight *= clamp((1.41 - y) / 0.105);
    const ax = Math.abs(x),
      sign = Math.sign(x),
      torso = 1 - armWeight - legWeight;
    const chest = bell((y - 1.405) / 0.15);
    // The upper arm's swell and the forearm's.
    const armMass =
      BICEP * bell((y - BICEP_Y) / BICEP_H) + FOREARM * bell((y - FOREARM_Y) / FOREARM_H);
    const legMass = 0.26 * bell((y - 0.745) / 0.15) + 0.22 * bell((y - 0.35) / 0.095);
    const shoulder = 0.036 + 0.17 * Math.max(0, 1.45 - y) - 0.024 * bell((y - 1.37) / 0.14);
    const armX = 0.205;
    const deltoid = bell((y - DELTOID.y) / DELTOID.high) * bell((ax - 0.222) / 0.057);
    // Fill the lower rib cage and waist progressively; the shoulder cap tapers separately.
    // Under the armpit the flank draws in, so the arm stands clear of it up to the shoulder.
    const ribWidth =
      1.09 +
      0.13 * chest +
      0.11 * bell((y - 1.178) / 0.16) -
      (PIT - PIT_BACK * clamp(z / 0.05)) * bell((y - 1.352) / 0.075);
    const hollow =
      HOLLOW.deep * bell((y - HOLLOW.y) / HOLLOW.high) * bell((z - HOLLOW.back) / HOLLOW.z);
    const wide =
      (ax * ribWidth - hollow) * torso +
      DELTOID.out * deltoid +
      // The inside of the upper arm is flatter than its outside: it does not sink into the chest.
      (armX +
        shoulder +
        (ax - armX) *
          (1.18 +
            armMass -
            (ax < armX ? (1.18 + armMass - PIT_ARM) * clamp((y - 1.2) / 0.1) : 0))) *
        armWeight +
      (0.125 + (ax - 0.1) * (1.1 + legMass)) * legWeight;
    let depth = z * (1.18 - CHEST_THIN * chest * torso + armMass * armWeight + legMass * legWeight);
    depth += z * DELTOID.deep * deltoid;
    const front = clamp(-z / 0.074);
    // Broad paired pecs narrowing into the sternum, then three shorter abdominal pairs.
    const pec =
      PEC.under * bell(((ax - 0.09) / 0.086) ** 2) * bell((y - PEC.y - 0.12 * ax) / 0.096);
    // The oblique slips fan up from the central abdominal tendon.
    let abs = 0;
    for (const height of ABS) {
      const rise = 0.56 * ax + 1.9 * ax * ax;
      abs += 0.023 * bell((y - height - rise) / 0.031) * bell((ax - 0.073) / 0.075);
    }
    const oblique = 0.013 * bell((ax - 0.123) / 0.032) * bell((y - 1.2 - 0.32 * ax) / 0.12);
    depth -= torso * front * (pec + abs + oblique);
    depth +=
      torso *
      Math.max(0, Math.min(1, z / 0.085)) *
      0.042 *
      bell((ax - 0.083) / 0.056) *
      bell((y - 1.37) / 0.14);
    depth -=
      front *
      (armWeight * (0.043 * bell((y - 1.307) / 0.071) + 0.021 * bell((y - 1.098) / 0.08)) +
        legWeight *
          (0.047 * bell((ax - 0.12 - 0.2 * (y - 0.72)) / 0.041) * bell((y - 0.726) / 0.133) +
            0.028 * bell((ax - 0.067) / 0.029) * bell((y - 0.59) / 0.065)));
    const reach = Math.max(0, 1.46 - y) * armWeight;
    depth += armWeight * Math.max(0, z / 0.07) * 0.036 * bell((y - 1.336) / 0.098);
    const stance = 0.042 * clamp((0.955 - y) / 0.51) * legWeight;
    const line = SHOULDER_LINE;
    const level =
      -line.sink * fade((y - line.from) / 0.04) * bell((ax - line.sinkAt) / line.sinkWide);
    return [
      sign * (wide + stance + 0.073 * reach),
      y - 0.115 * reach + 0.009 * deltoid + level,
      depth,
    ];
  }
  yield;
  const vertices = points.map((p, i) => shape(p, arm[i], leg[i]));
  yield;
  // Both Marine rings at the armpit share a height. Fit the front of their
  // junction to the same chest surface, with a rounded belly and a shallow sternum.
  const pecSurface = (x: number, y: number) => {
    const ax = Math.sqrt(x * x + 0.0004);
    const ribs = (0.172 - 0.2 * CHEST_THIN) * Math.sqrt(Math.max(0.02, 1 - (x / 0.365) ** 2));
    const belly =
      PEC.out * bell((ax - PEC.x) / PEC.wide) * bell((y - PEC.y - 0.12 * ax) / PEC.high);
    const sternum = 0.004 * bell(x / 0.04) * bell((y - 1.4) / 0.097);
    return -ribs - belly + sternum + 0.023 * ((y - 1.398) / 0.143) ** 2;
  };
  const influence = vertices.map(
    ([x, y, z]) =>
      fade((y - 1.246) / 0.075) *
      fade((1.526 - y) / 0.07) *
      fade((0.324 - Math.abs(x)) / 0.074) *
      fade((-z - 0.036) / 0.052),
  );
  vertices.forEach((p, i) => {
    if (influence[i]) {
      p[2] += (pecSurface(p[0], p[1]) - p[2]) * influence[i];
    }
  });
  /** How much of the hide's light is left at each point, between the muscles. */
  const shade = vertices.map(() => 1);
  /** How much fainter its dark patches are. */
  const calm = vertices.map((_, i) => ARM_CALM * arm[i] * fade((1.43 - points[i][1]) / 0.08));
  vertices.forEach((p, i) => {
    const [at, k] = onSection(p, arm[i]);
    const [out, groove] = shoulderFront(at, arm[i]);
    // The arm's inside, at its top, up into the armpit.
    const inside = fade((0.265 - Math.abs(at[0])) / 0.04) * fade((arm[i] - 0.6) / 0.4);
    const up = HOLLOW.lift * inside * bell(Math.max(0, HOLLOW.y - at[1]) / HOLLOW.under);
    vertices[i] = [at[0], at[1] + up, at[2] - out];
    influence[i] *= (1 - k) * (1 - groove);
    shade[i] = 1 - HOLLOW_SHADE.chest * groove;
  });
  yield;
  if (lod) {
    // His own upper arms in place of the marine's, whose few sides showed as corners.
    const [high, low] = [ARM_SPAN[0] + 1e-6, ARM_SPAN[1] - 1e-6];
    const gone: number[][] = [];
    for (const face of faces.splice(0)) {
      const his = face.every(k => arm[k] > 0.5 && points[k][1] < high && points[k][1] > low);
      (his ? gone : faces).push(face);
    }
    const add = (p: Vec3, side: number, t: number, relief: number) => {
      // Its height on the marine's skin, which tells the hide and the kit where it is.
      points.push([side * 0.25, high - (high - low) * clamp((t - 0.1) / 1.05), 0]);
      arm.push(1);
      leg.push(0);
      influence.push(0);
      calm.push(ARM_CALM);
      shade.push(1 + (relief < 0 ? HOLLOW_SHADE.arm : HOLLOW_SHADE.crest) * relief);
      return vertices.push(p) - 1;
    };
    muscledArms(lod, gone, vertices, add, (a, b, c) => faces.push([a, b, c]));
  }
  yield;
  const normals: Vec3[] = points.map(() => [0, 0, 0]);
  for (const [a, b, c] of faces) {
    const u = sub(vertices[b], vertices[a]),
      v = sub(vertices[c], vertices[a]);
    const n = cross(u, v);
    // The armpit's fold lies under itself before him: turned to the light, its under side shone.
    if (n[2] > 0 && [a, b, c].every(k => vertices[k][2] < -0.08 && vertices[k][1] > 1.33)) {
      n.forEach((x, k) => (n[k] = -x));
    }
    for (const k of [a, b, c]) {
      for (let d = 0; d < 3; d++) {
        normals[k][d] += n[d];
      }
    }
  }
  yield;
  const smooth = normals.map((n, i) => {
      const w = influence[i],
        original = unit(n);
      if (!w) {
        return original;
      }
      const [x, y] = vertices[i],
        h = 0.0001;
      const surfaceNormal = unit([
        pecSurface(x + h, y) - pecSurface(x - h, y),
        pecSurface(x, y + h) - pecSurface(x, y - h),
        -2 * h,
      ]);
      return unit(original.map((v, k) => v + (surfaceNormal[k] - v) * w) as Vec3);
    }),
    result: number[] = [];
  // The clavicles rise outwards from the sternum, then flatten at the acromion.
  // Move the skin in depth and transform its normals with the same displacement.
  function collarDepth(x: number, y: number, z: number) {
    const ax = Math.abs(x);
    const span = fade((ax - 0.007) / 0.03) * fade((0.279 - ax) / 0.067);
    const line =
      1.485 + 0.025 * Math.sin(Math.PI * Math.min(1, ax / 0.25)) + 0.011 * Math.min(1, ax / 0.25);
    const ridge = 0.02 * bell((y - line) / 0.013);
    const hollow = 0.006 * bell((y - line - 0.019) / 0.019);
    return span * fade((-z - 0.03) / 0.06) * (hollow - ridge);
  }
  vertices.forEach((p, i) => {
    const [x, y, z] = p;
    if (y < 1.44 || y > 1.555 || z >= -0.03 || Math.abs(x) >= 0.279) {
      return;
    }
    const h = 0.0001;
    const dx = (collarDepth(x + h, y, z) - collarDepth(x - h, y, z)) / (2 * h);
    const dy = (collarDepth(x, y + h, z) - collarDepth(x, y - h, z)) / (2 * h);
    const dz = (collarDepth(x, y, z + h) - collarDepth(x, y, z - h)) / (2 * h);
    const [nx, ny, nz] = smooth[i];
    const depthNormal = nz / (1 + dz);
    smooth[i] = unit([nx - depthNormal * dx, ny - depthNormal * dy, depthNormal]);
    p[2] += collarDepth(x, y, z);
  });
  for (const [f, face] of faces.entries()) {
    if (f % FACES == 0) {
      yield;
    }
    if (face.every(k => points[k][0] > 0 && arm[k] > 0.3 && points[k][1] <= 1.361)) {
      swordArm.push(result.length);
    }
    if (face.every(k => arm[k] < 0.5) && face.some(k => points[k][1] > 0.98)) {
      chestFaces.push(result.length);
    } else if (face.some(k => arm[k] >= 0.5) && face.every(k => points[k][1] > 0.9)) {
      armFaces.push(result.length);
    }
    // The faces that take the hide's round spots, and how thickly: the trunk, the arms down to
    // the bracers and the legs down to the greaves.
    const spotted =
      face.every(k => points[k][1] > (arm[k] >= 0.5 ? 0.9 : 0.45)) &&
      spotFaces.push([result.length, 0]);
    for (const k of face) {
      const y = points[k][1];
      const tint = y < 0.145 ? graphite : hide;
      const coverage =
        tint === hide ? Math.min(1, Math.max(0, (y - 0.15) / 0.07) + arm[k] + leg[k]) : 0;
      const [lit, thick] = hideAt(vertices[k], smooth[k][2], arm[k], leg[k], calm[k]);
      const warm = lit.map(c => c * shade[k]);
      if (spotted) {
        spotFaces[spotted - 1][1] += thick / 3;
      }
      const wristBlend = arm[k] * fade((1.015 - y) / 0.09);
      result.push(
        ...vertices[k],
        ...smooth[k],
        (1 - wristBlend) * (tint[0] + coverage * (warm[0] - tint[0])) + wristBlend * HUNTER_HAND[0],
        (1 - wristBlend) * (tint[1] + coverage * (warm[1] - tint[1])) + wristBlend * HUNTER_HAND[1],
        -1,
        (1 - wristBlend) * (tint[2] + coverage * (warm[2] - tint[2])) + wristBlend * HUNTER_HAND[2],
      );
    }
  }
  yield;
  if (lod) {
    // Use the same buffer type as the hands drawn every frame.
    const skeleton = solve(rest());
    const add = (into: number[], grip: Grip) => {
      const fingers = new Verts();
      hands(
        fingers,
        skeleton,
        0,
        // The left hand half open, the right one a fist round the claw's grip (the user, 2026-11-24);
        // his zombie's both open, clawing.
        talon ? [HUNTER_TALON_CURL, HUNTER_TALON_CURL] : [LEFT_OPEN, HUNTER_FIST],
        HUNTER_HAND,
        HUNTER_HAND,
        grip,
        lod === 1,
      );
      const v = fingers.a;
      for (let i = 0; i < fingers.length; i += STRIDE) {
        if (into === result && i % (3 * STRIDE) === 0 && v[i] > 0) {
          swordArm.push(result.length);
        }
        const wrist = skeleton.pos[v[i] < 0 ? J.HAND_L : J.HAND_R];
        const reach = fade((wrist[1] - v[i + 1]) / 0.09);
        const p = shape(
          [
            wrist[0] + (v[i] - wrist[0]) * (1 + 0.24 * reach),
            wrist[1] + (v[i + 1] - wrist[1]) * (1 + 0.18 * reach),
            wrist[2] + (v[i + 2] - wrist[2]) * (1 + 0.2 * reach),
          ],
          1,
          0,
        );
        into.push(...p, ...v.subarray(i + 3, i + STRIDE));
      }
    };
    if (talon) {
      // His zombie's talons out of his hide, as a zombie man's out of his fingers.
      add(result, { claws: 'hide-talon', part: 'hand' });
      claws.forEach((into, i) => add(into, { claws: 'hide-talon', part: 'claws', talon: 1 - i }));
    } else {
      add(result, { claws: 'short' });
    }
  }
  return result;
}
