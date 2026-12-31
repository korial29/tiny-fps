// The marine at his sabre of light and his shield (gladius/motion/): the moves pose-report plays by the real rules, and what the
// blade and the shield may not touch.
import { step as arm } from '../../../shared/gun';
import { KITS, ROLE } from '../../../shared/kit';
import { KEY } from '../../../shared/types';
import type { PlayerState } from '../../../shared/types';
import { BLADE, SHIELD } from '../../gladius/data';
import { lensAt } from '../../gladius/bracelet';
import { shieldAxes } from '../../gladius/shield';
import { seatAxes, seatOf } from '../../gladius/sword';
import type { Fend } from '../../katana/ward/state';
import type { Bout } from '../../gladius/motion/state';
import { add, sub } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { JOINT as J, turn } from '../../rig';
import type { Solved } from './angles';
import { between } from './contacts';
import { CONTACT_MARGIN, RADII } from './data';
import { outOf } from './limits';
import type { Violation } from './limits';
import type { Move } from './moves';
import { yard } from './yard';

const { FORWARD, BACK, LEFT, RIGHT, FIRE, GUARD, BLADE: TAKE } = KEY;
const EAST = (3 * Math.PI) / 2;
type Span = readonly [from: number, to: number, keys: number];

/** The weapon's real step each tick with the keys of the `spans` it is in, both in hand from `from` to `to`. */
const plays =
  (walk: number, spans: readonly Span[], [from, to] = [0, Infinity]) =>
  (k: number, p: PlayerState): void => {
    const has = k >= from && k < to;
    [p.blade, p.wield, p.ammo, p.fists] = [has, has, -1, false];
    if (!has) {
      [p.swing, p.guard] = [0, 0];
      return;
    }
    const keys = spans.reduce((all, [a, b, on]) => (k >= a && k < b ? all | on : all), walk);
    arm(
      p,
      { keys: keys | (keys & FIRE ? TAKE : 0), yaw: p.yaw, pitch: 0, seq: k } as never,
      yard,
      0,
      true,
      [],
      KITS[ROLE.MARINE],
    );
  };
const stands = (
  secs: number,
  spans: readonly Span[],
  held?: [number, number],
  fends?: [number, Fend][],
): Move => ({
  ...{ secs, at: [0, 0, 40], yaw: 0, speed: 0, keys: () => 0, once: true },
  ...{ host: plays(0, spans, held), sabre: fends ?? [], draws: !!held && held[0] > 0 },
});
const goes = (keys: number, speed: number, secs: number, guard = false): Move => ({
  ...{ secs, at: [-20, 0, 40], yaw: EAST, speed, keys: () => keys | (guard ? GUARD : 0) },
  ...{ host: plays(keys, guard ? [[0, 1e4, GUARD]] : []), sabre: [] },
});
const on = (at: number, keys = 0): Span => [at, at + 2, FIRE | keys];

/** Everything one after the other, as the pictures show it: ticks. */
export const CHAIN = {
  secs: 9.2,
  held: [20, 515] as [number, number],
  spans: [
    [100, 215, GUARD],
    [262, 300, GUARD],
    on(330),
    on(348),
    on(380),
    on(455, FORWARD),
  ] as Span[],
  fends: [
    [150, 'block'],
    [269, 'parry'],
  ] as [number, Fend][],
};

export const GLADIUS_MOVES: Record<string, Move> = {
  gladready: { ...stands(12, []), once: false },
  gladrun: goes(FORWARD, 7, 3),
  gladback: goes(BACK, 0, 3),
  gladside: goes(RIGHT, 0, 3),
  gladdraw: stands(1.7, [], [20, Infinity]),
  gladstow: stands(1.7, [], [-Infinity, 30]),
  gladguard: { ...stands(12, [[20, 1e4, GUARD]]), once: false },
  gladguardup: stands(2.4, [[20, 90, GUARD]]),
  gladguardwalk: goes(FORWARD, 0, 3, true),
  gladguardside: goes(RIGHT, 0, 3, true),
  gladblock: stands(1.8, [[0, 1e4, GUARD]], undefined, [[40, 'block']]),
  gladparry: stands(1.6, [[20, 1e4, GUARD]], undefined, [[27, 'parry']]),
  // A laser parried out of the ready stance, his guard down: the shield springs open and shut.
  gladdeflect: stands(1.6, [], undefined, [[30, 'parry']]),
  gladslash: stands(1.4, [on(20, RIGHT)]),
  gladreturn: stands(1.4, [on(20, LEFT)]),
  gladthrust: stands(1.3, [on(20, FORWARD)]),
  gladcleave: stands(1.4, [on(20)]),
  // The slash, the steep one, the return cut out of it, as the game chains them (shared/blade.ts chained()); the return, then the slash.
  gladchain: stands(2.4, [on(20, RIGHT), on(36), on(66)]),
  gladchainback: stands(1.9, [on(20, LEFT), on(36)]),
  gladfromguard: stands(1.8, [[10, 50, GUARD], on(50, RIGHT)]),
  gladall: stands(CHAIN.secs, CHAIN.spans, CHAIN.held, CHAIN.fends),
};

/** The blade's root and its point, `open` of the way out. */
export const bladeAt = (s: Solved, open: number): [Vec3, Vec3] => {
  const at = seatOf(s.pos[J.HAND_R], s.rot[J.HAND_R]);
  const [, edge, f] = seatAxes(s.rot[J.HAND_R]);
  const long = BLADE.long * open;
  const back = BLADE.sweep * open * open;
  return [
    add(at, f.map(v => v * BLADE.base) as Vec3),
    [0, 1, 2].map(i => at[i] + f[i] * (BLADE.base + long) - edge[i] * back) as Vec3,
  ];
};
/** The shield's middle and the way it looks, over a sleeve or a plate. */
export const shieldAt = (s: Solved, over: 'sleeve' | 'plate' = 'plate'): [Vec3, Vec3, Vec3[]] => {
  const q = s.rot[J.FOREARM_L];
  const [x, y, z] = lensAt(over);
  const A = shieldAxes(q);
  return [add(s.pos[J.HAND_L], turn(q, [x - SHIELD.off, y, z])), A[2], A];
};

/** What the blade and the shield are in, metres past what they may: the body, the other arm, each other. */
export const clashes = (s: Solved, b: Pick<Bout, 'blade' | 'shield' | 'hilt'>): Violation[] => {
  const out: Violation[] = [];
  const P = s.pos;
  const tell = (name: string, dof: string, sunk: number) => {
    const v = outOf(name, dof, sunk, [-Infinity, 0], 'm');
    if (v && v.over > CONTACT_MARGIN) {
      out.push(v);
    }
  };
  const head = add(P[J.HEAD], turn(s.rot[J.HEAD], [0, 0.1, -0.02]));
  const bodies: [string, Vec3, Vec3, number][] = [
    ['chest', P[J.SPINE], P[J.NECK], RADII.chest],
    ['belly', P[J.PELVIS], P[J.SPINE], RADII.belly],
    ['head', head, head, RADII.head],
    ['thigh.L', P[J.THIGH_L], P[J.SHIN_L], RADII.thigh],
    ['thigh.R', P[J.THIGH_R], P[J.SHIN_R], RADII.thigh],
    ['shin.L', P[J.SHIN_L], P[J.FOOT_L], RADII.shin],
    ['shin.R', P[J.SHIN_R], P[J.FOOT_R], RADII.shin],
  ];
  const [root, tip] = bladeAt(s, b.blade);
  if (b.hilt && b.blade > 0.02) {
    for (const [name, a, z, r] of [
      ...bodies,
      ['arm.L', P[J.ARM_L], P[J.FOREARM_L], 0.05],
      ['forearm.L', P[J.FOREARM_L], P[J.HAND_L], RADII.forearm + 0.02],
    ] as typeof bodies) {
      tell('blade', `in ${name}`, r + BLADE.thick - between(root, tip, a, z));
    }
  }
  if (b.shield > 0.02) {
    const [c, , [r, u]] = shieldAt(s);
    const R = SHIELD.r * b.shield;
    const points = Array.from({ length: 24 }, (_, i) => {
      const a = (i / 24) * 2 * Math.PI;
      return [1, 0.55].map(
        k => c.map((v, n) => v + k * R * (Math.cos(a) * r[n] + Math.sin(a) * u[n])) as Vec3,
      );
    }).flat();
    for (const [name, a, z, rad] of [
      ...bodies,
      ['arm.R', P[J.ARM_R], P[J.FOREARM_R], 0.05],
      ['forearm.R', P[J.FOREARM_R], P[J.HAND_R], RADII.forearm],
    ] as typeof bodies) {
      tell('shield', `in ${name}`, rad - Math.min(...points.map(p => between(p, p, a, z))));
    }
    if (b.hilt && b.blade > 0.02) {
      const near = Array.from({ length: 12 }, (_, i) => {
        const p = root.map((v, n) => v + ((tip[n] - v) * i) / 11) as Vec3;
        return Math.min(...points.map(q => Math.hypot(...sub(p, q))));
      });
      tell('blade', 'in shield', 0.03 - Math.min(...near));
    }
  }
  return out;
};
