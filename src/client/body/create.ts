// The own player's body in first person, free-running style: the runners' skin (skin.ts) on the rig
// (rig.ts), posed by its own gait (gait.ts) from the predicted state and seen from its head, which
// is left out. The gait gives the stride, the trunk and the feet it plants. Here the body is moved
// so that its head sits at the camera, leaned with the look, the legs are solved again onto the
// planted feet and the hands are put on goals placed in the view: the frame edges on a run, the
// ledge on a hang, the wall on a wall-run. Drawn by the renderer over a cleared depth, like a view
// model. No DOM, pure but for the state it keeps.

import { SWAY, bentOwn, rolled } from '../katana/progress';
import { rebuffed, rollOf, shielded } from '../gladius/motion/state';
import { block } from '../katana/stop';
import { wardRoll } from '../katana/ward/pose';
import { fend } from '../katana/ward/state';
import { createGait } from '../gait/create';
import { THROWN, bombIn, hookIn } from '../ninja/wind';
import { add, basis } from '../mesh';
import type { Vec3 } from '../mesh';
import { skeletonOf, turn as spin } from '../rig';
import { cannonInView, model } from './hunter';
import { headOf } from './head';
import { CANNON_MUZZLE } from '../hunter/constants';
import { floorOf } from './motion';
import { kindOf } from '../gun/kinds';
import { tip } from '../gun/held';
import type { World } from '../../shared/world';
import { holster } from './aim';
import { drawOf } from './draw';
import { poseOf } from './pose';
import { createState } from './state';
import type { Body } from './types';
import { updateOf } from './update';
import { CHITIN_X } from '../xeno/data/common';
import { kit } from '../classes/kit';

/** How fast the gun follows a change of the distance aimed at (a stair's edge, then the sky), per second. */
const AIM_EASE = 8;

export const createBody = (world?: World): Body => {
  const st = createState(world);
  const pose = poseOf(st);
  return {
    get id() {
      return st.me?.id ?? -1;
    },
    get me() {
      return st.told;
    },
    update: updateOf(st),
    pose,
    wear(b, t, n = false, x = false, h = false, rank) {
      [st.tone, st.ninja, st.xeno] = [x ? CHITIN_X : t, n, x];
      [st.hunter, st.rank] = [h, rank];
      // Its own skeleton (skeletonOf(): hers, or the xeno's longer arms, the user 2026-12-08):
      // a gait of its own, in the pose of the player at once.
      const k = skeletonOf(b, x);
      if (b != st.build || k != st.skeleton) {
        [st.build, st.skeleton, st.gait] = [b, k, createGait(0, k, false, true)];
        if (st.me) {
          st.gait.update(st.me, 0, world && floorOf(world, st.me.y));
        }
      }
    },
    draw: drawOf(st, pose),
    halt(seconds) {
      st.halt.left = Math.max(st.halt.left, seconds);
    },
    aim(t, dt = Infinity) {
      const l = Math.hypot(...t);
      const near = 1 / Math.max(l, 3);
      const was = 1 / Math.hypot(...st.target);
      // By the inverse of the distance: the gun's turn toward the crosshair goes with it.
      const k = 1 / (near + (was - near) * Math.exp(-AIM_EASE * dt));
      st.target = l ? (t.map(v => (v * k) / l) as Vec3) : [0, 0, k];
    },
    muzzle: () => {
      if (st.railed) {
        // The shoulder cannon's muzzle, where its shots are seen to leave.
        const [hinge, q] = cannonInView(st.cannon, st.target);
        return add(hinge, model(spin(q, CANNON_MUZZLE)));
      }
      if (st.wristMuzzle) {
        return st.wristMuzzle;
      }
      if (st.bow) {
        // The ninja's arrow leaves from its head on the string (ninja/view.ts).
        return st.bow.tip;
      }
      if (st.hook) {
        // The kusarigama's chain leaves from the left fist (ninja/kusarigama/view.ts).
        return st.hook.tip;
      }
      if (st.ninja && st.me && bombIn(st.me)) {
        // A bomb leaves from the hand that lets go of it.
        return kit.ninja.releaseOf(kit.ninja.OWN[st.wind.kind] ?? kit.ninja.OWN[THROWN.BOMB]);
      }
      if (st.me?.crossbow) {
        return kit.ninja.crossbowMouth(...holster(st));
      }
      return tip(...holster(st), st.me ? kindOf(st.me) : 0, st.hunter && !!st.me?.sided);
    },
    head: () => headOf(st),
    spun: () =>
      st.me && st.prog >= 0 ? SWAY * bentOwn(st.me, st.prog, st.flow)[0] * st.w.blade : 0,
    tilt: () => {
      if (st.bout && !st.laid) {
        return rollOf(st.bout);
      }
      const met = st.hunter || st.prog >= 0 ? 0 : wardRoll(st.ward);
      return st.me ? (rolled(st.me, st.prog, st.flow) + met) * st.w.blade : 0;
    },
    parried: met => {
      if (st.bout) {
        shielded(st.bout, met ?? 'parry');
      } else if (met) {
        fend(st.ward, met);
      } else {
        st.parry = 0;
      }
    },
    blocked: () => (st.bout ? rebuffed(st.bout) : block(st.flow)),
    grip: k => (st.held = k),
    lay: laid => (st.laid = laid),
    chain: out => (st.chained = out),
    whirl(out, eye, yaw, pitch, arc) {
      if (!st.me || !st.hook || !hookIn(st.me)) {
        return;
      }
      if (arc) {
        kit.ninja.streak(out, st.me, st.reel);
        return;
      }
      const [r, u, f] = basis(yaw, pitch);
      const [a, b, c] = st.hook.swing;
      const hand = eye.map((v, i) => v + r[i] * a + u[i] * b + f[i] * c) as Vec3;
      kit.ninja.whirling(out, st.me, st.reel, hand, eye, true, world);
    },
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
