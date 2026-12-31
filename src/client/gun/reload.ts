// The animation of the hands on the gun: reload, swap, button presses, the grip and the fingers.
import { CROSSBOW_RELOAD } from '../../shared/crossbow/constants';
import { FLAK_RELOAD } from '../../shared/flak/constants';
import {
  GUN_RELOAD,
  HARPOON_RELOAD,
  RAIL_MAX,
  RAIL_RELOAD,
  RIFLE_RELOAD,
} from '../../shared/constants/guns';
import type { PlayerState } from '../../shared/types';
import { glow as lit } from '../flag/flag';
import { add, aim, dress, place, smooth, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { axis, turn } from '../rig';
import type { Quat } from '../rig';
import type { Out } from '../verts';
import { holdOf, kindOf, tiltOf } from './kinds';
import { clamp } from '../../shared/maths/clamp';
import { tube } from './loft';
import { ease, span } from '../shape/ease';
import type { Station } from './loft';
import { flakFore, shellFrame } from './flak/hold';
import { opening } from './flak/steps';
import { arcing } from './paint';
import { FOREGRIP, RAIL_MUZZLE, SLOTS, SPREAD } from './railgun';
import { RIFLE_GRIP, RIFLE_RISE } from './rifle';
import { CROSSBOW_FORE } from '../ninja/crossbow/hold';
import { ROCKET_FORE } from './rocket/constants';
import {
  CELL_STEPS,
  KNUCKLE,
  PISTOL_OUT,
  PISTOL_SLAP,
  PISTOL_STEPS,
  PRESS,
  RIFLE_OUT,
  RIFLE_SLAP,
  RIFLE_STEPS,
  SEAT,
  STROKE,
  TC,
  TS,
  UP_GRIP,
  UP_WELL,
  WELL,
} from './data/reload';
import type { Steps } from './data/reload';
import { LEHMER, lehmer } from '../../shared/maths/rng';

// The names importers take from here.
export {
  AT_POUCH,
  BROUGHT,
  CELL_STEPS,
  CUES,
  GUN_CUES,
  GUN_ON,
  PISTOL_DROP,
  PISTOL_SLAP,
  PISTOL_STEPS,
  PRESS,
  RAIL_RELEASE,
  RELEASE,
  RIFLE_DROP,
  RIFLE_SLAP,
  RIFLE_STEPS,
  TAKEN,
  TAP,
} from './data/reload';

/** The hands' easing (shape/ease.ts): body, ninja, xeno and soldier take it from here. */
export { ease, span };

/** The moments of a battery's swap for a weapon of `kind` (kindOf()): the pistol's, the rifle's, or the old ones. */
export const stepsOf = (kind: boolean | number): Steps =>
  ({ 0: PISTOL_STEPS, 3: RIFLE_STEPS })[kindOf(kind)] ?? CELL_STEPS;

/**
 * How far through the swap of the gun in hand `p` is, 0 to 1; -1 when it is not swapping. `kin`: the
 * Hunter's harpoon or a ninja's weapon, in the gun's place but timed against HARPOON_RELOAD.
 */
export const swapOf = (
  p: Pick<PlayerState, 'reload' | 'railed' | 'rifled' | 'flaked' | 'rocketed' | 'crossbow'>,
  kin = false,
): number =>
  // The rocket launcher has no reload: its drum loads as it fires (rocket/cycle.ts).
  p.reload && (!p.rocketed || p.crossbow)
    ? 1 -
      p.reload /
        (p.crossbow
          ? CROSSBOW_RELOAD
          : [kin ? HARPOON_RELOAD : GUN_RELOAD, 0, RAIL_RELOAD, RIFLE_RELOAD, FLAK_RELOAD][
              kindOf(p)
            ])
    : -1;

/**
 * The glow of a weapon `t` seconds after it came to hand: dark as it rises, then flickering up to
 * full at `end` (0.6 s; the gun's 1.4 s).
 */
export const power = (t: number, end = 0.6): number =>
  t >= end ? 1 : clamp((t - end / 4) / (end * 0.75)) * (0.65 + 0.35 * Math.sin(t * 95) ** 2);

export const pressAt = (kind: number) => (kind == 2 ? PRESS / 1.4 : PRESS);
/**
 * The selected weapon slot, or -1 when bare-handed or down: 0 the gun, which is also the Hunter's
 * pistol (`sided`) beside his harpoon, 1 the katana, 2 the rail gun, 3 the rifle, 4 the flak
 * shotgun, 5 the rocket launcher (its kindOf()).
 */
export const handOf = (
  p: Pick<
    PlayerState,
    'down' | 'fists' | 'wield' | 'rifled' | 'railed' | 'ammo' | 'sided' | 'flaked' | 'rocketed'
  >,
): number =>
  p.down || p.fists
    ? -1
    : p.wield
      ? 1
      : p.rocketed
        ? 5
        : p.flaked
          ? 4
          : p.rifled
            ? 3
            : p.railed
              ? 2
              : p.sided || p.ammo >= 0
                ? 0
                : -1;

/**
 * A tracker of the weapons each player has had in hand since taking them: true when the weapon in
 * `p`'s hand comes to it for the first time, the only time it is switched on (the user,
 * 2026-11-09). A weapon the player no longer carries (lost going down) is forgotten.
 */
export const firsts = () => {
  const had = new Map<number, Set<number>>();
  return (
    p: Pick<
      PlayerState,
      | 'id'
      | 'ammo'
      | 'fists'
      | 'blade'
      | 'rail'
      | 'rifle'
      | 'down'
      | 'wield'
      | 'rifled'
      | 'railed'
      | 'flak'
      | 'flaked'
      | 'rockets'
      | 'rocketed'
    >,
  ) => {
    const h = had.get(p.id) ?? new Set<number>();
    had.set(p.id, h);
    [
      p.ammo >= 0,
      p.blade,
      (p.rail ?? -1) >= 0,
      (p.rifle ?? -1) >= 0,
      (p.flak ?? -1) >= 0,
      (p.rockets ?? -1) >= 0,
    ].forEach((o, k) => o || h.delete(k));
    const k = handOf(p);
    return k >= 0 && !h.has(k) && !!h.add(k);
  };
};
/**
 * The rail gun's capsule `t` after the gun came to hand, the left hand on it at `at`: turned a
 * quarter of a turn to tune it on (the user, 2026-11-09), radians, as the screw turns it.
 */
export const tune = (t: number, at = PRESS) => -(Math.PI / 2) * ease(span(t, at - 0.03, at + 0.08));
/** The pressing finger `t` after a weapon came to hand, its press at `at`: where it was (0), on the button (1) by `at`, then back. */
export const poke = (t: number, at = PRESS) =>
  t < at ? ease(span(t, at - 0.16, at)) : 1 - ease(span(t, at + 0.08, at + 0.24));

/**
 * Each weapon's button by kind (the gun, the katana, the rail gun, the rifle), in its model space,
 * on its left flank, in sight, for the left index: its foot, the way it faces, how far it stands
 * out. The katana's on the top of its grip, under the right thumb.
 */
export const BUTTONS: [Vec3, Vec3, number][] = [
  [[-0.0405, 0.08, -0.02], unit([-0.86, -0.5, 0]), 0.002],
  [[-0.0036, 0.013, -0.02], unit([-0.3, 0.95, 0]), 0.003],
  [[-0.0313, 0.08, -0.01], unit([-0.98, -0.2, 0]), 0.002],
  [[-0.0271, 0.08, -0.02], unit([-0.89, 0.45, 0]), 0.002],
  // The flak shotgun has no button: its top lever's thumb pad (flak/fixed.ts), which the right
  // thumb throws to break it open.
  [[0.023, 0.0588, -0.04], unit([0.3, 0.95, 0]), 0.002],
  // Nor has the rocket launcher: the side of its grip, where the thumb rests.
  [[-0.013, 0.03, -0.01], [-1, 0, 0], 0.002],
];
/** The way, in the hand (x toward the thumb, y its back, z the fingers), from the right thumb's middle joint to weapon `kind`'s button: the katana's. */
export const thumbTo = (kind: number): Vec3 => {
  const [foot, n, len] = BUTTONS[kind];
  const [x, y, z] = unit(sub(add(foot, n.map(v => v * len) as Vec3), KNUCKLE));
  return unit([y * TS - z * TC, x, -y * TC - z * TS]);
};
/** Weapon `kind`'s button for a model at `at` with axes [right, up, forward] (model -z forward): its top, and the way it faces. */
export const buttonAt = (kind: number, at: Vec3, [r, u, f]: Vec3[]): Vec3[] => {
  const [foot, n, len] = BUTTONS[kind];
  const w = (p: Vec3, o: Vec3) =>
    [0, 1, 2].map(i => o[i] + r[i] * p[0] + u[i] * p[1] - f[i] * p[2]) as Vec3;
  const top = add(foot, n.map(v => v * len) as Vec3);
  return [w(top, at), unit(w(n, [0, 0, 0]))];
};
const KNOB = dress(
  smooth(
    [
      [0.0035, 0],
      [0.0035, 1],
      [0, 1],
    ],
    8,
  ),
  [1, 1, 1],
);
/** Appends weapon `kind`'s button in model space, pushed in by `push` (0 to 1) of 1.5 mm, its glow `rgb` lit by `light`. */
export const button = (out: Out, kind: number, push: number, light: number, rgb: number[]) => {
  const [foot, n, len] = BUTTONS[kind];
  const from = out.length;
  place(
    out,
    KNOB,
    sub(foot, n.map(v => v * push * 0.0015) as Vec3),
    aim(n, [0, 1, 0]),
    [0, 0, 0],
    [1, 1, len],
    rgb.map(c => c * (0.15 + 0.85 * light)),
  );
  lit(out, from, 1);
};

/** What each player's gun was last drawn at in its swap: the drop is thrown as it passes RELEASE. */
export const swaps = new Map<number, number>();

/**
 * Where the battery or the capsule is at `s` of a swap (0 to 1; -1 none): how far out of its seat
 * along its axis (metres), how far round its axis (radians, the capsule's screw), and how far it
 * tumbles (radians). The old one comes out and goes, the new one comes in, the left hand bringing it.
 */
export const swapped = (s: number, kind: boolean | number, steps = stepsOf(kind)): number[] => {
  if (s < 0) {
    return [0, 0, 0];
  }
  if (kindOf(kind) == 4) {
    // The flak shotgun's shells (flak/steps.ts: shellsOut()), drawn by shellFrame().
    return [0, 0, 0];
  }
  if (steps !== CELL_STEPS && kindOf(kind) != 2) {
    // It comes out faster and faster, the pistol's falling by itself until `release`, the rifle's
    // pulled by the hand until `pulled`, which carries it from there (pulling()); the new one is
    // pushed from the mouth up to `short` of home, and the palm slaps it in (the user, 2026-12-12).
    const { slide, pulled, release, brought, home } = steps;
    const [outs, { short, pushed, jump }] = pulled
      ? [RIFLE_OUT, RIFLE_SLAP]
      : [PISTOL_OUT, PISTOL_SLAP];
    const u = span(s, brought, pushed);
    return s < release
      ? [outs[0] * span(s, slide, pulled ?? release) ** 2, 0, 0]
      : [short * (1 - span(s, home - jump, home)) + (outs[1] - short) * (1 - u * (2 - u)), 0, 0];
  }
  if (kindOf(kind) != 2) {
    const { slide, release, brought, home } = steps;
    // Slid 10 cm out down the grip and let go at RELEASE (drops.ts has it then); the new one, from
    // the hand, up into it from 5 cm by 0.54, 12 mm short of home, held there, then slapped home by
    // the palm at TAP, a jump in the last instant (the user, 2026-11-09).
    return s < release
      ? [0.1 * ease(span(s, slide, release)), 0, 0]
      : [
          0.012 * (1 - span(s, home - 0.012, home)) + 0.038 * (1 - ease(span(s, brought, 0.54))),
          0,
          0,
        ];
  }
  // It unscrews itself a turn and a half and jumps up spinning; then the hand brings a new one
  // down onto the socket and screws it in, three turns of the wrist.
  return s < 0.42
    ? [
        0.02 * ease(span(s, 0.1, 0.28)) + 0.35 * span(s, 0.28, 0.42) ** 1.5,
        -3 * Math.PI * ease(span(s, 0.1, 0.28)) - 9 * span(s, 0.28, 0.42),
        2.5 * span(s, 0.28, 0.42),
      ]
    : [0.09 * (1 - ease(span(s, 0.42, 0.58))) + 0.03 * (1 - span(s, 0.58, 0.88)), screwed(s)[0], 0];
};

/** The palm on the battery of a weapon of `kind` (the pistol's, the rifle's) at `s` of its reload: how far off its foot (metres), and how flat the hand is, 0 to 1. */
export const palming = (s: number, kind = 0): [number, number] => {
  const { flat, off, drop, strike, sharp } = kind ? RIFLE_SLAP : PISTOL_SLAP;
  const { home } = stepsOf(kind);
  return [
    off * ease(span(s, drop[0], drop[1])) * (1 - span(s, home - strike, home) ** sharp),
    ease(span(s, flat[0], flat[1])),
  ];
};

/**
 * The screwing of a new capsule at `s` of a swap: how far round it still is (radians, to 0 when it
 * is in), and how far the wrist has turned from where it took hold: with it through each stroke,
 * then back while the fingers let go.
 */
export const screwed = (s: number): number[] => {
  const u = span(s, 0.58, 0.88);
  const k = Math.min(Math.floor(u * 3), 2);
  const f = u * 3 - k;
  const turn = ease(f / 0.6);
  return [STROKE * (3 - k - turn), -STROKE * (f < 0.6 ? turn : 1 - ease((f - 0.6) / 0.4))];
};

/**
 * The frame of the battery (the capsule when `rail`) of a gun whose grip is at `at` and whose axes
 * are `ax`, `k` times its size, at `s` of a swap: its foot (base) and its axes, its forward along
 * the grip (up). `well`: where the rifle's cell sits, or the ninja's crossbow's battery (CROSSBOW_WELL).
 */
export const loadFrame = (
  at: Vec3,
  ax: Vec3[],
  kind: boolean | number,
  s = -1,
  k = 1,
  i = 0,
  tuned = 0,
  steps?: Steps,
  well = WELL,
): [Vec3, Vec3[]] => {
  const [r, u, f] = ax;
  const w = kindOf(kind);
  if (w == 4) {
    // The flak shotgun's two shells at its breech, tipped open with its barrels.
    return shellFrame(at, ax, s, k);
  }
  const rail = w == 2;
  const [c, sn] = rail ? [0, 1] : w == 3 ? UP_WELL : UP_GRIP;
  const [fo, up, xo = 0, back = 0, side = 0] = rail ? SLOTS[i] : w == 3 ? well : SEAT;
  const [out, screw, tumble] = swapped(s, w, steps);
  const twist = screw + tuned;
  // Forward up the grip (up), up across it: a turn about the gun's right.
  const fw = [0, 1, 2].map(i => f[i] * c + u[i] * sn) as Vec3;
  let uw = [0, 1, 2].map(i => u[i] * c - f[i] * sn) as Vec3;
  let rw = r;
  // The screw turns it about its own axis, the throw tips it over about the gun's right.
  const [tc, ts] = [Math.cos(twist), Math.sin(twist)];
  [rw, uw] = [
    rw.map((v, i) => v * tc + uw[i] * ts) as Vec3,
    uw.map((v, i) => v * tc - rw[i] * ts) as Vec3,
  ];
  const [bc, bs] = [Math.cos(tumble), Math.sin(tumble)];
  const fw2 = fw.map((v, i) => v * bc + uw[i] * bs) as Vec3;
  uw = uw.map((v, i) => v * bc - fw[i] * bs) as Vec3;
  const foot = [0, 1, 2].map(
    i => at[i] + k * (r[i] * xo + f[i] * fo + u[i] * up + fw[i] * (rail ? out : -out)),
  ) as Vec3;
  // A flank cell lies along the gun: turned about the gun's right, then about its forward.
  const [qb, qs] = [axis(r, back), axis(f, side)];
  return [foot, [rw, uw, fw2].map(v => turn(qs, turn(qb, v)))];
};

/**
 * The spark between the electrodes' tips at the time `t` (s), in model space: a thin glowing line
 * through four jagged points, a new shape 30 times a second.
 */
export const arc = (t: number): number[] => {
  const next = lehmer((Math.floor(t * 30) % 9973) + 1);
  const rnd = () => (next() / LEHMER) * 2 - 1;
  const f = -RAIL_MUZZLE[2];
  const out: number[] = [];
  const st = [-1, -0.5, 0, 0.5, 1].map((k, i): Station => {
    const j = i % 4 ? 0.014 : 0;
    return [f + rnd() * j, RAIL_MUZZLE[1] + k * SPREAD * 0.85, 0.0022, 0.0022, rnd() * j];
  });
  tube(out, st, 3, arcing);
  return out;
};

/**
 * Where the left hand holds a rail gun whose grip is at `at` and whose axes are [right, up,
 * forward]: the middle of its front grip, and the way the grip runs from its foot up to the barrel,
 * which the thumb points along (see wield() in body.ts). For the laser rifle (`kind` 3): under its
 * handguard, the thumb along it, and the way the hand goes, across under it to its right.
 */
export const fore = (
  at: Vec3,
  [r, u, f]: Vec3[],
  kind: boolean | number = 2,
  swap = -1,
  crossbow = false,
): [Vec3, Vec3, Vec3?] => {
  if (kindOf(kind) == 4) {
    // The flak shotgun's fore-end, carried as the rifle's handguard, tipping down with the barrels
    // as they break open (`swap` of a reload).
    const [p, d] = flakFore(at, [r, u, f], opening(swap));
    return [p, d, r];
  }
  const rifle = kindOf(kind) == 3;
  const g = crossbow
    ? CROSSBOW_FORE
    : rifle
      ? RIFLE_GRIP
      : kindOf(kind) == 5
        ? ROCKET_FORE
        : FOREGRIP;
  const p = [0, 1, 2].map(i => at[i] + r[i] * g[0] + u[i] * g[1] - f[i] * g[2]) as Vec3;
  // The rifle's handguard is carried from under it, the palm up: the thumb along it on its left,
  // the hand square across under it and the fingers up its right side.
  return rifle
    ? [p, unit([0, 1, 2].map(i => f[i] + (crossbow ? 0 : RIFLE_RISE) * u[i]) as Vec3), r]
    : [p, unit([0, 1, 2].map(i => u[i] - 0.19 * f[i]) as Vec3)];
};

/** fore() for the hand at `pos` turned by `q`, which holds the grip. */
export const foregrip = (
  pos: Vec3,
  q: Quat,
  kind: boolean | number = 2,
  swap = -1,
  crossbow = false,
) => fore(grip(pos, q, kind), axes(q, kind), kind, swap, crossbow);

/** The rail gun's lightning left as the counters show it: 99 when full (of `max`, a load by default), 0 when spent. */
export const charge = (rail: number, max = RAIL_MAX): number =>
  Math.ceil((Math.max(rail, 0) * 99) / max);

/** The electrodes' tips of a gun whose grip is at `at` and whose axes are [right, up, forward]. */
export const electrodes = (at: Vec3, [, u, f]: Vec3[]): Vec3[] =>
  [-1, 1].map(
    s =>
      [0, 1, 2].map(
        i => at[i] + u[i] * (RAIL_MUZZLE[1] + s * SPREAD) - f[i] * RAIL_MUZZLE[2],
      ) as Vec3,
  );

/** The gun's axes [right, up, forward] for a hand turned by `q` (see body.ts: its thumb is the hand's -z, the back of the hand its x, its fingers its -y), the grip tilted in it as a weapon of `kind` is (tiltOf()). */
export const axes = (q: Quat, kind: boolean | number = 0): Vec3[] => {
  const [th, back, fing] = [turn(q, [0, 0, -1]), turn(q, [1, 0, 0]), turn(q, [0, -1, 0])];
  const [s, c] = tiltOf(kind);
  return [
    back,
    th.map((v, i) => c * v - s * fing[i]) as Vec3,
    th.map((v, i) => s * v + c * fing[i]) as Vec3,
  ];
};

/** The middle of the grip, for a wrist at `pos`: 8 cm along the fingers and 2 cm toward the palm, or as a weapon of `kind` is held (holdOf()). */
export const grip = (pos: Vec3, q: Quat, kind: boolean | number = 0): Vec3 => {
  const [fing, back] = [turn(q, [0, -1, 0]), turn(q, [1, 0, 0])];
  const [reach, palm] = holdOf(kind);
  return pos.map((v, i) => v + fing[i] * reach - back[i] * palm) as Vec3;
};
