import { STRIDE, add, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { guides } from '../../shared/gun/aim';
import type { PlayerState } from '../../shared/types';

import { JOINT as J, JOINTS, PARENT, axis, rest, solve, turn } from '../rig';
import { room } from '../verts';
import type { Out } from '../verts';
import { CANNON_HINGE, CANNON_SWING, STRIP, stature } from './constants';
import { PAINTED, runTo } from './paint';
import type { Run } from './paint';
import { HUNTER_REST } from './rest';
import { bladesAt } from '../katana/wrist';
import { hairOf } from './hair';
import type { Hair } from './hair';
import { hingeOf, thighsOf } from './strip';
import type { HunterStrip, Thighs } from './strip';
import { CAP_BEND, PIT_BEND } from './data/animation';
import { ease as fade } from '../shape/ease';
import { kit } from '../classes/kit';
import { kept, whole } from '../shape/slices';
import type { Slices } from '../shape/slices';

/** The shoulder cannon's fold `k`, moved toward out (`out`) or stowed by `dt` seconds. */
export const unfold = (k: number, out: boolean, dt: number): number =>
  Math.min(1, Math.max(0, k + ((out ? 1 : -1) * dt) / CANNON_SWING));
/**
 * The Hunter as his arms are posed: with the shoulder cannon or the wrist laser in use his hands
 * hold nothing, so he is drawn as with no weapon in hand (not the rail gun's hold, the shotgun's, nor
 * the harpoon's).
 */
export const handsFree = <P extends Pick<PlayerState, 'railed' | 'flaked' | 'ammo' | 'zapping'>>(
  p: P,
): P => (guides(p) ? { ...p, railed: false, flaked: false, ammo: -1, zapping: false } : p);
/** How far along its swing a cannon folded out by `k` is: a smooth start and stop. */
export const folded = (k: number): number => k * k * (3 - 2 * k);

/** Where each bone of HUNTER_REST ends: its first child (the spine, the neck), or a stub past a leaf. */
export const boneEnd = (j: number): Vec3 => {
  const tip: Record<number, Vec3> = {
    [J.HEAD]: [0, 0.25, 0],
    [J.HAND_L]: [-0.02, -0.2, 0],
    [J.HAND_R]: [0.02, -0.2, 0],
    [J.TOE_L]: [0, 0, -0.08],
    [J.TOE_R]: [0, 0, -0.08],
  };
  const r = HUNTER_REST[j];
  return tip[j] ? (r.map((v, k) => v + tip[j][k]) as Vec3) : HUNTER_REST[PARENT.indexOf(j)];
};

export const toBone = (p: Vec3, j: number) => {
  const a = HUNTER_REST[j],
    b = boneEnd(j);
  const d = sub(b, a),
    e = sub(p, a);
  const t = Math.min(
    1,
    Math.max(0, (e[0] * d[0] + e[1] * d[1] + e[2] * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2)),
  );
  return Math.hypot(e[0] - t * d[0], e[1] - t * d[1], e[2] - t * d[2]);
};

export const LEGS = [
  [J.THIGH_L, J.SHIN_L, J.FOOT_L, J.TOE_L],
  [J.THIGH_R, J.SHIN_R, J.FOOT_R, J.TOE_R],
];
export const HEAD_PARTS =
  /^(Bare |Mask lining|Jaw lining|Dreads|Cranial shell|Visor grille|Mandible shell|Swept temple rail|Temple optics|Rangefinder)/;
export const TRUNK_PARTS = new Set([
  'Harpoon harness',
  'Laser saddle',
  'Laser mount',
  'Laser knuckle',
  'Shoulder laser',
  'Harpoon',
  'Rib guard',
  'Necklace',
  'Nape cord',
]);
// The skin leaves the collarbones out, the chest carrying the shoulder (BENDS), and the neck and
// head: the neck's stump stays on the chest inside the mask's lining, which turns over it.
export const ALL = Array.from({ length: JOINTS }, (_, j) => j).filter(
  j => ![J.CLAVICLE_L, J.CLAVICLE_R, J.NECK, J.HEAD].includes(j as never),
);
export const ARMS: number[] = [J.ARM_L, J.FOREARM_L, J.HAND_L, J.ARM_R, J.FOREARM_R, J.HAND_R];
export const TRUNK = ALL.filter(j => !ARMS.includes(j));

/** The joints a part's triangles may follow (the nearest bone wins), by the part's name. */
export const followed = (name: string, [x, y]: Vec3): number[] => {
  if (HEAD_PARTS.test(name)) {
    return [J.HEAD];
  }
  if (name.startsWith('Belt') || name === 'Flying disc') {
    return [J.PELVIS];
  }
  if (TRUNK_PARTS.has(name)) {
    return [J.CHEST];
  }
  if (name === 'Shoulder plates') {
    // The bones of the skin they are fitted to (BENDY): on the collarbone alone, the lifted arm's
    // skin came through them and left the shoulder bare (the user, 2026-11-30).
    return [J.CHEST, x < 0 ? J.ARM_L : J.ARM_R];
  }
  if (name === 'Blade cuff' || name === 'Wrist blade') {
    return [J.FOREARM_R];
  }
  if (name === 'Talons') {
    return [x < 0 ? J.HAND_L : J.HAND_R];
  }
  if (name === 'Left bracer') {
    return [J.FOREARM_L];
  }
  const leg = / (-?1)$/.exec(name);
  if (leg) {
    const bones = LEGS[+(leg[1] === '1')];
    // The knee cap stays whole: the shin's, turned about the knee (kneeCap()).
    return name.startsWith('Patella') ? [bones[1]] : bones;
  }
  // The arms hang against the flanks: the trunk's skin is never theirs.
  // Beside the ribs the flank is narrower, and the biceps' inside comes nearer.
  return Math.abs(x) < (y > PIT_BEND.ribs ? PIT_BEND.flank : 0.25) && y < 1.5 ? TRUNK : ALL;
};

/** A rigid Hunter piece: the vertices that follow `joint`, in that joint's rest frame. */
export interface HunterPiece {
  joint: number;
  /** Too fine for a shadow (the temple optics and the rangefinder). */
  thin: boolean;
  /** The harpoon on his back, left out while it is in his hand. */
  harpoon: boolean;
  /** The shoulder cannon, from its hinge (CANNON_HINGE) rather than the joint: it folds about it. */
  cannon: boolean;
  /** The disc on his hip, left out while it is in his hand. */
  disc: boolean;
  /** The two wrist blades out of their housing, drawn slid in while the wrist laser is chosen (slideBlades()). */
  blades?: boolean;
  /** A strip under the belt, from its hinge rather than the joint (stripSwing()). */
  strip?: HunterStrip;
  /** A knee cap, on the shin's joint but turned between it and the thigh (kneeCap()). */
  knee?: boolean;
  /** Its vertices in the player's colour in deathmatch (paint.ts). */
  painted?: Run;
  /** His zombie's (hunter()'s `talon`): its own mesh in the store. */
  talon?: boolean;
  /** Of his armour (GILT): the one part of a champion drawn in gold (Draw.g). */
  gilt?: boolean;
  /** The talons of one hand: their vertices not grown yet, as `vertices` are grown (survival/rise/). */
  stub?: number[];
  vertices: number[];
}

/**
 * The triangles around a bending joint, blended between the parent bone `a` and the child `b`
 * (`w`: each vertex's share of `b`) so the knee, ankle, hip and elbow do not open as they bend.
 * Vertices in model space at rest.
 */
export interface HunterBand {
  a: number;
  b: number;
  vertices: Float32Array;
  w: Float32Array;
  /** As a piece's. */
  painted?: Run;
  /** As a piece's: its armour's triangles, apart from the suit's across the same bend. */
  gilt?: boolean;
}

/** The Hunter's rigid pieces and, near, his blended joint bands. */
export interface HunterRig {
  pieces: HunterPiece[];
  bands: HunterBand[];
  /** The strips under his belt and the thighs they lie on (stripTurns()); far, they are rigid. */
  skirt?: { strips: HunterStrip[]; thighs: Thighs };
  /** What of the head moves on it: the dreadlocks (hair.ts), and the bare head's eyes open and shut, in the head's frame. */
  life?: { hair?: Hair; eyes?: number[]; shut?: number[] };
}

/**
 * The bending joints: parent, child, whether the band runs along the child's bone (the hip,
 * whose parent bone points up the spine), the band's centre past the joint along that bone and
 * its half width, and for the shoulder the height under which the sleeve (out of the trunk) is wholly the arm's. The ankle's centre is up the shin, so the whole boot stays on the foot.
 */
export type Bend = [number, number, boolean, number, number, number?];
export const BENDS: Bend[] = (
  [
    // The trunk twists and bends along the spine.
    [J.PELVIS, J.SPINE, false, 0, 0.1],
    [J.SPINE, J.CHEST, false, 0, 0.1],
  ] as Bend[]
).concat(
  [-1, 1].flatMap(side => {
    const [arm, fore, thigh, shin, foot, toe] =
      side < 0
        ? [J.ARM_L, J.FOREARM_L, J.THIGH_L, J.SHIN_L, J.FOOT_L, J.TOE_L]
        : [J.ARM_R, J.FOREARM_R, J.THIGH_R, J.SHIN_R, J.FOOT_R, J.TOE_R];
    return [
      // Across the shoulder ring, from the chest (the collarbone shrugs with the stride and
      // would tear the flank); below the armpit the sleeve is all arm.
      [J.CHEST, arm, false, 0, 0.07, 1.45],
      [J.PELVIS, thigh, true, 0, 0.08],
      [thigh, shin, false, 0, 0.07],
      [shin, foot, false, -0.12, 0.06],
      // The boot bends at the ball of the foot, its lames with it.
      [foot, toe, false, 0, 0.05],
      [arm, fore, false, 0, 0.06],
    ] as Bend[];
  }),
);

/** The child's share of a vertex at `p` across the bend `k` of BENDS. */
export const shareOf = (p: Vec3, k: number) => {
  const [a, b, child, centre, half, armpit = -Infinity] = BENDS[k];
  if (p[1] < armpit && Math.abs(p[0]) > 0.25) {
    return 1;
  }
  // The arm's inside, clear of the flank, goes over to the arm by degrees down from the armpit.
  const pit = PIT_BEND.y + PIT_BEND.lift * fade((PIT_BEND.near - Math.abs(p[0])) / 0.04);
  const inside =
    armpit > 0
      ? fade((Math.abs(p[0]) - PIT_BEND.x) / PIT_BEND.wide) * fade((pit - p[1]) / PIT_BEND.high)
      : 0;
  const [from, to] = child ? [b, PARENT.indexOf(b)] : [a, b];
  const u = unit(sub(HUNTER_REST[to], HUNTER_REST[from]));
  const d = sub(p, HUNTER_REST[b]);
  // Over the joint the cap of the shoulder is the chest's, the deltoid under it shared.
  const cap = armpit > 0 ? CAP_BEND * Math.max(0, d[1]) : 0;
  const t = Math.min(
    1,
    Math.max(0, (d[0] * u[0] + d[1] * u[1] + d[2] * u[2] - centre - cap + half) / (2 * half)),
  );
  return Math.max(inside, t * t * (3 - 2 * t));
};

/** Whether a part's skin bends at its joints: the anatomy and the soft leg kit, not the knee cap. */
export const BENDY =
  /^(Marine anatomy|Right arm|Spots|Chest net|Arm net|Yoke|Shoulder plates|Thigh net|Leg straps|Shin plates|Shin seams|Ankle cuff|Boot lames|Boot side)/;
/**
 * His armour and helmet (the user, 2026-12-19: a champion's "pièces d'armure et casque" alone in
 * gold): the plates, the bracers, the mask; his suit, skin, nets, belt, boots and weapons are not.
 */
export const GILT =
  /^(Rib guard|Shoulder plates|Shin plates|Shin seams|Patella|Blade cuff|Left bracer|Cranial shell|Visor grille|Mandible shell|Swept temple rail|Temple optics|Rangefinder)/;
/** The rigs without the helmet come after all the others in `rigs`: 6 a set of pieces, 16 sets. */
const BARE_RIGS = 6 * 17;
/**
 * His parts at `lod` with his bare head (model/bare.ts) for the helmet, its lining and the
 * dreadlocks, which it roots in his skull, and the bust under his neck (model/bust.ts).
 */
export const unmasked = (lod: 0 | 1 | 2, talon = false): Record<string, number[]> =>
  whole(unmasking(lod, talon));
/** unmasked(), in slices. */
function* unmasking(lod: 0 | 1 | 2, talon = false): Slices<Record<string, number[]>> {
  const parts = yield* kit.hunter.hunting(lod, talon);
  yield;
  const head = kit.hunter.bareHead(lod);
  yield;
  return {
    ...Object.fromEntries(Object.entries(parts).filter(([name]) => !HEAD_PARTS.test(name))),
    ...kit.hunter.bust(parts, head['Bare neck'], lod),
    ...head,
  };
}
/** The bare neck's two bands (HunterBand), so it twists from the chest to the head without a seam. */
const NECK_BONES = [
  [J.CHEST, J.NECK],
  [J.NECK, J.HEAD],
];
/** The thighs under his strips: the same in every rig. */
let thighs: Thighs | undefined;
/** His thighs' skin (thighsOf()), each point's share of its thigh as his own hips' band has it (BENDS). */
const hips = (parts: Record<string, number[]>) => {
  const bend = [J.THIGH_L, J.THIGH_R].map(hip => BENDS.findIndex(([, b]) => b === hip));
  return thighsOf(parts['Marine anatomy'], (p, side) => shareOf(p, bend[+(side > 0)]));
};
/** The rigs by level of detail, his zombie's three levels on. */
export const rigs: HunterRig[] = [];

/**
 * The Hunter cut into rigid pieces, one per joint (and shadow flag, and the stowed harpoon), so the runner's animated
 * skeleton can carry him: each triangle goes to the nearest bone its part may follow. Above the
 * far level, the triangles across a bend go to a blended band instead (BENDS).
 * `skip` leaves out parts (the far level's dreadlocks and grille); `talon`, his zombie's (hunter()).
 */
export const hunterRig = (...of: Rigged): HunterRig => rigs[rigAt(of)] ?? whole(rigging(...of));
/** hunterRig(), in slices: some 300 ms near. */
export const rigging = (...of: Rigged): Slices<HunterRig> =>
  kept(rigs, rigAt(of), () => rigged(...of));

/** Which rig: a level, the parts left out, his zombie's, the armour's pieces he has, and without his helmet. */
type Rigged = [
  lod: 0 | 1 | 2,
  skip?: (name: string) => boolean,
  talon?: boolean,
  /** The armour pieces `skip` leaves him (COVER, armor/rank/): another rig per set, all by default. */
  cover?: number,
  /** Without his helmet: his own head in its place (model/face.ts), another rig again. */
  bare?: boolean,
];
const rigAt = ([lod, , talon = false, cover = 15, bare = false]: Rigged) =>
  lod + 3 * +talon + (cover == 15 ? 0 : 6 * (cover + 1)) + (bare ? BARE_RIGS : 0);
/** Triangles sorted between two pauses. */
const SLICE = 400;

function* rigged(
  ...[lod, skip = () => false, talon = false, , bare = false]: Rigged
): Slices<HunterRig> {
  const pieces = new Map<number, HunterPiece>();
  let life: HunterRig['life'];
  const nape = NECK_BONES.map(() => ({ vertices: [] as number[], w: [] as number[] }));
  // Two bands a bend, the suit's and the armour's (GILT): the same triangles, gilt apart.
  const bands = [...BENDS, ...BENDS].map(() => ({
    vertices: [] as number[],
    w: [] as number[],
    painted: undefined as Run | undefined,
  }));
  const parts = bare ? yield* unmasking(lod, talon) : yield* kit.hunter.hunting(lod, talon);
  yield;
  if (bare) {
    const onHead = (v: number[]) =>
      v.map((x, i) => (i % STRIDE < 3 ? x - HUNTER_REST[J.HEAD][i % STRIDE] : x));
    life = {
      ...(!skip('Dreads1') && { hair: yield* hairOf(lod, parts) }),
      eyes: onHead(parts['Bare eyes']),
      shut: onHead(kit.hunter.bareLife(lod).shut),
    };
  }
  if (!bare && lod && !skip('Dreads1')) {
    // The helmet's own hang and lie on his shoulders; far they are left out, or rigid on the head.
    life = { hair: yield* hairOf(lod, parts, true) };
  }
  let sorted = 0;
  for (const [name, v] of Object.entries(parts)) {
    if (skip(name) || name === 'Bare eyes' || (life?.hair && name.startsWith('Dreads'))) {
      continue;
    }
    const stub = name === 'Talons' ? kit.hunter.stubs[lod] : undefined;
    const thin = name.startsWith('Temple') || name === 'Rangefinder';
    const gilt = GILT.test(name);
    const bendy = lod > 0 && BENDY.test(name);
    const steel = name === 'Wrist blade' ? bladesAt(lod) : Infinity;
    // Far, the strips are one with the belt, rigid on the pelvis.
    const strip =
      lod > 0 && name.startsWith(STRIP) ? hingeOf(+name.slice(STRIP.length), v) : undefined;
    if (name === 'Bare neck') {
      for (let i = 0; i < v.length; i += 3 * STRIDE) {
        // The lower band up to the row where the upper starts (NECK_TURN).
        const ys = [1, 1 + STRIDE, 1 + 2 * STRIDE].map(k => v[i + k]);
        const k = +(kit.hunter.neckShare((ys[0] + ys[1] + ys[2]) / 3, 0) === 1);
        nape[k].vertices.push(...v.slice(i, i + 3 * STRIDE));
        nape[k].w.push(...ys.map(y => kit.hunter.neckShare(y, k)));
      }
      continue;
    }
    for (let i = 0; i < v.length; i += 3 * STRIDE) {
      if (++sorted % SLICE == 0) {
        yield;
      }
      const corners = [0, 1, 2].map(
        k => [v[i + k * STRIDE], v[i + k * STRIDE + 1], v[i + k * STRIDE + 2]] as Vec3,
      );
      // A spot goes whole, by the corner its four triangles share: split, it would open as the
      // bones part.
      const c: Vec3 =
        name === 'Spots'
          ? corners[0]
          : ([0, 1, 2].map(k => (corners[0][k] + corners[1][k] + corners[2][k]) / 3) as Vec3);
      const allowed = followed(name, c);
      let joint = -1,
        best = Infinity;
      for (const j of allowed) {
        // The boot under the ankle stays on the foot, however far the bent shin's end is.
        if (
          (j == J.SHIN_L || j == J.SHIN_R) &&
          Math.min(corners[0][1], corners[1][1], corners[2][1]) < HUNTER_REST[j + 1][1] + 0.06
        ) {
          continue;
        }
        const d = toBone(c, j);
        if (d < best) {
          [joint, best] = [j, d];
        }
      }
      if (bendy) {
        let band = -1;
        for (let e = 0; e < BENDS.length && band < 0; e++) {
          const [a, b] = BENDS[e];
          if (
            (joint != a && joint != b) ||
            !allowed.includes(a) ||
            !allowed.includes(b) ||
            (HUNTER_REST[b][0] != 0 && Math.sign(c[0]) != Math.sign(HUNTER_REST[b][0]))
          ) {
            continue;
          }
          const ws = corners.map(p => shareOf(name === 'Spots' ? c : p, e));
          if (ws.some(w => w > 0 && w < 1) || ws.some(w => w != ws[0])) {
            band = e;
          } else {
            // Wholly on one side of the bend: that bone's, so its corners meet the band's.
            joint = ws[0] ? b : a;
          }
        }
        if (band >= 0) {
          const e = band;
          band += gilt ? BENDS.length : 0;
          if (PAINTED.has(name)) {
            bands[band].painted = runTo(bands[band].painted, bands[band].w.length);
          }
          for (let n = 0; n < 3; n++) {
            bands[band].vertices.push(...v.slice(i + n * STRIDE, i + (n + 1) * STRIDE));
            // A spot turns whole, by the share of the skin it lies on.
            bands[band].w.push(shareOf(name === 'Spots' ? c : corners[n], e));
          }
          continue;
        }
      }
      const harpoon = name === 'Harpoon';
      const cannon = name === 'Shoulder laser';
      const disc = name === 'Flying disc';
      const knee = name.startsWith('Patella');
      const blades = i >= steel;
      const key =
        joint * 16 +
        +thin +
        2 * +harpoon +
        4 * +cannon +
        8 * +disc +
        (strip ? 1000 * (strip.i + 1) : 0) +
        (stub ? 1e5 : 0) +
        (gilt ? 1e6 : 0) +
        (knee ? 2e6 : 0) +
        (blades ? 4e6 : 0);
      let piece = pieces.get(key);
      if (!piece) {
        pieces.set(
          key,
          (piece = {
            joint,
            thin,
            harpoon,
            cannon,
            disc,
            strip,
            ...(gilt && { gilt }),
            ...(knee && { knee }),
            ...(blades && { blades }),
            vertices: [],
            ...(stub && { stub: [] }),
          }),
        );
      }
      const o = cannon
        ? CANNON_HINGE
        : strip
          ? add(strip.at, HUNTER_REST[J.PELVIS])
          : HUNTER_REST[joint];
      if (PAINTED.has(name)) {
        piece.painted = runTo(piece.painted, piece.vertices.length / STRIDE);
      }
      for (let k = i; k < i + 3 * STRIDE; k += STRIDE) {
        piece.vertices.push(
          v[k] - o[0],
          v[k + 1] - o[1],
          v[k + 2] - o[2],
          ...v.slice(k + 3, k + STRIDE),
        );
        if (stub) {
          piece.stub!.push(
            stub[k] - o[0],
            stub[k + 1] - o[1],
            stub[k + 2] - o[2],
            ...v.slice(k + 3, k + STRIDE),
          );
        }
      }
    }
  }
  const strips = [...pieces.values()].flatMap(piece => piece.strip ?? []);
  yield;
  return {
    ...(life && { life }),
    ...(strips.length > 0 && { skirt: { strips, thighs: (thighs ??= hips(parts)) } }),
    pieces: [...pieces.keys()]
      .sort((a, b) => a - b)
      .map(k => Object.assign(pieces.get(k)!, talon ? { talon } : {})),
    bands: bands
      .map((band, k) => ({
        a: BENDS[k % BENDS.length][0],
        b: BENDS[k % BENDS.length][1],
        vertices: Float32Array.from(band.vertices),
        w: Float32Array.from(band.w),
        painted: band.painted,
        ...(k >= BENDS.length && { gilt: true }),
      }))
      .concat(
        nape.map((band, k) => ({
          a: NECK_BONES[k][0],
          b: NECK_BONES[k][1],
          vertices: Float32Array.from(band.vertices),
          w: Float32Array.from(band.w),
          painted: undefined,
        })),
      )
      .filter(band => band.w.length > 0),
  };
}

/**
 * Where the Hunter's joints stand in the posed runner `pos`/`rot` (solve()): his own bones
 * (HUNTER_REST) turned as the runner's, from a pelvis that moves as the runner's scaled to his
 * stature. `at` is the runner's feet and `yaw` his heading.
 */
export const hunterPose = (
  pos: Vec3[],
  rot: [number, number, number, number][],
  at: Vec3,
  yaw: number,
  out: Vec3[] = [],
): Vec3[] => {
  const bind = HUNTER_BIND;
  const off = turn(
    axis([0, 1, 0], yaw),
    sub(HUNTER_REST[J.PELVIS], bind.map(v => v * stature) as Vec3),
  );
  out[J.PELVIS] = [0, 1, 2].map(k => at[k] + stature * (pos[J.PELVIS][k] - at[k]) + off[k]) as Vec3;
  for (let j = 1; j < JOINTS; j++) {
    const p = PARENT[j];
    const [qx, qy, qz, qw] = rot[p];
    const [x, y, z] = sub(HUNTER_REST[j], HUNTER_REST[p]);
    const tx = 2 * (qy * z - qz * y),
      ty = 2 * (qz * x - qx * z),
      tz = 2 * (qx * y - qy * x);
    out[j] = [
      out[p][0] + x + qw * tx + qy * tz - qz * ty,
      out[p][1] + y + qw * ty + qz * tx - qx * tz,
      out[p][2] + z + qw * tz + qx * ty - qy * tx,
    ];
  }
  return out;
};
export const HUNTER_BIND = solve(rest()).pos[J.PELVIS];

/**
 * Draws a blended band (HunterBand) on the Hunter's posed joints (hunterPose()) and the runner's
 * rotations: each vertex placed by both bones and mixed by its share, its normal likewise.
 */
export const blendHunter = (
  out: Out,
  band: HunterBand,
  joints: Vec3[],
  rot: [number, number, number, number][],
): void => {
  const { a, b, vertices: v, w } = band;
  const [ra, rb, pa, pb] = [HUNTER_REST[a], HUNTER_REST[b], joints[a], joints[b]];
  const [ax, ay, az, aw] = rot[a];
  const [bx, by, bz, bw] = rot[b];
  const start = out.length;
  const dst = room(out, v.length);
  for (let i = 0, n = 0; i < v.length; i += STRIDE, n++) {
    const k = w[n],
      h = 1 - k;
    // The place from each bone's rest frame, turned and moved by it.
    let x = v[i] - ra[0],
      y = v[i + 1] - ra[1],
      z = v[i + 2] - ra[2];
    let tx = 2 * (ay * z - az * y),
      ty = 2 * (az * x - ax * z),
      tz = 2 * (ax * y - ay * x);
    const px = pa[0] + x + aw * tx + ay * tz - az * ty,
      py = pa[1] + y + aw * ty + az * tx - ax * tz,
      pz = pa[2] + z + aw * tz + ax * ty - ay * tx;
    x = v[i] - rb[0];
    y = v[i + 1] - rb[1];
    z = v[i + 2] - rb[2];
    tx = 2 * (by * z - bz * y);
    ty = 2 * (bz * x - bx * z);
    tz = 2 * (bx * y - by * x);
    const o = start + i;
    dst[o] = h * px + k * (pb[0] + x + bw * tx + by * tz - bz * ty);
    dst[o + 1] = h * py + k * (pb[1] + y + bw * ty + bz * tx - bx * tz);
    dst[o + 2] = h * pz + k * (pb[2] + z + bw * tz + bx * ty - by * tx);
    x = v[i + 3];
    y = v[i + 4];
    z = v[i + 5];
    tx = 2 * (ay * z - az * y);
    ty = 2 * (az * x - ax * z);
    tz = 2 * (ax * y - ay * x);
    const nx = x + aw * tx + ay * tz - az * ty,
      ny = y + aw * ty + az * tx - ax * tz,
      nz = z + aw * tz + ax * ty - ay * tx;
    tx = 2 * (by * z - bz * y);
    ty = 2 * (bz * x - bx * z);
    tz = 2 * (bx * y - by * x);
    const mx = h * nx + k * (x + bw * tx + by * tz - bz * ty),
      my = h * ny + k * (y + bw * ty + bz * tx - bx * tz),
      mz = h * nz + k * (z + bw * tz + bx * ty - by * tx);
    // Math.hypot() is many times slower than the square root here.
    const l = 1 / (Math.sqrt(mx * mx + my * my + mz * mz) || 1);
    dst[o + 3] = mx * l;
    dst[o + 4] = my * l;
    dst[o + 5] = mz * l;
    dst[o + 6] = v[i + 6];
    dst[o + 7] = v[i + 7];
    dst[o + 8] = v[i + 8];
    dst[o + 9] = v[i + 9];
  }
  out.length = start + v.length;
};
