// The caves' brood under a ceiling (MODE.CLING, SIDE.CEILING; docs/CAVES.md "Walls and ceiling") and on its way
// down: a heavy beast slung under four limbs that each hold a point of the rock and let go in their turn
// (limbs.ts), its hips and shoulders turned by the reach of its paws, its head on its prey. It gathers before it
// drops (dive.ts), its hind legs let go, and it goes round in the air to land claws first. Over from the wall and back to
// the floor fours.ts hands it the body and takes it back. The pose is pose.ts's. No DOM.
import { SIDE, MODE } from '../../../shared/types';
import type { PlayerState } from '../../../shared/types';
import { CEILING } from '../../../shared/constants/health';
import { TICK_HZ } from '../../../shared/constants/core';
import { ALOFT } from '../../../shared/caves/data';
import { inv } from '../../body/constants';
import { kit } from '../../classes/kit';
import { arc, clamp, ease, frame, rnd } from '../../gait/maths';
import { damp } from '../../gait/spring';
import type { Vec3 } from '../../mesh';
import { axis, mul, turn } from '../../rig';
import type { Pose, Quat } from '../../rig';
import type { Lash } from '../tail';
import {
  ARCHED,
  BREATH,
  DEPTH,
  DROP,
  FOLLOW,
  GAZE,
  LEAD,
  LOOSE,
  OVER,
  RATE,
  SAG,
  SEAM,
  SWING,
  TAIL,
  WARN,
  WATCH,
  WEIGHT,
} from './data';
import { diveOf } from './dive';
import { createLimbs } from './limbs';
import { posed } from './pose';
import type { Held } from './pose';
import { createSeam } from './seam';
import { along, spun, turnedBy } from './vec';

/** The body as fours.ts has it: its surface's frame, the point of it the body is at and its paws, in the world. */
export interface Body {
  S: Quat;
  O: Vec3;
  paws: Vec3[];
}
/** The height of the rock over (x, z), if any near. */
export type Rock = (x: number, z: number) => number | undefined;

export interface Hang {
  /** Whether the body is its own: under the rock, or in the air off it. */
  readonly on: boolean;
  /** The share of it in what is drawn, 0 to 1: it comes in as it takes hold and dies away on the floor. */
  readonly share: number;
  /** What it gives its nape's room (xeno/nape.ts): its head tipped far back. */
  readonly nape: number;
  /** Whether it was put down there: it falls limp (ragdoll/). */
  readonly limp: boolean;
  /** How far each hand's fingers are closed, the left's then the right's. */
  readonly grips: [number, number];
  /** On to the state `p` after dt; `from`, the body on the wall it comes off, none when it is first seen. */
  update(p: PlayerState, dt: number, from?: Body, rock?: Rock): void;
  /** The body as it leaves it, upright on a floor. */
  readonly body: Body;
  apply(pose: Pose): Pose;
  /** `pose`, the last way's rest fading out of it. */
  join(pose: Pose): Pose;
  /** Its tail, from the pose `rest` it has at rest. */
  lash(rest: Lash): Lash;
}

/** `x` of the way from a to b, eased. */
const span = (x: number, [a, b]: readonly number[]) => ease(clamp((x - a) / (b - a)));

export const createHang = (): Hang => {
  let phase: 'off' | 'hold' | 'drop' = 'off';
  let limp = false;
  let last: Vec3 = [0, 0, 0];
  let t = 0;
  let seed = 0;
  /** Seconds into the warning, none under 0; since it let go. */
  let [warned, fell] = [-1, 0];
  /** Which side it rolls to as it drops. */
  let side = 1;
  const seam = createSeam();
  const limbs = createLimbs();
  /** Springs, a value and its speed: what is left of the body's place and turn as it came, three each. */
  const place = [0, 0, 0, 0, 0, 0];
  const lean = [0, 0, 0, 0, 0, 0];
  /** The heading; the rock's plane; the hips' and the chest's turn, drop to a side and roll over; the sag. */
  const head = [0, 0];
  const plane = [0, 0];
  const hips = { yaw: [0, 0], bank: [0, 0], roll: [0, 0], pitch: [0, 0] };
  const chest = { yaw: [0, 0], bank: [0, 0], roll: [0, 0] };
  const sag = [0, 0];
  /** Its weight: to its right, ahead. */
  const weight = [0, 0, 0, 0];
  const mid = [0, 0, 0, 0];
  /** Where the head looks, and the neck after it: yaw and pitch. */
  const gaze = [0, 0, 0, 0];
  const neck = [0, 0, 0, 0, 0, 0, 0, 0];
  const tail = [0, 0, 0, 0];
  let calm = 0;
  let share = 0;
  let held: Held | undefined;

  const start = (p: PlayerState, from?: Body) => {
    seed = 17 * p.id + 5;
    [t, warned, calm] = [10 * rnd(p.id, 3), -1, 0];
    side = rnd(p.id, 9) < 0.5 ? -1 : 1;
    // Off a wall its head comes out along the rock, its back to the room, before it turns to him.
    const out = from && turn(from.S, [0, 1, 0]);
    const yaw = out && Math.hypot(out[0], out[2]) > 0.3 ? Math.atan2(-out[0], -out[2]) : p.yaw;
    [head[0], head[1]] = [yaw, 0];
    [plane[0], plane[1]] = [p.y + CEILING.H, 0];
    for (const s of [
      hips.yaw,
      hips.bank,
      hips.roll,
      chest.yaw,
      chest.bank,
      chest.roll,
      sag,
      mid,
      weight,
    ]) {
      s.fill(0);
    }
    neck.fill(0);
    for (const s of [gaze, neck]) {
      [s[0], s[1], s[2], s[3]] = [p.yaw, 0, p.pitch, 0];
    }
    hips.pitch = [ARCHED.pelvis, 0];
    tail.fill(0);
    place.fill(0);
    lean.fill(0);
    if (from) {
      const S = level(yaw);
      [0, 1, 2].forEach(i => {
        place[2 * i] = from.O[i] - [p.x, plane[0], p.z][i];
      });
      spun(mul(inv(S), from.S)).forEach((v, i) => (lean[2 * i] = v));
      seam.cut();
    }
    limbs.start(p.id, from?.paws);
  };

  const update = (p: PlayerState, dt: number, from?: Body, rock?: Rock) => {
    const under = p.mode == MODE.CLING && p.wall === SIDE.CEILING && !p.down;
    const was = phase;
    if (p.down && phase !== 'off') {
      // Put down: as it was, falling with its state, until the ragdoll has it (ragdoll/limp.ts).
      if (limp && held) {
        held.O = along(held.O, [p.x - last[0], p.y - last[1], p.z - last[2]], 1);
        held.paws.forEach(
          w => (w.now = along(w.now, [p.x - last[0], p.y - last[1], p.z - last[2]], 1)),
        );
      }
      [limp, last] = [true, [p.x, p.y, p.z]];
      seam.update(dt);
      return;
    }
    limp &&= !!p.down;
    seam.update(dt);
    if (under && phase !== 'hold') {
      start(p, phase === 'off' ? from : undefined);
      phase = 'hold';
    } else if (!under && phase !== 'off') {
      phase = p.mode == MODE.AIR && !p.down ? 'drop' : 'off';
      if (phase === 'off') {
        seam.cut();
      }
    }
    share = clamp(share + (phase === 'off' ? -dt : dt) / SEAM);
    if (phase === 'off') {
      return;
    }
    t += dt;
    const holds = phase === 'hold';
    const v: Vec3 = [p.vx, holds ? 0 : p.vy, p.vz];
    const speed = Math.hypot(p.vx, p.vz);

    // The warning, on its own clock from the first the page hears of it; it holds its end until it is off.
    const left = holds ? diveOf(p.id) : 0;
    if (left > 0) {
      warned = Math.max(warned < 0 ? 0 : warned + dt, (ALOFT.WARN - left) / TICK_HZ);
    } else if (warned >= 0) {
      warned = holds && warned > WARN.roll[1] + 0.35 ? -1 : warned + dt;
    }
    const w = warned;

    // Its heading: the hips swing round after it, the chest and the head ahead of them.
    const to = head[0] + arc(head[0], p.yaw);
    damp(head, 0, to, FOLLOW.heading, dt);
    const lead = clamp(LEAD.share * arc(head[0], p.yaw), -LEAD.most, LEAD.most);
    calm += (+(holds && speed < RATE.from) - calm) * (1 - Math.exp(-3 * dt));

    // The rock's plane, and in the air a plane over its feet.
    const S0 = level(head[0]);
    const F0 = turn(S0, [0, 0, -1]);
    if (holds) {
      const flat = p.y + CEILING.H;
      const near = [0.3, -0.35].map(k => rock?.(p.x + F0[0] * k, p.z + F0[2] * k) ?? flat);
      // Most of the rock's bumps are its limbs' to take: the body its hits meet is at the flat's height.
      damp(
        plane,
        0,
        flat + clamp(0.3 * ((near[0] + near[1]) / 2 - flat), -0.08, 0.1),
        FOLLOW.plane,
        dt,
      );
    } else if (was === 'hold') {
      // It lets go: from where it hangs, still, the fall takes it.
      const y = p.y + DROP.high + DEPTH;
      place[2] += plane[0] - y;
      place[3] = plane[1] - p.vy;
      for (const i of [0, 2]) {
        place[2 * i + 1] -= v[i];
      }
      plane[0] = y;
      fell = 0;
    } else {
      plane[0] = p.y + DROP.high + DEPTH;
      fell += dt;
    }
    const over = holds ? OVER : DROP.catch;
    [0, 2, 4].forEach(i => damp(place, i, 0, over, dt));
    [0, 2, 4].forEach(i => damp(lean, i, 0, OVER, dt));
    const S = mul(S0, turnedBy([lean[0], lean[2], lean[4]]));
    const O: Vec3 = [p.x + place[0], plane[0] + place[2], p.z + place[4]];
    const V: Vec3 = [v[0] + place[1], v[1] + place[3], v[2] + place[5]];

    // Round in the air, the hips first where the warning had them.
    const [rh, rc] = holds
      ? [WARN.hips * span(w, WARN.roll), WARN.chest * span(w - 0.05, WARN.roll)]
      : [Math.PI, Math.PI];
    damp(hips.roll, 0, side * rh, holds ? 16 : DROP.hips, dt);
    damp(chest.roll, 0, side * rc, holds ? 14 : DROP.chest, dt);

    limbs.update({
      ...{ dt, t, S, O, V, speed, yaw: head[0], plane: plane[0], calm, rock, fell },
      ...{ warned: holds ? w : 0, holds },
    });
    const { reach, lift } = limbs;

    // The trunk goes with its paws: turned to the one that reaches, dropped on the side of the one let go.
    const go = holds ? 1 - 0.7 * span(w, WARN.gather) : 0;
    // Two rates that never fall together, so that nothing it does comes round again.
    const n = (k: number, hz: number) =>
      0.8 * kit.poses.wander(t, seed + k, hz) +
      0.42 * kit.poses.wander(t, seed + k + 50, 2.37 * hz);
    damp(
      hips.yaw,
      0,
      go * SWING.hips * reach[0] - 0.35 * lead + 0.05 * n(1, 0.31),
      FOLLOW.hips,
      dt,
    );
    damp(chest.yaw, 0, go * SWING.chest * reach[1] + lead + 0.06 * n(2, 0.43), FOLLOW.chest, dt);
    damp(hips.bank, 0, go * SWING.drop * lift[0] + 0.05 * n(3, 0.23), FOLLOW.hips, dt);
    damp(
      chest.bank,
      0,
      go * SWING.drop * lift[1] - LEAD.bank * lead + 0.06 * n(4, 0.37),
      FOLLOW.chest,
      dt,
    );
    const sum = (k: 'yaw' | 'bank' | 'roll', a: number) => a * hips[k][0] + (1 - a) * chest[k][0];
    damp(mid, 0, sum('yaw', 0.35), 13, dt);
    damp(mid, 2, sum('bank', 0.6) + sum('roll', 0.65), holds ? 22 : 15, dt);
    const pull = span(w, WARN.gather) * (holds ? 1 : 0);
    // Its hind end drawn up, then hanging as its legs let go; under it as it lands.
    const hung = ARCHED.pelvis + 0.12 * pull - (WARN.sags + 0.12) * span(w, WARN.roll);
    damp(
      hips.pitch,
      0,
      holds ? hung + SWING.bow * go * (limbs.surge + 0.4 * lift[0]) : DROP.under,
      holds ? 14 : DROP.hips,
      dt,
    );
    const sunk = holds ? WARN.sink * span(w, WARN.roll) : 0;
    damp(
      sag,
      0,
      SAG * (limbs.free - 0.7) * go - WARN.pull * pull + sunk + WARN.pull * sunk * 4,
      13,
      dt,
    );

    // Its weight goes off the paw that lets go, and from one side to the other as it waits.
    const idle = go * calm;
    damp(weight, 0, -WEIGHT.off * limbs.side * go + WEIGHT.side * idle * n(30, 0.33), 7, dt);
    damp(weight, 2, WEIGHT.ahead * idle * n(31, 0.21), 6, dt);

    // Its eyes on him: wandering while it waits, fast on him and still once it warns.
    const lock = holds ? 1 - 0.85 * span(w, [0, WARN.lock]) : 0.15;
    const wide = lock * (0.45 + 0.55 * calm);
    // Held one way, then all at once another: a beast that listens.
    const cocks = (k: number, hz: number) =>
      lock * calm * WATCH.glance * Math.tanh(5 * kit.poses.wander(t, seed + k, hz));
    const yaw = p.yaw + wide * WATCH.yaw * n(5, 0.52) + cocks(33, 0.71);
    const pitch = p.pitch + wide * WATCH.pitch * n(6, 0.61) + 0.6 * cocks(34, 0.93);
    const quick = FOLLOW.head * (w >= 0 ? 1.5 : 1);
    damp(gaze, 0, gaze[0] + arc(gaze[0], yaw), quick, dt);
    damp(gaze, 2, pitch, quick, dt);
    damp(neck, 0, neck[0] + arc(neck[0], yaw), FOLLOW.neck, dt);
    damp(neck, 2, pitch, FOLLOW.neck, dt);
    damp(neck, 4, -0.9 * limbs.surge * 0.12 * go + 0.03 * n(25, 0.77), 9, dt);
    damp(neck, 6, -0.5 * chest.bank[0] * go - 0.1 * lift[1] * go, 7, dt);
    const cock = holds && w >= 0 ? 0.24 * side * Math.sin(Math.PI * clamp(w / 0.3)) : 0;

    // The tail is thrown wide of a turn and comes after it, its tip last.
    damp(tail, 0, clamp(-TAIL.thrown * head[1], -TAIL.most, TAIL.most), FOLLOW.tail, dt);
    damp(tail, 2, w >= 0 || !holds ? 1 : 0, 9, dt);

    const breath =
      Math.sin(2 * Math.PI * BREATH.hz * t + 0.9 * n(7, 0.17)) * (0.8 + 0.3 * n(8, 0.13));
    const swell = breath * (holds ? 1 - 0.8 * pull : 0);
    const shiver = holds ? WARN.shiver * span(w, WARN.gather) * n(40, WARN.hz) : 0;
    const arched = holds ? 1 : DROP.arch / ARCHED.chest;
    held = {
      ...{ S, O },
      depth: DEPTH + sag[0] - BREATH.rise * swell,
      surge: SWING.surge * limbs.surge * go + weight[2],
      shift: weight[0],
      hips: {
        yaw: hips.yaw[0],
        roll: hips.bank[0] + hips.roll[0],
        pitch: hips.pitch[0] + 0.03 * n(9, 0.29) + 0.02 * swell,
      },
      chest: {
        yaw: chest.yaw[0],
        roll: chest.bank[0] + chest.roll[0] + shiver,
        pitch: ARCHED.chest * arched + 0.04 * n(10, 0.41) + BREATH.chest * swell - 0.16 * pull * go,
      },
      mid: {
        yaw: mid[0],
        roll: mid[2],
        pitch: (hips.pitch[0] + ARCHED.chest * arched) / 2 + 0.05 * n(15, 0.33) - 0.08 * pull * go,
      },
      loose: [0.47, 0.39, 0.35, 0.83, 0.67, 0.71, 0.93, 0.59].map(
        (hz, i) => LOOSE.most * (1 + LOOSE.still * idle) * n(11 + i, hz),
      ),
      gaze: [gaze[0], gaze[2]],
      neck: [neck[0], neck[2]],
      tilt: lock * WATCH.tilt * n(24, 0.33) + cock - 0.8 * shiver,
      nod: [neck[4], neck[6]],
      swell,
      paws: limbs.paws,
    };
  };

  return {
    get on() {
      return phase !== 'off';
    },
    get share() {
      return share;
    },
    get nape() {
      return ease(share) * GAZE.nape;
    },
    get limp() {
      return limp;
    },
    get grips() {
      return limbs.grips;
    },
    get body() {
      // Upright, its surface HIGH under the hips as fours.ts lays them out: the seam takes the rest.
      const { S, O } = held!;
      const up = mul(S, axis([0, 0, 1], side * Math.PI));
      return {
        S: up,
        O: along(O, turn(S, [0, 1, 0]), 2 * DEPTH),
        paws: limbs.paws.map(p => p.now),
      };
    },
    update,
    apply: pose => (held && phase !== 'off' ? posed(pose, held) : pose),
    join: seam.join,
    lash(rest) {
      if (!share) {
        return rest;
      }
      const k = ease(share);
      const [thrown, stiff] = [tail[0], tail[2]];
      const stir = TAIL.stir * (1 - 0.8 * stiff);
      const own = [
        rest[0],
        rest[1] + thrown + stir * kit.poses.wander(t, seed + 20, 0.37),
        rest[2] + 0.5 * thrown + 0.25 * stir * kit.poses.wander(t, seed + 21, 0.53),
        rest[3],
        rest[4],
        rest[5] + 0.35 * stir * kit.poses.wander(t, seed + 22, 0.29) + TAIL.warned * stiff,
        (rest[6] ?? 0) +
          TAIL.coil * (stiff + 0.8 * stir * kit.poses.wander(t, seed + 23, 0.61)) -
          0.3 * thrown,
        ...rest.slice(7),
      ];
      return own.map((v = 0, i) => (rest[i] ?? 0) + (v - (rest[i] ?? 0)) * k) as unknown as Lash;
    },
  };
};

/** The frame of a ceiling, heading `yaw`: to its right, down out of the rock, and ahead (-z). */
const level = (yaw: number): Quat => frame([-Math.cos(yaw), 0, Math.sin(yaw)], [0, 1, 0]);
