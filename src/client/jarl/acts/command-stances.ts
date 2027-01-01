// The Jarl's stances before he fights (docs/JARL.md "The start and the end"): his cinematic, his order, his watch. Metres
// from his feet's place (x his right, y up, -z ahead), radians (bowed forward, turned to his left, leaned to his left).
import type { Stance } from './body';
import { HUNTING, arm, both, foot } from './data';

/** His axe on his right shoulder, its head behind him, his left hand hanging. */
export const SHOULDERED: Stance = {
  hips: [-0.035, 1.312, 0.02],
  pelvis: [0.02, 0.03, -0.03],
  spine: [0.05, 0.02, 0.03],
  chest: [0.07, -0.03, 0.03],
  neck: [0.06, 0.03, 0.01],
  head: [-0.06, 0.04, 0.03],
  clavL: [-0.02, 0.03],
  clavR: [0.1, 0.06],
  legR: foot(0.31, 0.06, -0.44),
  legL: foot(-0.27, -0.08, 0.28),
  ...both(
    arm([0.56, 1.6, -0.5], [0.9, -1, 0.2], [0, 0.8, 0.55]),
    arm([-0.66, 1.25, -0.1], [-0.9, 0.1, 0.9], [0.45, 0, -0.9]),
  ),
  axe: [1, 0.12, 0.78, 0.6, 0.75, 0.35, -0.55, 0],
  grip: [0, 0.5, 0.06],
};
/** The axe's head let down on the sand across him, his weight on the haft. */
export const LEANT: Stance = {
  hips: [0.05, 1.295, 0.04],
  pelvis: [0.08, -0.05, 0.03],
  spine: [0.1, -0.03, -0.02],
  chest: [0.1, -0.05, -0.04],
  neck: [0.05, 0.06, 0.01],
  head: [-0.17, 0.07, 0.02],
  clavL: [0, 0.02],
  clavR: [0.03, 0.12],
  legR: foot(0.27, 0.1, -0.4),
  legL: foot(-0.32, -0.2, 0.36),
  ...both(
    arm([0.77, 1.25, -0.42], [1, 0, 0.35], [0, -0.55, -0.8]),
    arm([-0.64, 1.27, -0.16], [-0.9, 0.1, 0.9], [0.5, 0, -0.85]),
  ),
  axe: [1, 0.12, -0.7, -0.75, 0.35, -0.5, -0.5, 1],
  grip: [0, 0.3, 0.3],
};

/** `b`'s axe on his shoulder and the arm that holds it, gone round with his trunk `way` radians to his left. */
const borne = (b: Stance, way: number): Pick<Stance, 'armR' | 'axe'> => {
  const [c, s] = [Math.cos(way), Math.sin(way)];
  const round = (a: number[], ...from: number[]) => {
    const o = [...a];
    for (const i of from) {
      [o[i], o[i + 2]] = [c * a[i] + s * a[i + 2], c * a[i + 2] - s * a[i]];
    }
    return o;
  };
  return { armR: round(b.armR, 0, 4, 7, 10), axe: round(b.axe, 1, 4) };
};

/** He hears them: drawn up, his breath held. */
export const HEARS: Stance = {
  ...SHOULDERED,
  hips: [-0.03, 1.325, 0.01],
  pelvis: [-0.01, 0.03, -0.03],
  spine: [0.01, 0.02, 0.02],
  chest: [-0.01, 0, 0.03],
  neck: [-0.03, 0.05, 0],
  head: [-0.13, 0.08, 0.05],
  clavL: [0.08, -0.03],
  clavR: [0.16, 0.02],
};
/** Over his left shoulder: his head and his neck alone, his trunk a little after them. */
export const GLANCES: Stance = {
  ...HEARS,
  spine: [0.01, 0.1, 0.02],
  chest: [0.01, 0.2, 0.05],
  neck: [0.03, 0.46, 0.04],
  head: [-0.02, 0.68, -0.05],
  clavL: [0.06, -0.14],
  ...borne(SHOULDERED, 0.28),
};
/** Coming round: his shoulders ahead of his hips, the axe coming off. */
export const ROUNDS: Stance = {
  ...SHOULDERED,
  hips: [0, 1.25, 0],
  pelvis: [0.08, 0.12, 0.05],
  spine: [0.1, 0.18, 0.05],
  chest: [0.09, 0.28, 0.04],
  neck: [0.02, 0.2, 0],
  head: [-0.12, 0.3, 0],
  clavL: [0.04, -0.1],
  ...borne(SHOULDERED, 0.54),
  armL: arm([-0.78, 1.34, -0.12], [-0.9, 0.1, 0.9], [0.45, 0.2, -0.9]),
};
/** His axe down across him, his left hand shut on it: HUNTING, heavier. */
export const TAKEN: Stance = {
  ...HUNTING,
  hips: [0.01, 1.29, 0.0],
  pelvis: [0.09, 0.04, 0.02],
  spine: [0.1, 0.02, -0.01],
  chest: [0.1, 0.02, -0.01],
};
/** He looks him over: his head down and to one side, then the other, his chin up at the end. */
export const LOOKS_LOW: Stance = {
  ...HUNTING,
  hips: [0.03, 1.305, -0.02],
  pelvis: [0.06, 0.05, 0.03],
  chest: [0.12, -0.03, 0.01],
  neck: [0.08, -0.14, 0.04],
  head: [-0.09, -0.2, 0.13],
};
export const LOOKS_UP: Stance = {
  ...HUNTING,
  hips: [-0.03, 1.32, 0.01],
  spine: [0.05, 0.05, 0],
  chest: [0.03, 0.08, -0.01],
  neck: [-0.02, 0.06, -0.03],
  head: [-0.25, 0.1, -0.08],
};

/** The order: his left arm wound across him, his weight back. */
export const WINDS: Stance = {
  hips: [0.08, 1.235, 0.11],
  pelvis: [0.0, -0.2, -0.02],
  spine: [0.03, -0.17, -0.03],
  chest: [0.04, -0.3, -0.04],
  neck: [0.03, 0.26, 0],
  head: [-0.12, 0.36, 0.05],
  clavL: [0.14, 0.3],
  clavR: [0.02, -0.08],
  legR: foot(0.31, 0.16, -0.5),
  legL: foot(-0.27, -0.16, 0.24),
  ...both(
    arm([0.74, 1.36, -0.04], [0.9, -0.3, 0.7], [0.2, 0.7, -0.6]),
    arm([0.1, 1.83, -0.56], [-0.9, -0.5, -0.3], [0.1, 0.9, 0.3]),
  ),
  axe: [1, 0.35, 0.72, -0.55, 0.6, -0.5, -0.6, 0],
  grip: [0, 0.55, 0],
};
/** Thrown out at them, wide of his shoulder's skull so that it shows from behind as from red, his whole weight after it on his left foot. */
export const SENDS: Stance = {
  hips: [-0.05, 1.235, -0.2],
  pelvis: [0.12, 0.14, 0.03],
  spine: [0.1, 0.12, 0.03],
  chest: [0.08, 0.2, 0.05],
  neck: [-0.02, -0.16, 0],
  head: [-0.27, -0.24, 0],
  clavL: [0.16, 0.16],
  clavR: [-0.02, -0.16],
  legR: [...foot(0.3, 0.2, -0.5).slice(0, 6), 0.16, 0, -0.5, 0.15],
  legL: foot(-0.3, -0.56, 0.16),
  ...both(
    arm([0.76, 1.36, 0.08], [0.9, -0.2, 0.8], [0.2, 0.6, -0.7]),
    arm([-1.3, 2.28, -0.6], [-0.5, -1, 0.5], [0.4, 0.55, -0.75]),
  ),
  axe: [1, 0.4, 0.55, -0.72, 0.5, -0.7, -0.3, 0],
  grip: [0, 0.55, 0],
};
