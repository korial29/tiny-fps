// A body staged for a hand-drawn picture (the conquest intros, the user, 2026-12-23: "améliorer les
// postures et réalisme"): the game's own model in a pose given by where its feet, its fists and its
// rifle are, its limbs reaching them by the game's own maths (gait/maths.ts limb(), body/wield.ts), so
// no joint leaves what the rig allows. dump.mjs writes the drawn mesh; scripts/art/conquest/solid.py
// lights it by the scene's own lamps, which a screenshot under the game's sun could not be.
// Numbers are metres and degrees in the body's frame: [to his right, up, ahead].
import { loadClasses } from '../../../src/client/classes/kit';
import { loadWeapons } from '../../../src/client/weapons/kit';
import { inv } from '../../../src/client/body/constants';
import { wield } from '../../../src/client/body/wield';
import { limb } from '../../../src/client/gait/maths';
import { RIFLE_HOLD } from '../../../src/client/gun/data/rifle';
import { shouldered } from '../../../src/client/gun/held';
import { foregrip } from '../../../src/client/gun/reload';
import { STRIDE, add, unit } from '../../../src/client/mesh';
import type { Vec3 } from '../../../src/client/mesh';
import { SKIRT } from '../../../src/client/hunter/data/animation';
import { JOINT as J, PARENT, axis, mul, solve } from '../../../src/client/rig';
import type { Pose, Quat } from '../../../src/client/rig';
import { lifted } from '../../../src/client/soldier/animate';
import { soldier } from '../../../src/client/soldier/draw';
import { createRunner } from '../../../src/client/soldier/runner';
import { setBoss } from '../../../src/client/survival/look';
import { archer } from '../../../src/client/ninja/pose';
import { BEHIND } from '../../../src/client/katana/constants';
import { STILL } from '../../../src/shared/physics';
import { ROLE } from '../../../src/shared/kit';
import type { PlayerState } from '../../../src/shared/types';

/** A part's turn in the body's frame, degrees: to his left, up (back for the trunk), over to his left. */
type Turned = readonly [left: number, up: number, over: number];
type At = readonly [right: number, up: number, ahead: number];

interface Foot {
  /** The ankle, its height 0.06 with the sole flat. */
  at: At;
  /** The foot's turn: to his left, toes up. */
  turn: readonly [number, number];
  /** The way the knee points. */
  knee: At;
  /** How far the toes bend up off the foot's line, the heel lifted. */
  toes?: number;
}

/** A fist round an upright or a level handle: its middle, the handle's way (the thumb's side), the way the elbow goes. */
interface Fist {
  at: At;
  thumb: At;
  elbow: At;
}

/** A straight blade in its sheath: the pommel, the sheath's tip, how much of it is the grip, and half its width, metres. */
export interface Sheath {
  from: At;
  to: At;
  grip: number;
  half: number;
}

export interface Stage {
  /** The rank whose armour he wears (armor/rank/): 1 the uniform, 2 the combat helmet on; none, his class's whole armour. */
  rank?: number;
  hips: At;
  pelvis: Turned;
  spine: Turned;
  chest: Turned;
  neck: Turned;
  head: Turned;
  /** The shoulder blades, left then right: lifted, drawn forward. */
  blades?: readonly [readonly [number, number], readonly [number, number]];
  feet: readonly [Foot, Foot];
  /** The rifle: its butt from the right shoulder's joint, the muzzle's way, its right side's, the right elbow's. */
  rifle?: { butt: At; way: At; side: At; elbow: At };
  /** The left hand: under the rifle's fore-end, the elbow that way, or a fist. */
  left?: { fore: At } | Fist;
  right?: Fist;
  /** The left forearm drawn longer by so many metres, the elbow and the arm above it pushed up from a fist on the ground. */
  propped?: number;
  /** The class he is, a marine by default (shared/kit.ts ROLE). */
  role?: number;
  /** The ninja's bow at full draw, the string at his cheek: the way it aims, degrees up. */
  bow?: { up: number };
  /** The katana in the right fist, its blade the way of that fist's thumb; `both`: the left fist behind it on the grip, its elbow that way. */
  katana?: { both?: At };
  /** The most the Hunter's strips swing out from under his belt, radians: kneeling, a raised thigh threw them level. */
  flaps?: number;
  /** Sheathed straight blades he wears (the Hyoko of the night, 2026-12-28), in the body's frame. */
  sheaths?: readonly Sheath[];
  /** The Dictator (src/client/dictator/) in his robes, not a soldier. */
  boss?: boolean;
  /** Anger on his face (face/expression.ts). */
  anger?: number;
}

/** The game's own, put back for a stage that says nothing. */
const SWING = SKIRT.most;
const DEG = Math.PI / 180;
/** A place or a way of the body's frame in the model's own (-z ahead). */
const v = ([x, y, z]: At): Vec3 => [x, y, -z];
const turned = ([left, up, over]: Turned): Quat =>
  mul(mul(axis([0, 1, 0], left * DEG), axis([1, 0, 0], up * DEG)), axis([0, 0, 1], over * DEG));

/** `pose` with the joint `j` turned `q` in the world. */
const set = (pose: Pose, j: number, q: Quat) => {
  pose.rot[j] = PARENT[j] < 0 ? q : mul(inv(solve(pose).rot[PARENT[j]]), q);
};

export const posed = (base: Pose, g: Stage): Pose => {
  let pose: Pose = {
    ...base,
    hips: [g.hips[0], g.hips[1] - 0.98, -g.hips[2]],
    rot: base.rot.map((): Quat => [0, 0, 0, 1]),
  };
  set(pose, J.PELVIS, turned(g.pelvis));
  set(pose, J.SPINE, turned(g.spine));
  set(pose, J.CHEST, turned(g.chest));
  set(pose, J.NECK, turned(g.neck));
  set(pose, J.HEAD, turned(g.head));
  g.blades?.forEach(([up, fore], i) => {
    const s = i ? 1 : -1;
    pose.rot[i ? J.CLAVICLE_R : J.CLAVICLE_L] = mul(
      axis([0, 1, 0], s * fore * DEG),
      axis([0, 0, 1], s * up * DEG),
    );
  });
  g.feet.forEach((f, i) => {
    const [thigh, shin, foot, toe] = i
      ? [J.THIGH_R, J.SHIN_R, J.FOOT_R, J.TOE_R]
      : [J.THIGH_L, J.SHIN_L, J.FOOT_L, J.TOE_L];
    const [a, b] = limb(solve(pose).pos[thigh], v(f.at), v(f.knee));
    set(pose, thigh, a);
    set(pose, shin, b);
    set(pose, foot, turned([f.turn[0], f.turn[1], 0]));
    pose.rot[toe] = axis([1, 0, 0], (f.toes ?? 0) * DEG);
  });
  if (g.rifle) {
    const s = solve(pose);
    const butt = add(s.pos[J.ARM_R], v(g.rifle.butt));
    const way = unit(v(g.rifle.way));
    const side = unit(v(g.rifle.side));
    // Its top square to both.
    const top = unit([
      side[1] * way[2] - side[2] * way[1],
      side[2] * way[0] - side[0] * way[2],
      side[0] * way[1] - side[1] * way[0],
    ]);
    const to = add(butt, way.map(x => x * 30) as Vec3);
    pose = lifted(pose, s, shouldered(butt, to, side, top, 3), 1, 3, false, [
      unit(v(g.rifle.elbow)),
      1,
    ]);
  }
  const fist = (j: number, f: Fist) =>
    wield(pose, solve(pose), j, v(f.at), unit(v(f.thumb)), v(f.elbow));
  if (g.right) {
    fist(J.ARM_R, g.right);
  }
  const grip = g.right;
  if (g.katana?.both && grip) {
    const way = unit(v(grip.thumb));
    const at = add(v(grip.at), way.map(x => -x * BEHIND) as Vec3);
    wield(pose, solve(pose), J.ARM_L, at, way, v(g.katana.both));
  }
  if (!g.left) {
    return pose;
  }
  if ('fore' in g.left) {
    const s = solve(pose);
    const [at, along, up] = foregrip(s.pos[J.HAND_R], s.rot[J.HAND_R], 3);
    wield(
      pose,
      s,
      J.ARM_L,
      at,
      along,
      v(g.left.fore),
      up,
      RIFLE_HOLD,
      [Math.sin(0.785), Math.cos(0.785)],
      false,
      true,
      2,
    );
  } else {
    fist(J.ARM_L, g.left);
  }
  return pose;
};

/** The body `g` drawn close, its hands round a rifle or, `bare`, closed on nothing: its vertices and its joints. */
const body = (g: Stage, role: number, bare: boolean) => {
  const p = {
    ...STILL,
    ...{ id: 2, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, vx: 0, vy: 0, vz: 0, ground: true },
    ...(bare
      ? { ammo: -1, fists: true }
      : g.bow
        ? { ammo: 9, mag: 1 }
        : g.katana
          ? { ammo: -1, wield: true }
          : { ammo: 30, rifle: 120, clip: 20, rifled: true }),
  } as PlayerState;
  if (role === ROLE.HUNTER) {
    // His claws alone: no shoulder cannon, disc, harpoon or wrist laser.
    Object.assign(p, { rail: -1, rifle: -1, flak: -1 });
  }
  SKIRT.most = g.flaps ?? SWING;
  setBoss(g.boss ? p.id : undefined);
  // Shaved, on the skin tone of the picture's soldiers.
  const r = createRunner(p, undefined, 0, { role, body: 0, rank: g.rank, hair: 0, tone: 1 });
  r.pin = pose => {
    const q = posed(pose, g);
    if (!g.bow) {
      return q;
    }
    // The game's own full draw over the staged legs and trunk (ninja/pose.ts).
    const drawn = archer(q, solve(q), 0, g.bow.up * DEG, 1, 1, true);
    r.hold = { ...drawn.hold, draw: 1 };
    return drawn.pose;
  };
  r.noCigar = true;
  r.curls = [1, 1];
  r.mad = g.anger ? 1e3 : 0;
  let out: number[] = [];
  let s: ReturnType<typeof soldier>;
  // His face eased to its expression (Face.update()).
  for (let i = 0; i < 40; i++) {
    r.dt = 0.05;
    out = [];
    s = soldier(out, r, [1, 0, 0], 3, false, true);
  }
  return { out, joints: s!.pos };
};

/** How far round the wrist a hand's triangles lie, metres: past the cuff's own. */
const HAND = 0.2;

/** How far from the arm's bones its sleeve lies, metres. */
const SLEEVE = 0.11;

/** The left arm of `mesh` lengthened from the wrist to the elbow by `by` along the forearm, the upper arm carried with it (Stage.propped); its joints too. */
const prop = (mesh: Float32Array, joints: Vec3[], by: number) => {
  const [arm, elbow, wrist] = [J.ARM_L, J.FOREARM_L, J.HAND_L].map(j => joints[j]);
  const way = unit([elbow[0] - wrist[0], elbow[1] - wrist[1], elbow[2] - wrist[2]]);
  /** How far `p` lies from the bone a to b, and how far along it. */
  const off = (p: Vec3, a: Vec3, b: Vec3) => {
    const d = b.map((x, i) => x - a[i]);
    const t = d.reduce((s, x, i) => s + x * (p[i] - a[i]), 0) / d.reduce((s, x) => s + x * x, 0);
    const k = Math.min(Math.max(t, 0), 1);
    return [Math.hypot(...p.map((x, i) => x - a[i] - k * d[i])), k];
  };
  for (let i = 0; i < mesh.length; i += STRIDE) {
    const p: Vec3 = [mesh[i], mesh[i + 1], mesh[i + 2]];
    const [low, along] = off(p, wrist, elbow);
    const [high] = off(p, elbow, arm);
    if (Math.min(low, high) < SLEEVE) {
      const k = by * (low < high ? along : 1);
      way.forEach((x, a) => (mesh[i + a] += x * k));
    }
  }
  const moved = joints.map((p, j) =>
    j === J.ARM_L || j === J.FOREARM_L ? add(p, way.map(x => x * by) as Vec3) : p,
  );
  return { mesh, joints: moved };
};

/** The drawing layer of a sheath's lacquer and of its metal and cord: past the skin's and the armour's own (mesh.ts), so the picture tells them. */
export const SHEATH_LAYER = { lacquer: 90, metal: 91, cord: 92 } as const;

/** A sheathed blade's triangles: an eight-sided lacquered sheath, flatter than it is wide, its guard, its corded grip. */
const sheathed = ({ from, to, grip, half }: Sheath): number[] => {
  const [a, b] = [v(from), v(to)];
  const way = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
  const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const wide = unit([way[1] * way[1] + way[2] * way[2], -way[0] * way[1], -way[0] * way[2]]);
  const thin: Vec3 = [
    way[1] * wide[2] - way[2] * wide[1],
    way[2] * wide[0] - way[0] * wide[2],
    way[0] * wide[1] - way[1] * wide[0],
  ];
  const out: number[] = [];
  const SIDES = 12;
  const tube = (s0: number, s1: number, w: number, t: number, tone: At, layer: number) => {
    const at = (i: number, s: number): [Vec3, Vec3] => {
      const [c, d] = [Math.cos((i / SIDES) * 2 * Math.PI), Math.sin((i / SIDES) * 2 * Math.PI)];
      return [
        [0, 1, 2].map(k => a[k] + way[k] * s + wide[k] * c * w + thin[k] * d * t) as Vec3,
        unit([0, 1, 2].map(k => wide[k] * c * t + thin[k] * d * w) as Vec3),
      ];
    };
    const put = (p: Vec3, n: Vec3) => out.push(...p, ...n, tone[0], tone[1], layer, tone[2]);
    for (let i = 0; i < SIDES; i++) {
      const [p, q, r, s] = [at(i, s0), at(i + 1, s0), at(i + 1, s1), at(i, s1)];
      for (const [x, n] of [p, q, r, p, r, s]) {
        put(x, n);
      }
      for (const [end, side] of [
        [s0, -1],
        [s1, 1],
      ] as const) {
        const n = way.map(x => x * side) as Vec3;
        put(a.map((x, k) => x + way[k] * end) as Vec3, n);
        put(at(i, end)[0], n);
        put(at(i + 1, end)[0], n);
      }
    }
  };
  const { lacquer, metal, cord } = SHEATH_LAYER;
  tube(0, 0.018, half * 1.05, half * 0.8, [0.6, 0.6, 0.62], metal);
  tube(0.018, grip, half * 0.86, half * 0.62, [0.3, 0.3, 0.34], cord);
  tube(grip, grip + 0.008, half * 2, half * 1.7, [0.6, 0.6, 0.62], metal);
  tube(grip + 0.008, len - 0.03, half, half * 0.62, [0.12, 0.13, 0.17], lacquer);
  tube(len - 0.03, len, half * 1.06, half * 0.68, [0.6, 0.6, 0.62], metal);
  return out;
};

/** The staged soldier's vertices (mesh.ts STRIDE), his jacket pure red so the picture dyes it, and his joints. */
export const drawn = async (g: Stage) => {
  const role = g.role ?? ROLE.MARINE;
  await Promise.all([loadClasses(), loadWeapons()]);
  const { out, joints } = body(g, role, !(g.rifle || g.bow || g.katana));
  for (const sheath of g.sheaths ?? []) {
    out.push(...sheathed(sheath));
  }
  if (!g.rifle || !g.left || 'fore' in g.left) {
    return { mesh: Float32Array.from(out), joints };
  }
  // A left fist off the rifle: the game lays its thumb up a handguard whenever he has one, so that
  // hand is the empty-handed body's.
  const wrist = joints[J.HAND_L];
  const near = (v: number[], i: number) =>
    Math.hypot(v[i] - wrist[0], v[i + 1] - wrist[1], v[i + 2] - wrist[2]) < HAND;
  const part = (v: number[], hand: boolean) => {
    const kept: number[] = [];
    for (let i = 0; i < v.length; i += 3 * STRIDE) {
      if ([0, 1, 2].every(k => near(v, i + k * STRIDE)) === hand) {
        kept.push(...v.slice(i, i + 3 * STRIDE));
      }
    }
    return kept;
  };
  const mesh = [...part(out, false), ...part(body(g, role, true).out, true)];
  const whole = Float32Array.from(mesh);
  return g.propped ? prop(whole, joints, g.propped) : { mesh: whole, joints };
};
