// The limb a katana's finishing cut takes off (PlayerState.lost), drawn: the skin's limb (cut() in
// skin.ts) frozen in the pose of the cut and thrown off the body as one rigid piece that tumbles,
// bounces on the roof and lies there until the body is gone. Both cut faces glow, cauterized; the
// cut bursts in cyan sparks and the stump spits a few more for a second. A head a xeno ate
// (LIMB.EATEN), or one the fists' execution burst (LIMB.BURST), is the head's cut with no piece, no
// sparks and a raw stump; so is a head cut for a trophy (glory/trophy/), its piece in its killer's
// hand. A xeno's limb (a shot's, burstOf() in shared/survival) bursts: no
// piece either, a spray of its acid blood at the cut and drops out of the stump. A Hunter's kill
// (PlayerState.shred) takes the head and all four limbs: thrown as pieces by the harpoon, burst in
// blood (acid on a xeno) by his pistol or shoulder cannon. Changes no rule. No DOM.
import { GRAVITY } from '../../shared/constants/core';
import { ROLE } from '../../shared/kit';
import { LIMB } from '../../shared/types';
import type { Choice, PlayerState } from '../../shared/types';
import { ray } from '../../shared/world';
import type { World } from '../../shared/world';
import type { Tracer } from '../beams';
import type { Gait } from '../gait/types';
import type { Held } from '../glory/trophy';
import { STRIDE, add, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, axis, mul, solve, turn } from '../rig';
import type { Quat } from '../rig';
import { hands } from '../body/hands';
import { REGION, palette } from '../skin/head';
import { capOf, skin } from '../skin/pose';
import { SHRED, cut } from '../skin/severed';
import { gash } from '../skin/gash';
import type { Skin } from '../skin/lofts';
import { cutAt, hunterOf, limbPoints } from '../soldier/maimed';
import { Verts, room } from '../verts';
import type { Out } from '../verts';

/** How closed the hand of an arm cut off is (hand() in body.ts). */
export const LIMP = 0.35;

/** Seconds the stump spits sparks, and sparks a second. */
const SPIT = 1;
/** Within these seconds of the kusarigama's chain letting go of him, it was its sickle. */
const STRUCK = 0.4;
/** Seconds a piece first seen lying has fallen for. */
const LAIN = 4;
const SPITS = 12;
/** The drops of a xeno's limb bursting, and how fast they fly, m/s. */
const [BURST_DROPS, BURST_SPRAY] = [40, 3];
/** The drops of each stump of a shred's burst (five share the sparks' pool), and how fast they fly. */
const [SHRED_DROPS, SHRED_SPRAY] = [30, 4];
/** How much harder than a katana's the harpoon throws the pieces of a shred. */
const FLING = 1.8;
/** The floor is looked for from this far over a piece's middle, down to this far under it, metres. */
const [PROBE, PROBE_DEPTH] = [0.2, 99];
/** A cut-off piece flies out from the hips, this far ahead of them as he faces. */
const AHEAD = 0.3;
/** Its speed out and up, m/s, and its spin about the axis across its flight and about up, rad/s. */
const [OUT, UP] = [1.5, 3];
const [TUMBLE, SPIN] = [7, 1.5];
/** On the floor: past this speed down it bounces back this much of it; it rubs to a stop this fast (1 / s), and topples this fast. */
const [BOUNCE_FROM, BOUNCE] = [-2, 0.3];
const RUB = 6;
const TOPPLE = 40;

/** The height of the floor under (x, z) for something whose middle is at height y. */
export type Ground = (x: number, y: number, z: number) => number;

/** The first top under a point, none (it falls out of sight) off the roofs; without a world, the height `y0`. */
export const ground =
  (world: World | undefined, y0: number): Ground =>
  (x, y, z) => {
    if (!world) {
      return y0;
    }
    const d = ray(world, [x, y + PROBE, z], [0, -1, 0], PROBE_DEPTH);
    return d < PROBE_DEPTH ? y + PROBE - d : -Infinity;
  };

export interface Piece {
  limb: number;
  /** The head a xeno ate (LIMB.EATEN), a punch burst (LIMB.BURST) or a xeno's limb burst: the stump is drawn, not the piece. */
  eaten?: boolean;
  /** Cut off by steel, the kusarigama's sickle or a trophy's blade (the user, 2026-12-27): the cut is raw and does not glow. */
  raw?: boolean;
  /** The joints in the pose of the cut, which the limb is skinned with, and its middle then. */
  s: ReturnType<typeof solve>;
  c: Vec3;
  /** Its points around that middle, for the floor, and its long axis, middle away from the cut. */
  pts: Vec3[];
  long: Vec3;
  /** Where its middle is now, its velocity, its turn since the cut and its spin (axis times rad/s). */
  p: Vec3;
  v: Vec3;
  q: Quat;
  w: Vec3;
  /** The stump's cut face on the body (soldier() keeps it there), and seconds since the cut. */
  at: Vec3;
  age: number;
  /** The BUILD of the body it came off (rig.ts). */
  b?: number;
  /** A head taken for a trophy (glory/trophy.ts), all its gear still on it: in its killer's hand, then let go of. */
  prize?: 'held' | 'loose';
}

/** The fastest a trophy leaves the hand that lets go of it, m/s, and how it turns then, rad/s. */
const TOSS = 1.2;
const ROLL: Vec3 = [1.6, 0.7, -2.1];

/** Hangs the piece `c` where its head joint is at `on`, over `dt` seconds: it leaves with the speed it is swung at. */
const hang = (c: Piece, on: Held, dt: number) => {
  const [x, y, z, w] = c.s.rot[J.HEAD];
  const was = c.p;
  c.q = mul(on.q, [-x, -y, -z, w]);
  c.p = add(on.at, turn(c.q, sub(c.c, c.s.pos[J.HEAD])));
  if (dt > 0 && c.prize) {
    const v = sub(c.p, was).map(d => d / dt) as Vec3;
    const k = Math.min(1, TOSS / Math.max(Math.hypot(...v), 1e-6));
    c.v = v.map(d => d * k) as Vec3;
  }
  [c.w, c.prize] = [ROLL, 'held'];
  c.age += dt;
};

/** What sever() skins a limb into, kept: a plain array through skin() took some 5 ms of the kill's frame. */
const skinned = new Verts();

/**
 * The limb `limb` of `p` coming off the body posed as `s`: thrown with the body's speed, a little
 * outward (and back) from the hips and up, tumbling outward.
 */
export const sever = (
  limb: number,
  s: ReturnType<typeof solve>,
  p: PlayerState,
  build = 0,
  part: Skin = cut(1, limb, build)[1],
): Piece => {
  skinned.length = 0;
  skin(skinned, part, s, palette([0, 0, 0]));
  const { a: v, length } = skinned;
  const last = length - STRIDE;
  const at: Vec3 = [v[last], v[last + 1], v[last + 2]];
  const c: Vec3 = [0, 0, 0];
  for (let i = 0; i < length; i += STRIDE) {
    for (let k = 0; k < 3; k++) {
      c[k] += (v[i + k] * STRIDE) / length;
    }
  }
  const pts: Vec3[] = [];
  for (let i = 0; i < length; i += STRIDE * 3) {
    pts.push([v[i] - c[0], v[i + 1] - c[1], v[i + 2] - c[2]]);
  }
  return thrown(limb, s, p, at, c, pts, build);
};

/** The Hunter's limb `limb`, as sever()'s: `h` his own joints (hunterOf()), which its pieces are on. */
const severHunter = (limb: number, h: ReturnType<typeof solve>, p: PlayerState): Piece => {
  const all = limbPoints(limb, h);
  const c = [0, 1, 2].map(k => all.reduce((n, x) => n + x[k], 0) / all.length) as Vec3;
  return thrown(
    limb,
    h,
    p,
    cutAt(limb, h),
    c,
    all.map(x => sub(x, c)),
  );
};

/** The piece whose cut is at `at`, its middle `c` and its points round it `pts`, leaving the body. */
const thrown = (
  limb: number,
  s: ReturnType<typeof solve>,
  p: PlayerState,
  at: Vec3,
  c: Vec3,
  pts: Vec3[],
  build = 0,
): Piece => {
  const hip = s.pos[J.PELVIS];
  const out = unit([
    at[0] - hip[0] + AHEAD * Math.sin(p.yaw),
    0,
    at[2] - hip[2] + AHEAD * Math.cos(p.yaw),
  ]);
  return {
    limb,
    s,
    c,
    pts,
    long: unit([c[0] - at[0], c[1] - at[1], c[2] - at[2]]),
    p: [...c],
    v: [p.vx + out[0] * OUT, Math.max(p.vy, 0) + UP, p.vz + out[2] * OUT],
    q: [0, 0, 0, 1],
    w: [out[2] * TUMBLE, SPIN, -out[0] * TUMBLE],
    at,
    age: 0,
    b: build,
  };
};

/**
 * A limb burst or eaten, `part` the skin whose cut face is drawn: no piece is drawn (soldier() draws
 * the stump), so nothing is skinned and nothing falls; only the cut's place, where the blood sprays,
 * which soldier() moves with the body each frame. Skinning and dropping a limb that never shows cost
 * 20 to 40 ms a kill.
 */
export const stump = (limb: number, s: ReturnType<typeof solve>, part: Skin): Piece =>
  burst(limb, s, capOf(part, s));

/** stump(), its cut at `at`. */
const burst = (limb: number, s: ReturnType<typeof solve>, at: Vec3): Piece => {
  return {
    limb,
    eaten: true,
    s,
    c: at,
    pts: [],
    long: [0, 1, 0],
    p: [...at],
    v: [0, 0, 0],
    q: [0, 0, 0, 1],
    w: [0, 0, 0],
    at,
    age: 0,
  };
};

/**
 * One step of dt seconds of a piece's fall: gravity and spin, then the floor under it, which it
 * bounces off, rubs along and lies down on (its long axis toppling to the level).
 */
export const fall = (c: Piece, dt: number, floor: Ground) => {
  c.age += dt;
  c.v[1] -= GRAVITY * dt;
  c.p = c.p.map((x, i) => x + c.v[i] * dt) as Vec3;
  const a = Math.hypot(...c.w);
  if (a > 1e-6) {
    c.q = mul(axis(unit(c.w), a * dt), c.q);
  }
  const low = Math.min(...c.pts.map(x => turn(c.q, x)[1]));
  const d = floor(c.p[0], c.p[1], c.p[2]) - c.p[1] - low;
  if (d > 0) {
    c.p[1] += d;
    c.v[1] = c.v[1] < BOUNCE_FROM ? -BOUNCE * c.v[1] : Math.max(c.v[1], 0);
    const k = Math.exp(-RUB * dt);
    const [x, y, z] = turn(c.q, c.long);
    // A turn about up x long lowers the long axis' high end.
    c.w = [c.w[0] * k + TOPPLE * z * y * dt, c.w[1] * k, c.w[2] * k - TOPPLE * x * y * dt];
    c.v[0] *= k;
    c.v[2] *= k;
  }
};

/**
 * Keeps the piece of a runner in step with its player `r.p`: made when `lost` is set while down,
 * with a burst of sparks at the cut, or already lying when the runner was `fresh` (first seen that
 * way); moved by dt, the stump spitting; forgotten once he is up.
 */
export const track = (
  r: {
    p: PlayerState;
    gait: Pick<Gait, 'pose'>;
    cut?: Piece;
    /** A shred's other pieces, the four limbs (the head is `cut`). */
    rest?: Piece[];
    build?: number;
    look?: Choice;
    /** A glory kill that leaves him his head, told burst all the same (glory/played.ts keeps()). */
    whole?: boolean;
    /** Seconds since a kusarigama's chain let go of him. */
    pulled?: number;
    /** Where its killer holds the head cut off, while he does (glory/trophy.ts). */
    trophy?: Held;
    /** The skeleton as last drawn, which the limb leaves from: the gait's pose without it. */
    s?: ReturnType<typeof solve>;
  },
  dt: number,
  floor: Ground,
  fresh: boolean,
  tracer?: Pick<Tracer, 'shock' | 'spit'> & Partial<Pick<Tracer, 'gore'>>,
) => {
  const kept = r.whole && (r.p.lost === LIMB.BURST || r.p.lost === LIMB.HEAD) && !r.p.shred;
  const k = r.p.down && !kept ? (r.p.lost ?? 0) : 0;
  if (!k) {
    r.cut = r.rest = undefined;
    return;
  }
  // A head eaten or burst by a punch: no piece, a raw stump. A xeno's limb bursts.
  const eaten = k == LIMB.EATEN || k == LIMB.BURST;
  const xeno = r.look?.role === ROLE.XENO;
  const shred = !!r.p.shred;
  if (!r.cut) {
    const s = r.s ?? solve(r.gait.pose());
    const h = r.look?.role === ROLE.HUNTER && hunterOf(s, r.p);
    const all = (shred ? SHRED : [eaten ? LIMB.HEAD : k]).map(limb => {
      const c = h
        ? eaten
          ? burst(limb, h, cutAt(limb, h))
          : severHunter(limb, h, r.p)
        : xeno
          ? r.trophy && !shred
            ? sever(limb, s, r.p, r.build, gash(1, limb)[1])
            : stump(limb, s, gash(1, limb)[+shred])
          : eaten
            ? stump(limb, s, cut(1, limb, r.build)[+shred])
            : sever(limb, s, r.p, r.build);
      c.raw =
        k === LIMB.HEAD && ((!!r.trophy && !shred) || (!xeno && (r.pulled ?? Infinity) < STRUCK));
      if (shred && !c.eaten) {
        c.v = c.v.map((x, i) => x + (x - [r.p.vx, r.p.vy, r.p.vz][i]) * (FLING - 1)) as Vec3;
        c.w = c.w.map(x => x * FLING) as Vec3;
      }
      return c;
    });
    [r.cut, r.rest] = [all[0], shred ? all.slice(1) : undefined];
    if (xeno && (fresh || (eaten && !shred))) {
      return;
    }
    if (fresh || (eaten && !shred)) {
      for (const c of all) {
        if (c.eaten) {
          c.age = LAIN;
          continue;
        }
        for (let i = 0; i < LAIN * 60; i++) {
          fall(c, 1 / 60, floor);
        }
      }
      return;
    }
    for (const c of all) {
      if (xeno) {
        tracer?.gore?.(c.at, shred ? SHRED_DROPS : BURST_DROPS, BURST_SPRAY, undefined, true);
      } else if (r.trophy && !shred) {
        // Close to its killer's eyes, its face not to be hidden: the move's own blood alone (Move.spurts).
        continue;
      } else if (c.eaten || c.raw) {
        tracer?.gore?.(c.at, SHRED_DROPS, SHRED_SPRAY);
      } else {
        tracer?.shock(c.at);
      }
    }
  }
  for (const c of r.rest ? [r.cut, ...r.rest] : [r.cut]) {
    const t = c.age;
    if (c.eaten) {
      c.age += dt;
    } else if (r.trophy && !shred && c.prize !== 'loose') {
      hang(c, r.trophy, dt);
    } else {
      // Let go of, it falls as any other.
      c.prize &&= 'loose';
      fall(c, dt, floor);
    }
    if (t < SPIT && Math.floor(c.age * SPITS) > Math.floor(t * SPITS)) {
      if (xeno || c.eaten || c.raw) {
        tracer?.gore?.(c.at, 1, 1, undefined, xeno);
      } else {
        tracer?.spit(c.at);
      }
    }
  }
};

/**
 * The skeleton the piece is skinned with, where it lies now: the pose of the cut carried by the
 * piece's own turn and place, sunk by `sink`. Skinned with it, the limb lands where piece() moves
 * the limb skinned in the pose of the cut (dual quaternions follow a turn of all their joints).
 */
export const placed = (c: Piece, sink: number): ReturnType<typeof solve> => ({
  ...c.s,
  pos: c.s.pos.map(x => add(turn(c.q, sub(x, c.c)), [c.p[0], c.p[1] - sink, c.p[2]])),
  rot: c.s.rot.map(q => mul(c.q, q)),
});

/**
 * Appends the piece at level of detail `lod`, in `colors` (see palette()), sunk by `sink` metres with
 * the body; an arm with its hand, limp, in a space suit's glove on `suit`. With `gpu`, its skin goes
 * there, in the skeleton where it lies (posed by the shader, flesh.ts), and the hand to `out`.
 */
export const piece = (
  out: Out,
  c: Piece,
  colors: number[][],
  lod: number,
  sink: number,
  face?: ArrayLike<number>,
  suit = false,
  gpu?: (limb: Skin, at: ReturnType<typeof solve>) => void,
  /** Its skin: the marine's in his uniform (fatigues/), else the bare body's. */
  limb = cut(lod, c.limb, c.b)[1],
) => {
  const from = out.length;
  const s = gpu ? placed(c, sink) : c.s;
  // A head off has its owner's face: down, the eyes shut.
  if (gpu) {
    gpu(limb, s);
  } else {
    skin(out, limb, s, colors, face);
  }
  const arm = c.limb == LIMB.ARM_L || c.limb == LIMB.ARM_R;
  if (arm && lod) {
    const glove = colors[REGION.GLOVE];
    // hands() leaves out the other one.
    const other = c.limb == LIMB.ARM_L ? J.HAND_R : J.HAND_L;
    hands(
      out,
      s,
      c.b ?? 0,
      [LIMP, LIMP],
      glove,
      suit ? glove : colors[REGION.FLESH],
      {},
      lod < 3,
      other,
    );
  }
  if (gpu) {
    return;
  }
  const a = room(out, 0);
  for (let i = from; i < out.length; i += STRIDE) {
    const x = turn(c.q, [a[i] - c.c[0], a[i + 1] - c.c[1], a[i + 2] - c.c[2]]);
    const nv = turn(c.q, [a[i + 3], a[i + 4], a[i + 5]]);
    for (let k = 0; k < 3; k++) {
      a[i + k] = x[k] + c.p[k] - (k == 1 ? sink : 0);
      a[i + 3 + k] = nv[k];
    }
  }
};
