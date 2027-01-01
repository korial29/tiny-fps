// What knocks the Dreadnought about in its fight: the blows of its own acts, and the hits that come through its armour.
// Each is a kick on the speed of its servos (servos.ts), which ring after it.
import { ACT } from '../../../shared/boss/data';
import { BLOWS as BEATS } from '../../boss/beats';
import { drift } from '../../dictator/acts/life';
import { toldOf } from '../state';
import { BLOWS } from '../data/pace';
import { SALVO, SHOT } from './data';
import { DEAD, EXECUTION } from './moment';
import { kick } from './servos';
import type { Bits } from './stance';
import type { Machine } from './machine';

/** What an act knocks it with as it starts, after the act `was`. */
export const BLOW: Record<number, Bits> = {
  // The stamp and the fist come down.
  [ACT.STOMP]: {
    py: -1.5,
    pp: -30,
    hp: -60,
    hr: 34,
    ex: -260,
    rx: -70,
    fx: -170,
    lx: 90,
    nx: -110,
    kr: 130,
    kl: -110,
    dr: 200,
    dl: 260,
    vr: 160,
    vl: 190,
  },
  [ACT.SLAM]: {
    py: -1.1,
    pp: 40,
    hp: 90,
    hr: -40,
    ex: -220,
    rx: 120,
    nx: -120,
    kr: 150,
    kl: -120,
    dr: 220,
    dl: 300,
    vr: 220,
    vl: 260,
  },
  [ACT.VENT]: { py: -0.4, hp: -30, vr: 420, vl: 360, kr: 40, kl: -40 },
  [ACT.BROKEN]: {
    py: -0.7,
    hp: 90,
    hr: 60,
    hy: 90,
    nx: 160,
    ny: 120,
    rx: -120,
    lx: -140,
    kr: 160,
    kl: -140,
    dr: 240,
    dl: 260,
    vr: 200,
    vl: 240,
  },
};
/** Met head on: a wall. */
export const RAMMED: Bits = {
  py: -1,
  pz: 1.4,
  pp: 130,
  hp: 210,
  hr: 60,
  hy: -90,
  nx: -260,
  rx: 240,
  ex: -200,
  lx: -260,
  fx: 130,
  kr: -200,
  kl: -240,
  dr: 300,
  dl: 340,
  vr: 260,
  vl: 300,
};
const CUT: Bits = {
  hy: 130,
  hr: 60,
  hp: 60,
  nx: 120,
  ny: 160,
  lx: -120,
  ex: 160,
  vl: 200,
  dl: 200,
};
const OPENED: Bits = {
  hp: 170,
  pp: 60,
  nx: 180,
  rx: -140,
  ex: 200,
  lx: -160,
  vr: 260,
  vl: 300,
  dr: 260,
  dl: 320,
};
const BLOWN: Bits = {
  py: 1.6,
  hp: 120,
  pp: 90,
  hr: -90,
  nx: 220,
  ny: 160,
  ex: 260,
  fx: 260,
  dr: 420,
  dl: 480,
  vr: 420,
  vl: 420,
  kr: 200,
  kl: 220,
};

/** The blows inside an act: the burst's shots, the missiles, the second pound, the execution's cuts, its reactor. */
export const blows = (g: Machine, scene: number, e: number): void => {
  const { m, s } = g;
  if (scene === ACT.SPRAY) {
    const n = Math.floor(m.t / SHOT.every);
    for (; g.shots < n; g.shots++) {
      kick(s, SHOT.kick, 0.8 + 0.5 * drift(g.shots * 1.3, 49, 1));
    }
  } else if (scene === ACT.MISSILES) {
    const t = Number.isFinite(m.left) ? 1.2 - m.left : m.t;
    while (g.shots < SALVO.n && t >= SALVO.from + g.shots * SALVO.gap) {
      const { k, ...by } = SALVO.kick;
      const right = g.shots % 2 === 0;
      kick(
        s,
        { ...by, hr: right ? 26 : -26, [right ? 'kr' : 'kl']: -k, [right ? 'dr' : 'dl']: k },
        1,
      );
      g.shots++;
    }
  } else if (scene === ACT.SLAM && !g.shots && m.began > 1 && m.left <= 0.5) {
    g.shots = 1;
    kick(s, BLOW[ACT.SLAM]);
  } else if (scene === EXECUTION) {
    // A tick after the blow: his killer's eyes have it as the frame before drew it (glory/boss/).
    [BEATS.HOME + 1, BEATS.LAST + 1].forEach((at, i) => {
      if (e < at && m.e >= at) {
        kick(s, i ? OPENED : CUT);
      }
    });
  } else if (scene === ACT.RISE && !g.shots && m.left <= 0.5) {
    g.shots = 1;
    kick(s, OPENED, 0.7);
  } else if (scene === DEAD && !g.shots && m.t >= BLOWS) {
    g.shots = 1;
    kick(s, BLOWN);
  } else if (scene === DEAD && g.shots === 1 && m.t >= BLOWS + 0.46) {
    g.shots = 2;
    kick(s, BLOW[ACT.STOMP], 0.9);
  }
  struck(g, scene);
};

/** Hit: thrown off by what came through its armour, from where it came. */
const struck = (g: Machine, scene: number): void => {
  const hit = toldOf()?.hit;
  if (!hit) {
    return;
  }
  const seen = g.hit;
  g.hit = hit.n;
  if (seen === undefined || seen === hit.n || scene === DEAD) {
    return;
  }
  // `yaw` is a bearing in the world: over its hull, ahead and to its left.
  const at = hit.yaw - g.hull[0];
  const [ahead, left] = [Math.cos(at), Math.sin(at)];
  const k = [0.45, 0.8, 1.25][hit.plate];
  kick(
    g.s,
    {
      ...{
        hp: 26 * ahead,
        pp: 8 * ahead,
        hr: -24 * left,
        hy: 20 * left * ahead,
        nx: 40 * ahead,
        ny: -46 * left,
      },
      ...{
        rx: 14 * ahead,
        lx: 16 * ahead,
        kr: 30,
        kl: -30,
        dr: 40,
        dl: 50,
        vr: ahead < -0.4 ? 90 : 20,
        vl: ahead < -0.4 ? 90 : 20,
      },
      py: -0.09,
    },
    k,
  );
};
