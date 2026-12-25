// The Jarl's hunt (docs/JARL.md), with the great axe: the sweep and the way back, the throw and the
// catch, the leap, the grab. Each blow is at its rule's tick (shared/boss/jarl/data.ts).
import { ACT, PHASE } from '../../../shared/boss/data';
import { GRAB, LEAP, POUNCE, SWEEP, THROW } from '../../../shared/boss/jarl/data';
import { TICK_HZ } from '../../../shared/constants/core';
import { mixed, plus } from '../../dictator/acts/body';
import { bump, drift, eased, knock } from '../../dictator/acts/life';
import { ready, spent } from './fight';
import {
  BACKHAND,
  CAST_OFF,
  CAUGHT,
  CHOPPING,
  COCKED,
  CROUCHED,
  EMPTIED,
  FLUNG,
  GONE_BY,
  HOLDING,
  HURLED,
  LANDED,
  LOOSED,
  POISED,
  REACHING,
  SEIZING,
  SOARING,
  SWUNG,
  WOUND,
  WRAPPED,
} from './hunt-stances';
import { course, into, strained } from './moment';
import type { Scene } from './moment';
import { PINNED, PRONE, RENDING, SPREAD } from './rage-stances';

const S = (ticks: number) => ticks / TICK_HZ;

/** SWEEP_WIND then SWEEP, `u` seconds from the start of the first. */
const sweeping = (m: Parameters<Scene>[0], u: number) => {
  const [told, hit] = [S(SWEEP.wind), S(SWEEP.wind + SWEEP.at)];
  // The way back starts from where the way out ended.
  const keys: Parameters<typeof course>[0] = m.back
    ? [
        [0, m.after === ACT.SWEEP ? GONE_BY : m.stand],
        [0.36, WRAPPED],
        [
          told - 0.06,
          plus(WRAPPED, { pelvis: [0, 0.08], chest: [-0.03, 0.04], hips: [-0.02, -0.04, 0.05] }),
        ],
        [hit, BACKHAND],
        [hit + 0.11, FLUNG],
        [
          S(SWEEP.wind + SWEEP.ticks) + 0.1,
          plus(FLUNG, { chest: [0.05, 0.12], hips: [0, 0.02, 0.03] }),
        ],
      ]
    : [
        [0, m.stand],
        [0.4, WOUND],
        [
          told - 0.06,
          plus(WOUND, { pelvis: [0, -0.07], chest: [-0.03, -0.1], hips: [0.02, -0.04, 0.03] }),
        ],
        [told + 0.03, LOOSED],
        [hit, SWUNG],
        [hit + 0.11, GONE_BY],
        [
          S(SWEEP.wind + SWEEP.ticks) + 0.1,
          plus(GONE_BY, { chest: [0.06, -0.1], hips: [0, 0.02, 0.04] }),
        ],
      ];
  const b = course(keys, u, 0.025);
  const k = eased(u, [0.3, told - 0.05]) * (1 - eased(u, [told, hit]));
  const after = knock(u, hit + 0.1, 0.5, 2.1);
  // Back round to his other side, the haft goes by ahead of his chest.
  const by = m.back ? bump(u, 0, 0.34) : 0;
  return plus(strained(b, m.T, 0.8 * k), {
    armR: [0, 0, -0.2 * by],
    pelvis: [0.05 * after, 0, 0],
    spine: [0.06 * after, 0, 0.03 * after],
    chest: [0.05 * after, 0, 0],
    head: [0.1 * after - 0.06 * k, 0.04 * k * drift(m.T, 150, 2), 0],
  });
};
export const windSweep: Scene = m => sweeping(m, into(m, S(SWEEP.wind)));
export const sweep: Scene = m => sweeping(m, S(SWEEP.wind) + into(m, S(SWEEP.ticks)));

/** The axe drawn back over his shoulder, his other hand on his mark; whipped forward as it leaves (BARE). */
export const windThrow: Scene = m => {
  const u = into(m, S(THROW.wind));
  const b = course(
    [
      [0, m.stand],
      [0.44, COCKED],
      [
        0.68,
        plus(COCKED, { pelvis: [-0.03, -0.06], chest: [-0.05, -0.1], hips: [0.02, -0.03, 0.05] }),
      ],
      [S(THROW.wind), HURLED],
    ],
    u,
    0.03,
  );
  const k = bump(u, 0.35, 0.78);
  // He finds his mark: the hand that points weaves a little.
  return plus(strained(b, m.T, 0.7 * k), {
    armL: [0.05 * k * drift(m.T, 151, 1.4), 0.05 * k * drift(m.T, 152, 1.2), 0],
  });
};
/** His hands empty: the arm that threw past him, then ready; up for the axe as it comes home. */
export const bare: Scene = m => {
  const idle = ready(m);
  const { t } = m;
  let b =
    m.after === ACT.THROW_WIND && t < 1.1
      ? course(
          [
            [0, HURLED],
            [0.14, EMPTIED],
            [0.3, plus(EMPTIED, { hips: [0, 0.03, 0.03], chest: [0.06, 0.08] })],
            [1.1, idle],
          ],
          t,
          0.04,
        )
      : idle;
  const near = eased(-m.axe, [-7.5, -2.2]);
  if (near > 0) {
    const legs = { legL: b.legL, legR: b.legR };
    b = mixed(b, { ...REACHING, ...legs }, near, { armR: near ** 0.7, axe: 0 });
  }
  return b;
};

/** The axe's weight caught: round with it, then set down. */
const caught: Scene = m => {
  const { t } = m;
  const rest = spent(m);
  if (t > 1) {
    return rest;
  }
  const swung = plus(CAUGHT, { pelvis: [0, -0.1], chest: [0, -0.14], armR: [0.04, -0.1, 0.1] });
  const held = { ...REACHING, axe: [1, ...CAUGHT.axe.slice(1)] };
  const b = course(
    [
      [0, held],
      [0.13, CAUGHT],
      [0.32, swung],
      [1, rest],
    ],
    t,
    0.04,
  );
  // Its head goes round outside his hand on the way down, not over his wrist.
  b.axe = b.axe.slice();
  b.axe[1] += 0.7 * bump(t, 0.3, 0.95);
  return b;
};

/** LEAP's (POUNCE's in the rage) wind-up: down on his hams, then his legs let go. */
export const windLeap: Scene = m => {
  const rage = m.phase === PHASE.RAGE;
  const long = S((rage ? POUNCE : LEAP).wind);
  const u = into(m, long);
  const low = rage ? PRONE : CROUCHED;
  const deep = plus(low, {
    hips: [0, -0.03, 0.04],
    pelvis: [-0.06],
    spine: [0.07],
    chest: [0.05],
    head: [-0.06],
  });
  const b = course(
    [
      [0, m.stand],
      [0.36, low],
      [long - 0.1, deep],
      [
        long,
        plus(low, {
          hips: [0, 0.26, -0.3],
          pelvis: [-0.3],
          legR: [0, 0, 0, 0, 0, 0, 0.4],
          legL: [0, 0, 0, 0, 0, 0, 0.35],
        }),
      ],
    ],
    u,
    0.02,
  );
  const k = eased(u, [0.25, long - 0.12]);
  return plus(strained(b, m.T, 1.1 * k), {
    // His hindquarters settle, side to side, as a cat's do.
    hips: [0.035 * k * Math.sin(11 * u + 0.4) * (rage ? 1 : 0.4), 0, 0],
    pelvis: [0, 0.07 * k * Math.sin(11 * u - 0.3) * (rage ? 1 : 0.4), 0],
  });
};
export const leap: Scene = m => {
  const rage = m.phase === PHASE.RAGE;
  const long = S((rage ? POUNCE : LEAP).air);
  const u = into(m, long);
  const [off, up, down] = rage ? [PRONE, SPREAD, RENDING] : [CROUCHED, SOARING, CHOPPING];
  const b = course(
    [
      [
        0,
        plus(off, {
          hips: [0, 0.3, -0.26],
          pelvis: [-0.35],
          legR: [0, 0.1, 0.3, 0, 0, 0, 0.8],
          legL: [0, 0.1, 0.35, 0, 0, 0, 0.7],
        }),
      ],
      [0.24, up],
      [
        long - 0.2,
        plus(up, { spine: [-0.06], chest: [-0.08], armR: [0, 0.03, 0.06], armL: [0, 0.03, 0.06] }),
      ],
      [long - 0.01, down],
    ],
    u,
    0.02,
  );
  // His legs pedal the air.
  const k = bump(u, 0.05, long - 0.05);
  return plus(b, {
    legR: [0, 0, 0.12 * k * Math.sin(9 * u), 0, 0, 0, 0.2 * k * Math.sin(9 * u + 0.6)],
    legL: [0, 0, -0.13 * k * Math.sin(8.3 * u + 0.3), 0, 0, 0, -0.2 * k * Math.sin(8.3 * u + 1)],
    hips: [0, 0, 0],
  });
};
/** Down on it: his blow in the floor, held there, then wrenched out of it. */
const landed: Scene = m => {
  const rage = m.phase === PHASE.RAGE;
  const [air, low] = rage ? [RENDING, PINNED] : [CHOPPING, LANDED];
  const t = m.down;
  if (t <= 0) {
    return air;
  }
  const rest = spent(m);
  const b = course(
    [
      [0, air],
      [0.07, low],
      [0.5, plus(low, { hips: [0, 0.05, 0], chest: [-0.04] })],
      [
        0.68,
        plus(low, {
          hips: [0.02, 0.22, 0.08],
          pelvis: [-0.2, -0.06],
          armR: [0.04, 0.14, 0.12],
          armL: [0, 0.12, 0.1],
        }),
      ],
      [1.25, rest],
    ],
    t,
    0.02,
  );
  const hit = knock(t, 0.06, 0.45, 2.8) * (1 - eased(t, [0.9, 1.25]));
  const pull = bump(t, 0.36, 0.72);
  return plus(strained(b, m.T, 0.8 * pull), {
    hips: [0, -0.04 * hit, 0],
    spine: [0.08 * hit, 0, 0],
    chest: [0.1 * knock(t, 0.09, 0.45, 2.8) - 0.06 * pull, 0, 0],
    neck: [0.08 * knock(t, 0.12, 0.45, 2.6), 0, 0],
    head: [0.14 * knock(t, 0.14, 0.5, 2.5) - 0.1 * pull, 0, 0],
  });
};

/** His open hand drawn back high, then out at the throat. */
export const windGrab: Scene = m => {
  const u = into(m, S(GRAB.wind));
  const b = course(
    [
      [0, m.stand],
      [0.4, POISED],
      [
        0.56,
        plus(POISED, {
          chest: [-0.03, 0.07],
          armL: [-0.04, 0.03, 0.07],
          hips: [-0.02, -0.02, 0.03],
        }),
      ],
      [S(GRAB.wind), SEIZING],
    ],
    u,
    0.02,
  );
  const k = bump(u, 0.3, 0.62);
  return plus(strained(b, m.T, 0.6 * k), { armL: [0, 0.03 * k * drift(m.T, 153, 2.4), 0] });
};
/** He hauls him up, shuts his fist on him every GRAB.every, draws him back to throw him. */
export const hold: Scene = m => {
  const { t, T } = m;
  const from = plus(HOLDING, {
    armL: [0, -0.75, 0.12],
    hips: [0, -0.16, 0],
    pelvis: [0.3],
    chest: [0.1],
  });
  const back = plus(HOLDING, {
    ...{
      armL: [-0.12, 0.05, 0.16],
      pelvis: [-0.05, 0.22],
      spine: [-0.04, 0.12],
      chest: [-0.05, 0.18],
    },
    ...{ hips: [0.04, -0.07, 0.1], head: [0, -0.4] },
  });
  const b = mixed(
    course(
      [
        [0, from],
        [0.26, HOLDING],
        [0.4, plus(HOLDING, { hips: [0, 0.015, 0.02] })],
      ],
      t,
      0.03,
    ),
    back,
    eased(-m.left, [-0.42, -0.04]),
  );
  // The squeeze, felt from his feet to his fist; his head comes nearer as he looks.
  const every = S(GRAB.every);
  const n = Math.max(1, Math.round(t / every));
  const at = n * every;
  const grip = bump(t, at - 0.1, at + 0.32) * (0.85 + 0.3 * drift(n, 154, 1.7));
  const look = eased(t, [0.5, 1.5]);
  return plus(strained(b, T, 0.35 + 1.2 * grip), {
    hips: [0.02 * drift(T, 155, 0.6), -0.02 * grip, 0.015 * drift(T, 156, 0.5)],
    pelvis: [0, 0.03 * drift(T, 157, 0.6), 0.02 * drift(T, 158, 0.5)],
    spine: [0.04 * grip, 0.03 * drift(T, 159, 0.6), 0],
    chest: [0.05 * grip - 0.02, 0.05 * grip, 0],
    neck: [0.07 * look, 0, 0],
    head: [
      0.05 * look + 0.08 * grip,
      0.05 * drift(T, 160, 0.7),
      0.08 * look + 0.05 * drift(T, 161, 0.6),
    ],
    clavL: [0.09 * grip, 0],
    armL: [0.015 * drift(T, 162, 0.9), 0.05 * grip + 0.025 * drift(T, 163, 0.8), 0.03 * grip],
    armR: [0.03 * grip, 0.03 * drift(T, 164, 0.7), 0.03 * drift(T, 165, 0.6)],
  });
};
const threw: Scene = m => {
  const { t } = m;
  const rest = spent(m);
  return t > 1
    ? rest
    : course(
        [
          [
            0,
            plus(HOLDING, {
              armL: [-0.1, 0.05, 0.1],
              pelvis: [0, 0.15],
              chest: [0, 0.14],
              hips: [0.03, -0.06, 0.06],
            }),
          ],
          [0.13, CAST_OFF],
          [
            0.32,
            plus(CAST_OFF, {
              armL: [0.12, -0.2, 0.1],
              chest: [0.08, -0.12],
              hips: [0, 0.02, 0.02],
            }),
          ],
          [1, rest],
        ],
        t,
        0.03,
      );
};

/** REST by what he is out of breath of. */
export const restAfterHunt: Partial<Record<number, Scene>> = {
  [ACT.BARE]: caught,
  [ACT.LEAP]: landed,
  [ACT.HOLD]: threw,
};
