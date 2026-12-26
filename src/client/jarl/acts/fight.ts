// The Jarl between two blows (docs/JARL.md): standing or walking (the gait is laid over, gait.ts),
// roaring as the fight starts, out of breath after a string of blows.
import { ACT } from '../../../shared/boss/data';
import { ROAR } from '../../../shared/boss/jarl/data';
import { TICK_HZ } from '../../../shared/constants/core';
import { mixed, plus } from '../../dictator/acts/body';
import { bump, drift, eased, knock } from '../../dictator/acts/life';
import { ARMS } from '../state';
import type { Stance } from './body';
import { DRAWN_IN, ROARING, SPENT_AXE, SPENT_BARE, SPENT_CLAWS } from './hunt-stances';
import { into } from '../../boss/clock';
import { course, strained, winded } from './moment';
import type { Scene } from './moment';

const TAU = 2 * Math.PI;

/** Ready: his weight going from one foot to the other, his shoulders rolling, his weapon weighed in his hands. */
export const ready: Scene = ({ T, stand, arms }) => {
  // From one foot to the other when he feels like it, quick on the way, then he stays on it a while.
  const over = (at: number) => {
    const v = Math.sin(TAU * (0.17 * at + 0.24 * drift(at, 110, 0.23))) * 2.2;
    return v / Math.sqrt(1 + v * v) + 0.22 * drift(at, 109, 0.9);
  };
  const [sway, mid, late] = [over(T), over(T - 0.22), over(T - 0.5)];
  const heft =
    0.35 * Math.sin(TAU * 0.27 * T + 1) + 0.8 * drift(T, 111, 0.6) + 0.3 * drift(T, 107, 1.4);
  const claws = arms === ARMS.CLAWS ? 1 : 0;
  return plus(winded(stand, T, 0.5 + 0.2 * claws, 0.47 + 0.24 * claws), {
    hips: [0.035 * sway, -0.012 * Math.abs(sway), 0.015 * drift(T, 112, 0.4)],
    pelvis: [0, 0.05 * drift(T, 113, 0.37), -0.03 * sway],
    spine: [0.02 * drift(T, 114, 0.5), 0.04 * drift(T, 115, 0.62) + 0.02 * mid, 0.025 * mid],
    chest: [0.025 * drift(T, 116, 0.7), 0.05 * drift(T, 139, 0.72) + 0.03 * late, 0.02 * late],
    neck: [0.03 * drift(T, 129, 1.1), -0.05 * drift(T, 117, 0.8), 0.02 * drift(T, 108, 0.9)],
    head: [0.03 * drift(T, 118, 0.7), 0.07 * drift(T, 119, 0.55), 0.03 * drift(T, 120, 0.6)],
    clavL: [0.06 * drift(T, 121, 0.9), 0.04 * heft],
    clavR: [0.06 * drift(T, 122, 0.8), -0.03 * heft],
    armR: [0.02 * heft, 0.03 * heft, 0.03 * drift(T, 123, 0.8)],
    armL: [0.03 * drift(T, 124, 0.9), 0.045 * drift(T, 125, 0.75), 0.03 * drift(T, 126, 0.85)],
    axe: [0, 0.05 * drift(T, 127, 0.5), 0.05 * heft, 0.05 * drift(T, 128, 0.6)],
  });
};

/** Out of breath, bent over what he holds; the last of it, he straightens. */
export const spent: Scene = m => {
  const { t, T, arms, left } = m;
  const low: Stance =
    arms === ARMS.AXE ? SPENT_AXE : arms === ARMS.CLAWS ? SPENT_CLAWS : SPENT_BARE;
  const up = eased(-left, [-0.8, 0]);
  // The axe first, then his other hand back to it.
  const b = mixed(low, m.stand, 0.8 * up, { axe: up, grip: eased(-left, [-0.62, 0.1]) });
  // Heavier at first, a deep one now and then.
  const k = (1.15 - 0.3 * eased(t, [0.6, 2.4])) * (1 - 0.5 * up) + 0.25 * drift(T, 130, 0.5);
  return plus(winded(b, T, k), {
    hips: [0.03 * drift(T, 131, 0.45), 0, 0],
    pelvis: [0.03 * knock(t, 0.15, 0.7, 1.4), 0, 0.04 * drift(T, 132, 0.4)],
    chest: [0.05 * knock(t, 0.2, 0.7, 1.4), 0, 0],
    head: [0.1 * knock(t, 0.28, 0.8, 1.3), 0.1 * drift(T, 133, 0.5), 0.05 * drift(T, 134, 0.45)],
  });
};

/** His arms on their way down from it: ahead of him, not through his own shoulders. */
const LOWERED: Partial<Stance> = {
  armR: [0.68, 1.72, -0.62, 0, 1, -0.5, 0.3, 0, 0, 0, -0.5, 0.8, 0.1],
  armL: [-0.66, 1.5, -0.56, 0, -1, -0.5, 0.4, 0, 0, 0, 0.3, 0.8, -0.2],
};

/** The fight starts: he draws himself in, then roars, his axe up over him. */
export const roar: Scene = m => {
  const u = into(m, ROAR / TICK_HZ);
  const b = course(
    [
      [0, m.stand],
      [0.5, DRAWN_IN],
      [0.62, DRAWN_IN],
      [0.86, ROARING],
      [1.56, ROARING],
      [1.78, { ...mixed(ROARING, m.stand, 0.5), ...LOWERED }],
      [2, m.stand],
    ],
    u,
    0.04,
  );
  const k = eased(u, [0.7, 0.86]) * (1 - eased(u, [1.45, 1.75]));
  const far = eased(u, [0.78, 1.6]);
  return plus(strained(b, m.T, 1.5 * k), {
    pelvis: [
      -0.05 * bump(u, 0.62, 1.05),
      0.12 * bump(u, 0.15, 0.8) + 0.05 * k * drift(m.T, 147, 1.1),
      0.03 * k * drift(m.T, 148, 0.9),
    ],
    // His roar thrown round: from his left to his right.
    chest: [-0.09 * bump(u, 0.68, 1.1), k * (0.12 - 0.24 * far), 0],
    neck: [-0.08 * bump(u, 0.7, 1.16), k * (0.08 - 0.16 * far), 0],
    head: [
      -0.14 * bump(u, 0.74, 1.24) + 0.05 * k * drift(m.T, 135, 3),
      k * (0.16 - 0.34 * far),
      0.08 * k * drift(m.T, 136, 1.4),
    ],
    armR: [0.05 * k * drift(m.T, 137, 1.7), 0.06 * bump(u, 0.8, 1.2), 0],
    armL: [-0.05 * bump(u, 0.8, 1.3), 0.05 * k * drift(m.T, 138, 1.5), 0],
  });
};

/** The acts he walks in as he pleases: his feet are the gait's. */
export const LOOSE: number[] = [ACT.FIGHT, ACT.REST, ACT.BARE, ACT.FLURRY];
