import { FALL } from '../../shared/types';
import type { Vec3 } from '../mesh';
import { JOINT as J, axis, mul, slerp, turn } from '../rig';
import type { Quat } from '../rig';
import { damp } from './spring';
import {
  ANKLE_IN,
  ANKLE_OUT,
  LEG,
  SHORT,
  SOLE,
  TAU,
  X,
  Y,
  Z,
  arc,
  clamp,
  ease,
  inv,
  kneePole,
  limb,
  low,
  roll,
} from './maths';
import { FALLS, FK, IDENT, MOVE, MOVES, SIT, SWIM_PITCH, fk, keyed, tipped } from './moves';
import {
  BANK,
  BREATH,
  FIDGETS,
  DIP,
  FISTS,
  GIVE,
  CLEAR,
  FLEX,
  HY,
  KA,
  KAMAE,
  KR,
  LEAN,
  LOW,
  LOW_GUARD,
  W,
  YAW,
} from './constants';
import { SHIFT, SHRUG, checks } from './fidget';
import { STAGGERED, UPRIGHT } from '../ready/data';
import { poised, readyArms, readyHips, readyNeck, readyTrunk } from '../ready/trunk';
import type { State } from './state';
import type { Foot } from './types';
import { reach } from './reach';
import { GUN_ALIVE, GUN_DROP, GUN_KNEE, GUN_LEAN } from './data/gun';
import { braced, gunHead, gunHips, gunTrunk } from './gun';
import { wallRow, wallTwist } from './wallrun';
import { slideTwist } from './slide';
import { bornePose } from './borne';
import { leapPose, leapRow } from './leap';
import { kickPush } from './kick';
import { landPose } from './land';
import { vaultPose } from './vault';
import { ledgeHips, ledgeRow } from './ledge';
import { floorPose } from './floor';
import { balanceOf, staggerHead, staggerHips, staggerLoose, staggerTrunk } from './stagger';
import { ANKLE_UP } from './data/floor';
import { ANKLE_DOWN } from './data/stagger';

/** The sines of the ankle's turn in and out: past them a leg's lean tips the foot (build()). */
const [SIN_IN, SIN_OUT] = [Math.sin(ANKLE_IN), Math.sin(ANKLE_OUT)];

/**
 * Lays the leg of foot `f` (`n`: 0 left, 1 right) from its hip `hip` under the pelvis (world
 * rotation `pw`, its hinge across `hinge`) into the pose: thigh, shin, foot and toes.
 */
const leg = (me: State, f: Foot, n: number, hip: Vec3, pw: Quat, hinge: Vec3) => {
  const { rot } = me.out;
  const fy = f.fy;
  // A hip sunk to its ankle (a crouch's row laid over the stride after) gives the leg no way to
  // point: it turned about at random from a frame to the next, and the row carried the pop. It
  // points down then.
  const lx = f.x - hip[0];
  const ly = f.y - hip[1];
  const lz = f.z - hip[2];
  const short = Math.max(0, SHORT - Math.sqrt(lx * lx + ly * ly + lz * lz));
  const at: Vec3 = [f.x, f.y - short, f.z];
  const pole = kneePole(hinge, me.yaw, fy, n ? 1 : -1, hip, at);
  let [a, b] = limb(hip, at, pole);
  const [j, side] = n ? [J.THIGH_R, 1] : [J.THIGH_L, -1];
  // In the air the foot's pitch is against the world, whatever the shin does: with the knee
  // folded and the shin thrown back it came up flat against the shin (the user, 2026-11-30:
  // an unnatural angle). An ankle bends no further than FLEX toward the shin: past it the foot
  // goes with the shin. Not a planted foot, which the floor holds.
  let shin = turn(b, me.REST[j + 2]);
  let back = Math.atan2(shin[0] * Math.sin(fy) + shin[2] * Math.cos(fy), -shin[1]);
  let th = f.th;
  // A planted foot under a shin that leans past the ankle's bend (a deep crouch's foot left
  // behind) comes up onto its ball, the heel off the floor; the ankle rises as it rolls. So does
  // one leaving the floor, for as long as its toes still push (tw), and then it lifts on its own.
  const push = f.on ? 1 : f.tw;
  if (push > 0 && th + back > ANKLE_UP[1]) {
    for (let r = 0; r < 2; r++) {
      const t = Math.min(f.th, ANKLE_UP[1] - back);
      const [d0, y0] = roll(th);
      const [d1, y1] = roll(t);
      th = t;
      at[0] -= Math.sin(fy) * (d1 - d0) * push;
      at[1] += (y1 - y0) * push;
      at[2] -= Math.cos(fy) * (d1 - d0) * push;
      [a, b] = limb(hip, at, pole);
      shin = turn(b, me.REST[j + 2]);
      back = Math.atan2(shin[0] * Math.sin(fy) + shin[2] * Math.cos(fy), -shin[1]);
    }
  }
  rot[j] = mul(inv(pw), a);
  rot[j + 1] = mul(inv(a), b);
  // Not near the floor either, where the toes it turns down would go through it (a step
  // taken standing): the limit comes in over the first CLEAR metres the ankle rises.
  const up = ease((f.y - f.tg - SOLE) / CLEAR);
  th = f.on ? th : th + (Math.min(th, FLEX - back) - th) * (1 - f.tw) * up;
  // Nor ever past the ankle's bend, near the floor or not: the foot that left a deep crouch's
  // floor on its ball goes on from there.
  th = Math.min(th, ANKLE_UP[1] - back);
  // Nor pointed past its other end as a bump throws the hips off a wide stance's back foot.
  th = me.stagger.t >= 0 ? Math.max(th, ANKLE_DOWN - back) : th;
  // A leg that leans out or in further than the ankle turns tips the foot onto its edge.
  // The sole's across is (cos fy, 0, -sin fy) whatever its pitch; the shin's up is -shin.
  const sole = mul(axis(Y, fy), axis(X, th));
  const lean = (shin[2] * Math.sin(fy) - shin[0] * Math.cos(fy)) / -me.REST[j + 2][1];
  // Only past the range is the angle read: asin is not cheap.
  const tip = -side * lean;
  const edge =
    tip > SIN_IN || tip < -SIN_OUT
      ? side *
        (Math.asin(clamp(tip, -1, 1)) - clamp(Math.asin(clamp(tip, -1, 1)), -ANKLE_OUT, ANKLE_IN))
      : 0;
  rot[j + 2] = mul(inv(b), edge ? mul(sole, axis(Z, edge)) : sole);
  rot[j + 3] = axis(X, th < 0 ? -th * f.tw : 0);
};

export const build = (me: State) => {
  const { rot } = me.out;
  const g = me.gate;
  const sw = (k: number) => me.sp[W + 2 * k];
  const [lean, bank, yo, dip, crouch] = [
    me.sp[LEAN],
    me.sp[BANK],
    me.sp[YAW],
    me.sp[DIP],
    me.sp[LOW],
  ];
  const [c1, c2] = [Math.cos(TAU * me.ph), Math.cos(2 * TAU * me.ph)];
  // Positive turns about z lean to the left; negative about x lean forward.
  const side = Math.cos(TAU * (me.ph - (1 + me.duty) / 2));
  const idle = 1 - g;
  // Standing still, the weight goes onto one leg now and then: the hips over it, the other side
  // of the pelvis down (SHIFT); or the shoulders roll up, forward and back (SHRUG).

  // The class's combat-ready stance, over the plain guard as much as he stands in it (ready/).
  const poise = poised(me);
  const rd = poise.w;
  // Thrown by a bump, the hips leave its depth and its turn: the legs could not follow them.
  const footed = rd * (1 - STAGGERED * Math.min(1, balanceOf(me.stagger)));
  // His own sway goes from leg to leg already: a gesture's shift adds less to it.
  const wt = me.fid.kind == SHIFT ? me.fid.k * me.fid.side * idle * (1 - 0.65 * rd) : 0;
  const st = me.stance;
  const shrug = me.fid.kind == SHRUG ? me.fid.k * idle * (st ? 1 + (st.shrug - 1) * rd : 1) : 0;
  const [rise, back] = [Math.sin(Math.PI * me.fid.u), Math.sin(TAU * me.fid.u)].map(v => v * shrug);
  const obl = me.P.po * g * side + FIDGETS.tip * wt;
  const tilt = me.P.pt + me.who[3] + me.P.pa * g * c2;
  const turn_ = (me.P.cc + me.P.pr) * g * c1;
  // In faster than out: a second harmonic leans the wave.
  const wave = TAU * BREATH[0] * me.time + me.who[1] * 5;
  const even = Math.sin(wave) + 0.25 * Math.sin(2 * wave);
  const air = idle * even * (1 - rd) + poise.air * rd;
  const breath = air * BREATH[1];
  const shift = idle * 0.012 * Math.sin(TAU * 0.17 * me.time + me.who[1] * 9);
  const ken = me.sp[me.KEN];
  // A bump's catching steps keep the guard's lean: they are no stride (stagger.ts).
  const bow = me.bow * (1 - (1 - KAMAE[2]) * ken) + LOW_GUARD[2] * me.sp[me.BARE];
  const guard =
    Math.max(idle, Math.min(1, balanceOf(me.stagger))) * bow * (1 - rd) +
    (st
      ? st.lean * rd * (1 - UPRIGHT[2] * ease((Math.abs(me.pitch) - UPRIGHT[0]) / UPRIGHT[1]))
      : 0);
  // Braced at a bunker's gun, as others see him (gun.ts).
  const post = braced(me);
  const hipX = me.P.sw * g * side + shift + FIDGETS.hip * wt + poise.x + post.x;
  // The chest of a guard leans forward and the hips go back under it: the weight stays over the feet.
  const sit = (st ? 0.3 * guard * (1 - rd) + st.sit * rd : 0.3 * guard) - poise.z + post.back;
  /** The trunk's twist back onto the look, over hips that trail it. */
  const tw = me.sp[me.TRAIL] * me.loose;
  // Each footfall goes up the trunk a moment late: the chest nods and the shoulders drop after it.
  const nod = me.P.pa * g * Math.cos(2 * TAU * (me.ph - 0.09));
  me.out.at[0] = me.at[0];
  me.out.at[1] = me.at[1];
  me.out.at[2] = me.at[2];
  me.out.yaw = me.yaw;

  rot[J.PELVIS] = mul(
    mul(axis(Y, -me.P.pr * g * c1), axis(Z, obl + 0.4 * bank)),
    axis(X, -(tilt + 0.25 * (lean + guard) + 0.3 * crouch + 0.5 * dip)),
  );
  if (st && rd) {
    readyHips(me, rot, footed, st);
  }
  if (post.w) {
    gunHips(me, rot);
  }
  // A bump throws the hips first, before the legs are set under them (stagger.ts).
  staggerHips(me);
  const body = tilt - 0.75 * (lean + guard) - 0.7 * crouch - 0.8 * dip;
  rot[J.SPINE] = mul(
    mul(
      axis(Y, 0.4 * turn_ - 0.3 * yo - 0.45 * tw),
      axis(Z, 0.25 * bank - 0.8 * obl + 0.5 * shift),
    ),
    axis(X, 0.45 * body + breath * 0.5),
  );
  rot[J.CHEST] = mul(
    mul(
      axis(Y, 0.6 * turn_ - 0.3 * yo - 0.55 * tw),
      axis(Z, 0.25 * bank - 0.8 * obl - 0.5 * shift),
    ),
    axis(X, 0.55 * body + breath - 0.5 * nod + FIDGETS.lift * rise),
  );
  if (st && rd) {
    readyTrunk(me, rot, rd, st);
  }
  const bare = idle * me.sp[me.BARE];
  [-1, 1].forEach(s => {
    const at_ = me.ph - (s < 0 ? 0.5 : 0);
    const k = Math.cos(TAU * at_);
    // The forearm and the hand come after the upper arm, as a whip's end after its handle.
    const [kf, kh] = [Math.cos(TAU * (at_ - 0.07)), Math.cos(TAU * (at_ - 0.16))];
    const a = me.who[s < 0 ? 1 : 2];
    // The fists' guard, breathing with the chest: the elbows open a little as it fills.
    const [lift, out2, inward, bend] = FISTS[s < 0 ? 1 : 0].map(v => v * bare);
    // The shoulders rise with the breath, a long gun's butt in the right one with it.
    // On the move the shoulder goes forward with its arm, and drops as the foot lands. Not with
    // a weapon: its hold starts from shoulders that are where the rig has them.
    const free = +!me.armed;
    rot[s < 0 ? J.CLAVICLE_L : J.CLAVICLE_R] = mul(
      axis(Y, s * (0.12 * me.P.aa * a * k * g * free + FIDGETS.back * back)),
      axis(Z, s * (air * BREATH[2] + FIDGETS.rise * rise - 0.6 * nod * free)),
    );
    rot[s < 0 ? J.ARM_L : J.ARM_R] = mul(
      mul(
        axis(Z, s * (0.06 + me.P.ab * g + 0.5 * dip + out2 + 0.3 * breath)),
        axis(
          X,
          (me.P.am + me.P.aa * a * k) * g +
            0.05 * idle * s * Math.sin(me.time * 1.3) * (1 - me.sp[me.BARE]) +
            dip +
            0.5 * crouch +
            lift,
        ),
      ),
      // The hand swings across the body as it comes forward.
      axis(Y, s * (inward + 0.12 * me.P.aa * g * (0.5 + 0.5 * k))),
    );
    rot[s < 0 ? J.FOREARM_L : J.FOREARM_R] = axis(
      X,
      0.15 * idle +
        g * (me.P.em + me.P.ea * kf) +
        dip +
        0.5 * crouch +
        bend -
        0.8 * breath * me.sp[me.BARE],
    );
    rot[s < 0 ? J.HAND_L : J.HAND_R] = axis(X, 0.2 * me.P.aa * g * kh * free);
  });

  const taut = st ? me.sp[me.READY] : 0;
  if (st && taut > 0.002) {
    // His arms go last, still in his guard as his legs set off.
    // His own guard with nothing in his hands, or a gun held in one: a long gun or a blade is laid over it.
    const { railed, rifled, flaked, rocketed } = me.q;
    const one = checks(me.q) && !railed && !rifled && !flaked && !rocketed;
    readyArms(me, rot, rd, st, taut * (one || st.free ? 1 : me.sp[me.BARE]));
  }

  // Pelvis: as high as the stance legs allow, then the legs by IK.
  const R = axis(Y, me.yaw);
  const pw = mul(R, rot[J.PELVIS]);
  const [rx, rz] = [Math.cos(me.yaw), -Math.sin(me.yaw)];
  const base: Vec3 = [me.at[0] + rx * hipX, 0, me.at[2] + rz * hipX];
  const off = [J.THIGH_L, J.THIGH_R].map(j => turn(pw, me.REST[j]));
  const give = GIVE + KAMAE[3] * ken + LOW_GUARD[3] * me.sp[me.BARE];
  const stand =
    1 -
    0.25 * crouch -
    0.7 * dip -
    (give * idle * (1 - rd) + (st ? st.give * footed : 0)) -
    0.03 * me.odd * g +
    (air * BREATH[3] - FIDGETS.sink * Math.abs(wt) - poise.drop - post.drop) / LEG;
  const flight =
    me.at[1] +
    0.05 +
    SOLE +
    LEG * (stand - me.P.d0 - 0.6 * me.P.d1 * g) +
    me.P.hop * g * (0.5 - 0.5 * Math.cos(2 * TAU * me.ph - (2 * TAU * me.duty) / 2));
  const cand = me.feet.map((f, n) => {
    const [dx, dz] = [f.x - base[0] - off[n][0], f.z - base[2] - off[n][2]];
    const deficit = me.P.d0 + me.P.d1 * g * Math.sin(Math.PI * f.x0) + 1 - stand;
    const reach = Math.min(LEG * (1 - deficit), LEG * 0.99);
    // Stepping round a gun, the hips go as if both feet bore them: no drop as one lands (gun.ts).
    const sole = post.w && !f.on ? f.y + (f.tg + SOLE - f.y) * post.w : f.y;
    const hip = sole + Math.sqrt(Math.max(reach * reach - dx * dx - dz * dz, 0.04));
    return flight + (hip - off[n][1] - flight) * (f.w + (1 - f.w) * post.w);
  });
  // A pelvis that must drop does at once; one that rises is held back a moment, so that a foot
  // set free does not throw it up.
  const top = low(cand[0], cand[1], 0.05);
  const gap = me.time - me.built;
  me.built = me.time;
  if (gap > 0.1) {
    [me.sp[HY], me.sp[HY + 1]] = [top, 0];
  } else {
    damp(me.sp, HY, top, 30, gap);
  }
  base[1] = Math.min(top, me.sp[HY]);
  me.out.hips = [hipX, base[1] - me.at[1] - me.REST[0][1], sit];
  base[0] += Math.sin(me.yaw) * sit;
  base[2] += Math.cos(me.yaw) * sit;
  const hinge = turn(pw, X);
  me.feet.forEach((f, n) => {
    const hip: Vec3 = [base[0] + off[n][0], base[1] + off[n][1], base[2] + off[n][2]];
    leg(me, f, n, hip, pw, hinge);
  });

  // The other moves, laid over the stride. A jump's own move, once whole, covers the air's.
  const leapt = leapRow(me);
  MOVES.forEach((row, k) => {
    const c =
      k == MOVE.SWIM
        ? me.swimRow
        : k == MOVE.WALL_L || k == MOVE.WALL_R
          ? wallRow(me, k)
          : k == MOVE.HANG || k == MOVE.CLIMB
            ? ledgeRow(me, k)
            : row;
    const w = leapt && (k == MOVE.AIR || k == MOVE.RISE) ? 0 : sw(k);
    if (w > 0.002) {
      // Along a wall the body leans well out (the user, 2026-11-09), less with the rail gun's bolt
      // going out, so that both hands keep it.
      const out2 = (k == MOVE.WALL_L || k == MOVE.WALL_R) && me.q.railed && me.q.zapping;
      const to = fk(out2 ? c.map((v, i) => (i == 2 ? v * 0.6 : v)) : c);
      const arms = k == MOVE.STUN;
      FK.slice(arms ? 3 : 0, arms ? 7 : 15).forEach(j => (rot[j] = slerp(rot[j], to[j], w)));
      if (!arms) {
        [c[13], c[0], c[12]].forEach((v, i) => (me.out.hips[i] += (v - me.out.hips[i]) * w));
      }
    }
    // A jump's own move goes over the air's, under the flip and what comes after.
    if (k == MOVE.RISE) {
      leapPose(me);
      bornePose(me);
    }
  });
  // Along a wall the pelvis turns with each step and the chest against it (wallrun.ts).
  for (const [k, sd] of [
    [MOVE.WALL_L, -1],
    [MOVE.WALL_R, 1],
  ]) {
    if (sw(k) > 0.002) {
      wallTwist(me, sw(k), sd);
    }
  }
  if (sw(MOVE.SLIDE) > 0.002) {
    slideTwist(me, sw(MOVE.SLIDE));
  }
  const swimming = clamp(sw(MOVE.SWIM));
  if (swimming > 0.002) {
    // The body follows the look: more prone in a dive, more upright looking up.
    rot[J.PELVIS] = mul(
      axis(X, -(SWIM_PITCH - 0.8 * clamp(me.q.pitch, -1.2, 1.2)) * swimming),
      rot[J.PELVIS],
    );
  }
  const ride = clamp(sw(MOVE.RIDE));
  if (ride > 0.002 && me.sat) {
    // The seat leans with the rover: the pelvis, and all it carries, about the seat point.
    const tilt = tipped(me.sat, ride);
    rot[J.PELVIS] = mul(tilt, rot[J.PELVIS]);
    const d = me.sat.s ? 0 : ride;
    const h = turn(tilt, [
      me.out.hips[0],
      me.out.hips[1] + me.REST[0][1],
      me.out.hips[2] - SIT.reach * d,
    ]);
    me.out.hips = [h[0], h[1] - me.REST[0][1], h[2]];
    // The driver bends to the yoke; a rider turns his shoulders part of the way to where he looks.
    if (d) {
      [J.SPINE, J.CHEST].forEach(j => (rot[j] = mul(rot[j], axis(X, (-SIT.hunch * d) / 2))));
    } else if (me.sat.s) {
      const t = 0.3 * ride * clamp(arc(me.yaw, me.look), -1.3, 1.3);
      [J.SPINE, J.CHEST].forEach(j => (rot[j] = mul(rot[j], axis(Y, t))));
    }
  }
  if (post.w) {
    gunTrunk(me, rot);
  }
  const gunned = me.gun && me.own ? me.mount : 0;
  if (gunned > 0.002 && me.gun) {
    // The eye's own body at a bunker's gun: leaned in over its grips, more as the barrels go down, the hips a little
    // back and down; a slow breath through the chest keeps the held aim alive. The hands go on
    // the grips in `reach`, the head keeps the look.
    const bend = (GUN_LEAN.bend - GUN_LEAN.down * me.gun.pitch) * gunned;
    const breath = GUN_ALIVE.sway * gunned * Math.sin(TAU * GUN_ALIVE.hz * me.time + me.who[1] * 5);
    rot[J.SPINE] = mul(rot[J.SPINE], axis(X, -bend * GUN_LEAN.spine));
    rot[J.CHEST] = mul(rot[J.CHEST], axis(X, -bend * (1 - GUN_LEAN.spine) + breath));
    rot[J.PELVIS] = mul(rot[J.PELVIS], axis(X, -GUN_KNEE * 0.3 * gunned));
    me.out.hips[1] -= GUN_DROP * gunned;
  }
  // The ledge's pelvis under the top, and the hang kept alive (ledge.ts). The hands go on the top in `reach`.
  ledgeHips(me, sw(MOVE.HANG), sw(MOVE.CLIMB));
  const stun = sw(MOVE.STUN);
  if (stun) {
    // Reeling: the trunk is thrown the way the knock goes. The arms flail against each other, the shoulders sway.
    [J.SPINE, J.CHEST].forEach((j, i) => {
      const a = 0.3 + 0.1 * i;
      rot[j] = mul(rot[j], mul(axis(Z, -a * me.sp[KR]), axis(X, -a * me.sp[KA])));
    });
    const k = Math.sin(me.time * 13);
    [J.ARM_L, J.ARM_R].forEach((j, i) => (rot[j] = mul(rot[j], axis(X, stun * (i ? k : -k)))));
    rot[J.CHEST] = mul(rot[J.CHEST], axis(Y, 0.3 * stun * Math.sin(me.time * 8)));
  }
  // A bump's stagger: the trunk along the push and the arms out (stagger.ts).
  staggerTrunk(me);
  reach(me);
  // Down, shot or struck: the fall's keys over the pose, eased in over its first tenth of a second.
  if (me.how) {
    const [, tip, roll, hy, go, hip, knee, lift, wide, bend, slump] = keyed(
      FALLS[me.how - 1],
      me.dead,
    );
    const [f, s, h] = me.how == FALL.SHOT ? [me.lay, 0, -me.lay] : [1, me.lay, 1];
    const k = clamp(me.dead / 0.1);
    const to: Quat[] = [];
    to[J.PELVIS] = mul(axis(Z, -s * roll), axis(X, -f * tip));
    to[J.SPINE] = to[J.CHEST] = axis(X, -slump);
    [0, 4].forEach((j, n) => {
      to[J.THIGH_L + j] = axis(X, h * hip);
      to[J.SHIN_L + j] = to[J.FOOT_L + j] = axis(X, -knee);
      to[J.TOE_L + j] = IDENT;
      to[J.ARM_L + j] = mul(axis(Z, (n * 2 - 1) * wide), axis(X, lift));
      to[J.FOREARM_L + j] = axis(X, bend);
    });
    to.forEach((q, j) => (rot[j] = slerp(rot[j], q, k)));
    [s * 0.4 * Math.sin(roll), hy - me.REST[0][1], -f * Math.min(go, me.far)].forEach(
      (v, i) => (me.out.hips[i] += (v - me.out.hips[i]) * k),
    );
  }
  // Down otherwise: the knees buckle, then the body goes over about the pelvis onto the floor.
  const lie = me.how ? 0 : ease((sw(MOVE.DOWN) - 0.35) / 0.65);
  if (lie) {
    rot[J.PELVIS] = mul(axis(X, -1.45 * lie), rot[J.PELVIS]);
    me.out.hips[1] += (0.21 - me.REST[0][1] - me.out.hips[1]) * lie;
    // The hips straighten as the body goes over, so that the legs trail behind it.
    [J.THIGH_L, J.THIGH_R].forEach(j => (rot[j] = mul(rot[j], axis(X, -1.25 * lie))));
    [J.ARM_L, J.ARM_R].forEach(j => (rot[j] = mul(rot[j], axis(X, -0.5 * lie))));
  }

  // The head holds the way the player looks, whatever the trunk does.
  const chest = mul(mul(R, rot[J.PELVIS]), mul(rot[J.SPINE], rot[J.CHEST]));
  // A neck turns so far: seated, the trunk does not follow the look.
  const aim = mul(
    axis(Y, ride > 0.5 ? me.yaw + clamp(arc(me.yaw, me.look), -1.3, 1.3) : me.look + poise.turn),
    rd
      ? mul(axis(X, clamp(me.pitch, -1, 1) * 0.9 + poise.nod), axis(Z, poise.tilt))
      : axis(X, clamp(me.pitch, -1, 1) * 0.9),
  );
  const rel = mul(
    inv(chest),
    slerp(
      chest,
      aim,
      0.85 * (1 - sw(MOVE.TUCK)) * (1 - 0.5 * stun) * (1 - sw(MOVE.DOWN)) * (1 - staggerLoose(me)),
    ),
  );
  rot[J.NECK] = slerp([0, 0, 0, 1], rel, 0.4);
  if (rd) {
    readyNeck(me, rot, rd);
  }
  rot[J.HEAD] = mul(inv(rot[J.NECK]), rel);
  if (post.w) {
    gunHead(me, rot);
  }
  staggerHead(me);
  // A wall jump's hand pushing off the wall (kick.ts).
  kickPush(me);
  // A big drop's roll or hard landing over all of it (land.ts).
  landPose(me);
  // A vault over a low obstacle (vault.ts).
  vaultPose(me);
  // The feet over the floor, whatever the clips did with the legs (floor.ts).
  floorPose(me);
  me.dirty = false;
  return me.out;
};
