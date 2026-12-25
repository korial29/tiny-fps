// The Dictator's acts drawn (docs/BOSS.md; the user, 2026-12-24: paused on one knee, stunned as in
// DOOM, executed, up again in fury): laid over his plain stance by soldier/stance.ts, which costs
// nothing outside them. The scenes are in scenes.ts, their numbers in data.ts, their clock in deed.ts.
import { ACT } from '../../../shared/boss/data';
import { GATHER_WARN } from '../../../shared/boss/acts';
import { TICK_HZ } from '../../../shared/constants/core';
import { EXEC } from '../../../shared/constants/health';
import type { PlayerState } from '../../../shared/types';
import { inv } from '../../body/constants';
import { JOINT as J, axis, slerp, solve, turn } from '../../rig';
import type { Pose } from '../../rig';
import type { Vec3 } from '../../mesh';
import { ease, span } from '../../shape/ease';
import { embody } from './body';
import type { Body } from './body';
import { EXECUTED, RISE, STAND } from './data';
import { kneels } from './deed';
import type { Deed } from './deed';
import { bump, eased } from './life';
import { EXECUTION } from './moment';
import { SCENES } from './scenes';
import { cried, gripping, hauling, lifting, receiving } from './shell-hands';
import { CASTS } from './timings';

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** STAND with the gait's own hips and feet, which he goes down from and gets up to: none slides. */
const standing = (live: Pose): Body => {
  const s = solve(live);
  const back = inv(axis([0, 1, 0], live.yaw));
  const at = (j: number) => turn(back, [0, 1, 2].map(i => s.pos[j][i] - live.at[i]) as Vec3);
  const leg = (thigh: number, own: number[]) => {
    const [hip, knee, ankle] = [at(thigh), at(thigh + 1), at(thigh + 2)];
    const out = [0, 1, 2].map(i => 2 * knee[i] - (hip[i] + ankle[i]) / 2);
    const fore = turn(back, turn(s.rot[thigh + 2], [0, 0, -1]));
    const yaw = Math.atan2(-fore[0], -fore[2]);
    return [
      ...ankle,
      out[0],
      out[1],
      out[2] - 0.3,
      -Math.asin(Math.max(-1, Math.min(1, fore[1]))),
      0,
      yaw,
      own[9],
    ];
  };
  return {
    ...STAND,
    hips: at(J.PELVIS),
    legL: leg(J.THIGH_L, STAND.legL),
    legR: leg(J.THIGH_R, STAND.legR),
  };
};

/** What the deed is played with: his killer's feet, the execution's ticks (Runner.doom), by the fists. */
interface With {
  killer?: Vec3;
  doom?: number;
  fist?: boolean;
}

/** The pose of the deed `d` over his plain one, `live`: `p` as drawn. */
export const acting = (live: Pose, d: Deed, p: PlayerState, w: With): Pose => {
  const scene = SCENES[d.scene];
  d.fist = d.scene === EXECUTION ? !!w.fist : d.fist;
  let to = live;
  if (scene) {
    const e = w.doom ?? EXEC.TICKS - (p.lock ?? EXEC.TICKS);
    if (w.killer && p.lock) {
      const [dx, dz] = [w.killer[0] - p.x, w.killer[2] - p.z];
      d.yaw = wrap(Math.atan2(-dx, -dz) - live.yaw) * ease(e / EXECUTED.turn);
    }
    // Thrown down as he was turned; he faces ahead again as he gets up.
    const yaw = d.felled
      ? d.yaw * (1 - ease(span(d.t, RISE.floored[1], RISE.floored[2] + 0.4)))
      : d.yaw;
    const blade = !!p.wield;
    to = embody(
      live,
      scene({
        ...{ t: d.t, left: d.left, stand: standing(live), blade, felled: d.felled, e },
        armed: !blade && !!(p.rocketed || p.railed || p.rifled || p.flaked),
        ...{ fist: d.fist, fell: d.fell, after: d.after, told: d.told, bolts: d.bolts },
        shelled: d.shelled,
        throws: d.throws.map(b => ({ ...b, off: wrap(b.yaw - live.yaw) })),
      }),
      yaw,
    );
  }
  const k = ease(d.t / d.over);
  const { from } = d;
  if (k >= 1 || !from) {
    return to;
  }
  return {
    ...to,
    yaw: from.yaw + wrap(to.yaw - from.yaw) * k,
    hips: to.hips.map((v, i) => from.hips[i] + (v - from.hips[i]) * k) as Vec3,
    rot: to.rot.map((q, j) => slerp(from.rot[j], q, k)),
  };
};

/** How closed his hands are in the deed (left, right), or undefined: as his weapon and his gait have them. */
export const fistsOf = (d: Deed, p: PlayerState): [number, number] | undefined => {
  const hand = HANDS[d.scene]?.(d);
  const held = p.wield || p.rocketed || p.railed || p.rifled || p.flaked;
  return hand && [hand[0], held ? 0.9 : hand[1]];
};

/** A hand calling the lightning: shut as he gathers a volley, thrown open as it falls. */
const clawed = (d: Deed, late: number): number =>
  Math.max(
    0.08,
    0.3 +
      0.4 *
        Math.max(
          0,
          ...d.told.map(at => bump(d.t - late, at + CASTS.gather[0], at + CASTS.gather[1])),
        ) -
      0.3 * Math.max(0, ...d.bolts.map(at => bump(d.t - late, at, at + 0.45))),
  );

/** In the air: open as he hangs, all but slack when he is spent. */
const hanging = (d: Deed): [number, number] => [
  0.16 + 0.08 * Math.sin(1.9 * d.t),
  0.2 + 0.09 * Math.sin(1.4 * d.t + 2),
];
const slack = (d: Deed): [number, number] => [
  0.34 + 0.06 * Math.sin(1.3 * d.t),
  0.38 + 0.06 * Math.sin(1.7 * d.t + 1),
];

/** How closed the hands are, by scene: slack when stunned, clutching at the blow, fists then open wide in fury. */
const HANDS: Record<number, (d: Deed) => [number, number]> = {
  [ACT.KNEEL]: () => [0.3, 0.55],
  // In the air: half shut as he calls.
  [ACT.HOVER]: hanging,
  [ACT.ORBS]: gripping,
  [ACT.CAST]: d => [clawed(d, 0.02), clawed(d, 0)],
  [ACT.SINK]: slack,
  [ACT.GATHER]: receiving,
  // Both hands on the hilt; along the blade the left one is open; swinging in the run, a fist.
  [ACT.WINDUP]: () => [0.9, 0.9],
  [ACT.HEAVY]: () => [0.9, 0.9],
  [ACT.REST]: d => [0.5 + 0.08 * Math.sin(1.6 * d.t), 0.6],
  [ACT.AIM]: d => [0.12 + 0.05 * Math.sin(2.1 * d.t), 0.9],
  [ACT.CHARGE]: () => [0.85, 0.9],
  [ACT.BROKEN]: d => [0.24 + 0.08 * Math.sin(2.3 * d.t), 0.33 + 0.07 * Math.sin(1.7 * d.t + 1)],
  [ACT.RISE]: d => {
    const u = Number.isFinite(d.left) ? RISE.length - d.left : d.t;
    if (d.shelled) {
      return lifting(u);
    }
    const low = d.felled ? 1 - span(d.t, 0.8, 1.05) : 0;
    const open = span(u, RISE.open[0], RISE.open[0] + 0.12);
    return [1 - 0.8 * low - 0.72 * open, 1 - 0.85 * low - 0.64 * open];
  },
  [EXECUTION]: d => [
    0.3 + 0.5 * span(d.t, 0.6, 0.7),
    0.28 + 0.55 * span(d.t, 0.58, 0.68) - 0.5 * span(d.t, 0.95, 1.2),
  ],
};

/** His face in the deed: how much it hurts, how much he shouts, 0 to 1. */
export const faceOf = (d: Deed): [pain: number, shout: number] => {
  if (d.scene === ACT.RISE) {
    const u = Number.isFinite(d.left) ? RISE.length - d.left : d.t;
    if (d.shelled) {
      return hauling(d, u);
    }
    return [d.felled ? 1 - span(d.t, 0.6, 1) : 0, span(u, RISE.coil[1], RISE.open[0])];
  }
  const [pain, shout] = FACES[d.scene]?.(d) ?? [0, 0];
  if (pain || shout) {
    return [pain, shout];
  }
  return kneels(d) ? [d.scene === ACT.KNEEL ? 0.75 : 1, 0] : [0, 0];
};

/** His face in the storm and with the blade, by scene. */
const FACES: Record<number, (d: Deed) => [number, number]> = {
  [ACT.CAST]: d => [
    0,
    0.35 + 0.65 * Math.max(0, ...d.bolts.map(at => bump(d.t, at - 0.1, at + 0.5))),
  ],
  [ACT.SINK]: () => [0.7, 0],
  // In his shell: a shout at each throw; as the light comes, eased, then his teeth shut on it.
  [ACT.ORBS]: d => [0, 0.12 + 0.8 * cried(d)],
  [ACT.GATHER]: d => [0.3 * eased(d.left, [GATHER_WARN / TICK_HZ, 0.62]), 0.8 * cried(d)],
  [ACT.HEAVY]: d => [0, 1 - span(d.t, 0.18, 0.33)],
  [ACT.REST]: () => [0.45, 0],
  [ACT.CHARGE]: d => [0, span(d.t, 0, 0.15)],
};

/** The killer of him on his knees, `e` ticks in: his first cut aimed down at him (EXECUTED.aim). */
export const lowered = (p: PlayerState, e: number): PlayerState => {
  const [by, a, b, c, d] = EXECUTED.aim;
  return { ...p, pitch: p.pitch - by * ease(span(e, a, b)) * (1 - ease(span(e, c, d))) };
};
