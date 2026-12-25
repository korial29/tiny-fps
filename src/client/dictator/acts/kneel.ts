// ACT.KNEEL: on one knee, and up again.
import { mixed, plus } from './body';
import type { Body } from './body';
import { KNEEL, KNELT, PROPPED, SPENT } from './data';
import { bump, drift, eased, falling, knock, panting, shake } from './life';
import { alive } from './moment';
import type { Moment } from './moment';

/** On one knee: his legs give way, he props himself, heaves, looks up, and pushes himself up. */
export const kneel = ({ t, left, stand, blade, armed }: Moment): Body => {
  const low = blade || armed ? { ...KNELT } : PROPPED;
  if (armed) {
    [low.armR, low.plant] = [SPENT.armR, SPENT.plant];
  }
  const down = falling(t, KNEEL.fall, 1.8);
  const bow = eased(t, KNEEL.bow, 0, 7);
  const prop = eased(t, KNEEL.prop);
  // Up again: his weight goes ahead first, then the legs drive, the trunk last.
  const go = Number.isFinite(left) ? 1 - Math.max(0, left) / KNEEL.up : 0;
  const drive = eased(go, [0.22, 0.95]);
  const lead = bump(go, 0, 0.8);
  const legs = Math.max(0, down - drive);
  const trunk = (w: number, late: number) => w * (1 - eased(go, [0.35, 1], late));
  let b = mixed(stand, low, legs, {
    pelvis: trunk(eased(t, KNEEL.bow, -0.06, 5), -0.05),
    spine: trunk(bow, 0.06),
    chest: trunk(eased(t, KNEEL.bow, 0.08, 8), 0.14),
    neck: trunk(eased(t, KNEEL.bow, 0.1, 9), 0.05),
    head: trunk(eased(t, KNEEL.bow, 0.15, 10), 0),
    legL: eased(t, [0.02, 0.25]) * (1 - eased(go, [0.55, 1])),
    legR: Math.max(0, falling(t, KNEEL.fall, 1.5) - eased(go, [0.4, 0.92])),
    armL: eased(t, [0.32, 0.98], 0, 6) * (1 - eased(go, [0.3, 0.85])),
    armR: prop * (1 - eased(go, [0.55, 1])),
    clavR: eased(t, KNEEL.prop, 0.09, 6) * (1 - eased(go, [0.3, 0.86])),
    plant: prop * (1 - eased(go, [0.5, 0.92])),
  });
  // A foot that steps is off the floor.
  const step = 0.09 * bump(t, 0.06, 0.36) + 0.05 * bump(go, 0.55, 1);
  const heel = 0.1 * bump(go, 0.42, 0.92);
  // The knee is on its spot only once he is on it.
  const on = (t > KNEEL.fall[1] ? 1 : down ** 3) * (1 - eased(go, [0.22, 0.42]));
  b.legR = b.legR.slice();
  b.legR[7] = on;
  // The foot tucks under after the knee, the toes last; pushing up, the toes leave it last.
  const tuck = eased(t, [KNEEL.toes[0], KNEEL.toes[1] - 0.1]) * (1 - eased(go, [0.46, 0.96]));
  b.legR[6] = stand.legR[6] + (low.legR[6] - stand.legR[6]) * tuck;
  b.legR[9] = low.legR[9] * eased(t, KNEEL.toes, 0, 4) * (1 - eased(go, [0.6, 1]));
  const hit = knock(t, KNEEL.fall[1], 0.55);
  const [rate, lift, calm] = KNEEL.breath;
  const tired = eased(t, [0.3, 0.8]) * (1 - eased(go, [0.3, 0.8]));
  const pant = panting(t, rate) * tired * (0.55 + 0.45 * Math.exp(-calm * t)) * lift;
  const late = panting(t - 0.09, rate) * tired * lift;
  // The head comes up slowly to look at them, not straight: it drops back once on the way.
  const look = eased(t, KNEEL.look, 0, 3) - 0.3 * bump(t, 1.25, 1.8);
  const [gn, gh] = KNEEL.glare;
  const up = look * (1 - eased(go, [0.5, 1]));
  const strain = bump(go, 0, 1);
  // The foot ahead lands on its ball, the heel after; it lifts again as he leans over it to push.
  // Then it works on the floor with his weight.
  const heels =
    0.07 * (1 + drift(t, 23, 1.6)) * tired +
    0.42 * bump(t, 0.12, 0.95) +
    0.34 * bump(go, 0.2, 0.95);
  const sink = bump(t, KNEEL.sink[0], KNEEL.sink[1]);
  b = plus(b, {
    hips: [0.012 * drift(t, 30, 0.8) * tired, 0, -0.05 * lead + KNEEL.sink[2] * sink],
    pelvis: [
      0.1 * lead + 0.06 * hit + 0.14 * sink,
      0.08 * drift(t, 39, 0.8) * tired,
      0.02 * drift(t, 31, 0.7),
    ],
    spine: [
      -0.6 * pant - 0.12 * bump(t, 0, 0.26) + 0.1 * hit + 0.08 * lead - 0.05 * sink,
      0,
      0.05 * drift(t, 28, 0.9) * tired,
    ],
    chest: [
      -pant - 0.2 * bump(t, 0.02, 0.3) + 0.14 * knock(t, 0.44) + 0.012 * shake(t, 1) * strain,
      0.05 * hit,
      0,
    ],
    neck: [0.5 * late + gn * up + 0.2 * knock(t, 0.47), 0.08 * drift(t, 32, 0.6) * look, 0],
    head: [
      0.5 * late - 0.3 * bump(t, 0.02, 0.26) + gh * up + 0.25 * knock(t, 0.5),
      0.1 * drift(t, 33, 0.7) * tired,
      0.05 * drift(t, 34, 0.9),
    ],
    clavL: [0.9 * late, 0.3 * pant],
    clavR: [0.6 * pant + 0.03 * strain, 0],
    legL: [0, step, 0, 0.02 * drift(t, 35), 0, 0, heels],
    legR: [0, heel, 0],
    armL: [
      0,
      0.4 * pant,
      0.02 * drift(t, 36, 0.9),
      0,
      0,
      0,
      0,
      0.1 * drift(t, 37),
      0,
      0.12 * drift(t, 38),
    ],
    // His wrist gives on the hilt he leans on.
    blade: [0, 0, 0, 0, 0, prop * (0.22 * bump(t, 0.3, 1.2) + 0.16 * drift(t, 29, 1.2) + 2 * late)],
    armR: [
      0.006 * shake(t, 2) * strain,
      0.25 * pant,
      0,
      0,
      0.15 * drift(t, 27, 1.3) + 0.3 * hit,
      0.2 * drift(t, 26, 1.1) + 0.8 * late,
      0,
    ],
  });
  return alive(b, t);
};
