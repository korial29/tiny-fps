import { SWAY, bent } from '../katana';
import { CHITIN_X } from '../xeno';
import { createGait } from '../gait';
import { add } from '../mesh';
import type { Vec3 } from '../mesh';
import { turn as spin } from '../rig';
import { cannonInView, model } from './hunter';
import { CANNON_MUZZLE } from '../hunter';
import { floorOf } from './motion';
import { kindOf, tip } from '../gun';
import type { World } from '../../shared/world';
import { holster } from './aim';
import { drawOf } from './draw';
import { poseOf } from './pose';
import { createState } from './state';
import type { Body } from './types';
import { updateOf } from './update';

export const createBody = (world?: World): Body => {
  const st = createState(world);
  const pose = poseOf(st);
  return {
    get id() {
      return st.me?.id ?? -1;
    },
    update: updateOf(st),
    pose,
    wear(b, t, n = false, x = false, h = false) {
      [st.tone, st.ninja, st.xeno] = [x ? CHITIN_X : t, n, x];
      st.hunter = h;
      if (b != st.build) {
        // Her own skeleton: a gait of its own, in the pose of the player at once.
        [st.build, st.gait] = [b, createGait(0, b)];
        if (st.me) {
          st.gait.update(st.me, 0, world && floorOf(world, st.me.y));
        }
      }
    },
    draw: drawOf(st, pose),
    aim(t) {
      const l = Math.hypot(...t);
      st.target = l < 3 ? (l ? (t.map(v => (v * 3) / l) as Vec3) : [0, 0, 3]) : t;
    },
    muzzle: () => {
      if (st.railed) {
        // The shoulder cannon's muzzle, where its shots are seen to leave.
        const [hinge, q] = cannonInView(st.cannon, st.target);
        return add(hinge, model(spin(q, CANNON_MUZZLE)));
      }
      if (st.bow) {
        // The ninja's arrow leaves from its head on the string (ninja/view.ts).
        return st.bow.tip;
      }
      return tip(...holster(st), st.me ? kindOf(st.me) : 0, st.hunter && !!st.me?.sided);
    },
    spun: () => (st.me && st.prog >= 0 ? SWAY * bent(st.me, st.prog)[0] * st.w.blade : 0),
    parried: () => (st.parry = 0),
    palms: st.palms,
    get steps() {
      return st.gait.steps;
    },
    get plant() {
      return st.gait.plant;
    },
    get phase() {
      return st.gait.phase;
    },
  };
};
