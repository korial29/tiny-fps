// The clearance between two parts of the skin over a move (`pose-report --clearance a:b`): the
// skin posed as the game draws it (skin() in skin/pose.ts), cut into its parts by the joint each
// vertex hangs on most, and per frame the least signed distance from one part's vertices to the
// other's surface, negative where a vertex has gone through it. A part's names are its joint's
// (JOINT, lower case) and the shoulders' swings (SWING_R, SWING_L): the skin's own segments.
//
// The sign is read off the surface's normal at the nearest point, so a vertex that has gone
// through more than half the other part's thickness reads as outside the far side: the measure
// catches a collision as it starts, which a move played frame by frame always shows first.
import { nearest } from '../../../shared/maths/triangle';
import { JOINT } from '../../rig';
import type { Skin } from '../../skin/lofts';
import { SWING_L, SWING_R } from '../../skin/lofts';
import { Q, beast, body, skin } from '../../skin/pose';
import type { Solved } from './angles';
import { CLEARANCE } from './data';
import { ROLES, replay } from './run';
import type { Options } from './run';

/** Every joint a skin vertex can hang on, by its name lower case. */
const JOINTS_BY_NAME: Record<string, number> = Object.fromEntries(
  Object.entries({ ...JOINT, SWING_R, SWING_L }).map(([k, j]) => [k.toLowerCase(), j]),
);

/** The joint vertex `i` of `s` hangs on most. */
const owner = (s: Skin, i: number) => s.j[i * 2 + (s.w[i] < 0.5 ? 0 : 1)];

/** How much of vertex `i` of `s` hangs on `joint`. */
const weightOn = (s: Skin, i: number, joint: number) =>
  (s.j[i * 2] == joint ? 1 - s.w[i] : 0) + (s.j[i * 2 + 1] == joint ? s.w[i] : 0);

/** The skin a role is drawn with at `lod` (soldier/draw.ts): the xeno's or the man's. */
export const skinOf = (role: string, lod: number, build = 0): Skin =>
  ROLES[role] === ROLES.xeno ? beast(lod) : body(lod, build);

/** The parts `s` has, by name, in the joints' order: those that some vertex hangs on most. */
export const partsOf = (s: Skin): string[] => {
  const used = new Set<number>();
  for (let i = 0; i < s.w.length; i++) {
    used.add(owner(s, i));
  }
  return Object.entries(JOINTS_BY_NAME)
    .filter(([, j]) => used.has(j))
    .sort((a, b) => a[1] - b[1])
    .map(([name]) => name);
};

/** A part of the skin as one pair measures it: its vertices and triangles, and its open rim. */
export interface Patch {
  verts: number[];
  tris: number[];
  /** The vertices and the edges ('a b', a < b) on the patch's open border. */
  rimVerts: Set<number>;
  rimEdges: Set<string>;
}

/** The joints other than `a` and `b` that some vertex of each of the two parts is tied to. */
const bridges = (s: Skin, a: number, b: number): number[] => {
  const tied = [new Set<number>(), new Set<number>()];
  for (let i = 0; i < s.w.length; i++) {
    const k = [a, b].indexOf(owner(s, i));
    for (const [j, w] of [
      [s.j[i * 2], 1 - s.w[i]],
      [s.j[i * 2 + 1], s.w[i]],
    ]) {
      if (k >= 0 && w > CLEARANCE.tied && j != a && j != b) {
        tied[k].add(j);
      }
    }
  }
  return [...tied[0]].filter(j => tied[1].has(j));
};

/**
 * Part `joint` of `s` less its skin tied to `other` or to a joint both are tied to (bridges(),
 * CLEARANCE.tied): the blend between two neighbouring parts is both's and neither's surface, and
 * so is the blend through a third (the xeno's arm and chest through the collarbone: the
 * arm's root sank 4 cm under the shoulder's cap in idle, hidden on the picture, 2026-12-10).
 */
const patchOf = (s: Skin, joint: number, other: number): Patch => {
  const off = [other, ...bridges(s, joint, other)];
  const mine = (i: number) =>
    owner(s, i) == joint && off.every(j => weightOn(s, i, j) <= CLEARANCE.tied);
  return patch(s, mine);
};

/** The vertices of `s` that `mine` keeps, the triangles between them and their open rim. */
const patch = (s: Skin, mine: (i: number) => boolean): Patch => {
  const verts: number[] = [];
  for (let i = 0; i < s.w.length; i++) {
    if (mine(i)) {
      verts.push(i);
    }
  }
  const tris: number[] = [];
  const edges = new Map<string, number>();
  for (let t = 0; t < s.t.length; t += 3) {
    const c = [s.t[t], s.t[t + 1], s.t[t + 2]];
    if (c.every(i => mine(i))) {
      tris.push(...c);
      for (let k = 0; k < 3; k++) {
        const [a, b] = [c[k], c[(k + 1) % 3]];
        const key = a < b ? `${a} ${b}` : `${b} ${a}`;
        edges.set(key, (edges.get(key) ?? 0) + 1);
      }
    }
  }
  const rimEdges = new Set([...edges].filter(([, n]) => n == 1).map(([k]) => k));
  const rimVerts = new Set([...rimEdges].flatMap(k => k.split(' ').map(Number)));
  return { verts, tris, rimVerts, rimEdges };
};

/** nearest()'s weights, and the best triangle's, reused. */
const W = new Float64Array(3);
const BEST = new Float64Array(3);

/** The unsigned distance from the point at offset `p` of `P` to triangle `t` of `B`; its weights in W. */
const toTri = (P: ArrayLike<number>, p: number, B: Patch, t: number) => {
  const [a, b, c] = [B.tris[t] * 6, B.tris[t + 1] * 6, B.tris[t + 2] * 6];
  nearest(P, p, a, b, c, W);
  const qx = W[0] * P[a] + W[1] * P[b] + W[2] * P[c];
  const qy = W[0] * P[a + 1] + W[1] * P[b + 1] + W[2] * P[c + 1];
  const qz = W[0] * P[a + 2] + W[1] * P[b + 2] + W[2] * P[c + 2];
  return Math.hypot(P[p] - qx, P[p + 1] - qy, P[p + 2] - qz);
};

/**
 * The signed distance from vertex `i` to the patch `B`, both posed in `P` (six floats a vertex:
 * place, normal): to the nearest point of its triangles, negative when the vertex is behind the
 * surface's normal there (on the open rim, only when nearly straight behind it: CLEARANCE.rim).
 * `spheres` bound B's triangles; `last.t` is a triangle to start from (the last vertex's nearest).
 * Returns the distance; the nearest triangle is left in `last.t`, and whether its nearest point is on
 * the open rim in `last.rim`.
 */
export const signed = (
  P: ArrayLike<number>,
  i: number,
  B: Patch,
  spheres: Float64Array,
  last: { t: number; rim?: boolean },
): number => {
  const p = i * 6;
  const [px, py, pz] = [P[p], P[p + 1], P[p + 2]];
  let hit = last.t;
  let best = toTri(P, p, B, hit);
  BEST.set(W);
  for (let t = 0, k = 0; t < B.tris.length; t += 3, k += 4) {
    const [dx, dy, dz] = [px - spheres[k], py - spheres[k + 1], pz - spheres[k + 2]];
    const reach = best + spheres[k + 3];
    if (t == last.t || dx * dx + dy * dy + dz * dz >= reach * reach) {
      continue;
    }
    const d = toTri(P, p, B, t);
    if (d < best) {
      [best, hit] = [d, t];
      BEST.set(W);
    }
  }
  last.t = hit;
  last.rim = false;
  if (best < 1e-9) {
    return 0;
  }
  const corners = [B.tris[hit], B.tris[hit + 1], B.tris[hit + 2]];
  const mixed = (r: number) => corners.reduce((s, v, k) => s + BEST[k] * P[v * 6 + r], 0);
  const [ox, oy, oz] = [px - mixed(0), py - mixed(1), pz - mixed(2)];
  const [nx, ny, nz] = [mixed(3), mixed(4), mixed(5)];
  const cos = (ox * nx + oy * ny + oz * nz) / (best * (Math.hypot(nx, ny, nz) || 1));
  // On the rim: the nearest point on an edge of the patch's border, or on a corner there.
  const on = corners.filter((_, k) => BEST[k] > 0);
  const rim =
    on.length == 1
      ? B.rimVerts.has(on[0])
      : on.length == 2 && B.rimEdges.has(on[0] < on[1] ? `${on[0]} ${on[1]}` : `${on[1]} ${on[0]}`);
  last.rim = rim;
  return cos < (rim ? -CLEARANCE.rim : 0) ? -best : best;
};

/** Each triangle of `B` posed in `P` as a bounding sphere: centre and radius, four floats. */
export const spheresOf = (P: ArrayLike<number>, B: Patch): Float64Array => {
  const out = new Float64Array((B.tris.length / 3) * 4);
  for (let t = 0, k = 0; t < B.tris.length; t += 3, k += 4) {
    const v = [B.tris[t] * 6, B.tris[t + 1] * 6, B.tris[t + 2] * 6];
    const c = [0, 1, 2].map(r => (P[v[0] + r] + P[v[1] + r] + P[v[2] + r]) / 3);
    out.set(c, k);
    out[k + 3] = Math.max(...v.map(o => Math.hypot(P[o] - c[0], P[o + 1] - c[1], P[o + 2] - c[2])));
  }
  return out;
};

/** The signed distance of each of `A`'s vertices to `B`'s surface, posed in `P`. */
const each = (P: ArrayLike<number>, A: Patch, B: Patch): number[] => {
  if (!B.tris.length) {
    return A.verts.map(() => Infinity);
  }
  const spheres = spheresOf(P, B);
  const last = { t: 0 };
  return A.verts.map(i => signed(P, i, B, spheres, last));
};

/** The least signed distance from `A`'s vertices to `B`'s surface, posed in `P`. */
const towards = (P: ArrayLike<number>, A: Patch, B: Patch): number =>
  Math.min(Infinity, ...each(P, A, B));

/**
 * `A` less its vertices inside `B` in the rest mesh: a loft's root sunk into its neighbour (the
 * arm's top in the chest) is how the skin is built, hidden in every pose, not a collision.
 */
const unburied = (s: Skin, A: Patch, B: Patch): Patch => {
  const d = each(s.v, A, B);
  return { ...A, verts: A.verts.filter((_, k) => d[k] >= 0) };
};

/** The joints a skin's arms hang on: the shoulders' swings and all under them. */
const ARMS: number[] = [
  ...[JOINT.ARM_L, JOINT.FOREARM_L, JOINT.HAND_L, SWING_L],
  ...[JOINT.ARM_R, JOINT.FOREARM_R, JOINT.HAND_R, SWING_R],
];

/**
 * The hidden root of the xeno's arms: where each deltoid's ball (Skin.d) sits in the trunk as
 * in a socket, in the rest mesh. The ball's vertices inside the trunk, the trunk's inside the ball,
 * and the socket's rim: the other corners of the trunk's triangles that run into the ball, over
 * which its edge slides in a pose. The rest of the ball, in the open, is still measured. unburied()
 * misses them: the skin over the socket is the shoulder's blend, out of both patches (patchOf()),
 * which leaves a hole there and nothing to be behind.
 */
const rooted = (s: Skin): Set<number> => {
  const out = new Set<number>();
  if (!s.d) {
    return out;
  }
  const { skin: end, balls } = s.d;
  const trunk = patch(s, i => i < end && !ARMS.includes(owner(s, i)));
  for (const [from, to] of balls) {
    const ball = patch(s, i => i >= from && i < to);
    const inside = (A: Patch, B: Patch) => {
      const d = each(s.v, A, B);
      return new Set(A.verts.filter((_, k) => d[k] < 0));
    };
    inside(ball, trunk).forEach(i => out.add(i));
    const socket = inside(trunk, ball);
    for (let t = 0; t < trunk.tris.length; t += 3) {
      const c = trunk.tris.slice(t, t + 3);
      if (c.some(i => socket.has(i))) {
        c.forEach(i => out.add(i));
      }
    }
  }
  return out;
};

/** The palette skin() colours by: unused here, as wide as a palette index goes. */
const PALETTE = Array.from({ length: 256 }, () => [0, 0, 0]);
const scratch: number[] = [];

/** The skin `s` in the pose `pose`, as skin() places it: six floats a vertex, place and normal. */
export const posed = (s: Skin, pose: Solved): Float32Array => {
  scratch.length = 0;
  skin(scratch, s, pose, PALETTE);
  return Q.slice(0, s.w.length * 6);
};

/** A pair's two parts, by name, and the least clearance it may have, metres. */
export interface Pair {
  a: string;
  b: string;
  min: number;
}

/** A pair measured over a move: its least clearance, metres, and the frame it came on. */
export interface Clearance extends Pair {
  least: number;
  frame: number;
  ok: boolean;
  /** How far a bell's rim stands off the arm at most, metres (bells.ts). */
  gap?: number;
  /** And how far its inner edge stood off the body (metres). */
  edge?: number;
}

/** The pairs `a:b,c:d` of a command line, each held to `min`; an unknown part throws. */
export const pairsOf = (text: string, min: number, parts: string[]): Pair[] =>
  text.split(',').map(t => {
    const [a, b] = t.split(':').map(s => s.trim());
    for (const n of [a, b]) {
      if (!parts.includes(n)) {
        throw new Error(`unknown part ${n ?? '(none)'} in ${t}; parts: ${parts.join(', ')}`);
      }
    }
    return { a, b, min };
  });

/**
 * The least clearance of `pairs` over the move `o`, on the role's skin at `lod`; `bend`, when
 * given, changes each frame's pose before it is measured (a test's forced collision). load() must
 * have run.
 */
export const clearance = (
  o: Options,
  pairs: Pair[],
  lod: number = CLEARANCE.lod,
  bend?: (pose: Solved) => Solved,
): Clearance[] => {
  const s = skinOf(o.role, lod, o.build);
  const roots = rooted(s);
  const open = (A: Patch): Patch => ({ ...A, verts: A.verts.filter(i => !roots.has(i)) });
  const patches = pairs.map(({ a, b }) => {
    const [ja, jb] = [JOINTS_BY_NAME[a], JOINTS_BY_NAME[b]];
    const [A, B] = [patchOf(s, ja, jb), patchOf(s, jb, ja)];
    return [open(unburied(s, A, B)), open(unburied(s, B, A))] as const;
  });
  const out: Clearance[] = pairs.map(p => ({ ...p, least: Infinity, frame: -1, ok: true }));
  replay(o, ({ i, s: pose }) => {
    const P = posed(s, bend ? bend(pose) : pose);
    patches.forEach(([A, B], k) => {
      const d = Math.min(towards(P, A, B), towards(P, B, A));
      if (d < out[k].least) {
        [out[k].least, out[k].frame] = [d, i];
      }
    });
  });
  for (const c of out) {
    c.ok = c.least >= c.min - 1e-9;
  }
  return out;
};

/** The pairs as text, a line each: the least clearance, the frame, and OK or FAIL. */
export const clearanceLines = (cs: Clearance[]): string[] =>
  cs.map(
    c =>
      `clearance ${`${c.a}:${c.b}`.padEnd(20)} ${c.least.toFixed(4).padStart(8)} m  frame ${String(c.frame).padStart(3)}   min ${c.min}  ${c.ok ? 'OK' : 'FAIL'}${c.gap === undefined ? '' : `  rim gap ${c.gap.toFixed(4)} m`}${c.edge === undefined ? '' : `  inner edge ${c.edge.toFixed(4)} m`}`,
  );
