// The statue the revolt pulled off its drum: a fighter of the player's own faction in bronze (the user, 2027-01-01),
// the marine for the Terrans, the ninja for the Hyoko, the Hunter for the Krigare, as the game itself draws them.
// Their own frame is a fighter's: metres of a man, his feet on 0, looking along -z, his right hand along +x.
import { ROLE } from '../../../shared/kit';
import { FORGED } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { JOINT as J, axis, mul } from '../../rig';
import type { Quat } from '../../rig';

/** A plane that breaks him: what is past `at` along `n` comes off. */
export interface Break {
  at: Vec3;
  n: Vec3;
  /** Only in this ball: its middle and its radius. */
  within?: readonly [Vec3, number];
}

export interface Figure {
  role: number;
  /** His weapon in hand, as his player's state has it. */
  state: { rifled?: number; wield?: boolean; ammo: number };
  /** How closed his hands are, left then right. */
  curls: [number, number];
  /** Metres of statue a metre of him. */
  k: number;
  rot: Quat[];
  /** What broke off him: his weapon's end, or an arm. */
  limb: Break;
  /** That piece on the ground: turned about its own length, its heading, where its middle lies. */
  piece: { roll: number; yaw: number; at: readonly [number, number] };
  /**
   * Lying: turned about his own length towards the south (0 his face to the sky), his heading, where his broken shins are, how
   * far he sank into the paving (metres): the Hunter, the thickest, lies the deepest, for the three of them stop a
   * body by the same boxes. */
  lie: { roll: number; yaw: number; at: readonly [number, number]; sunk: number };
}

/** Where his shins broke, metres of a man over his soles. */
export const SHIN = 0.33;
/** The bronze's thickness at a break, metres of a man, how far the tear runs each side of it, and how deep the hollow is seen. */
export const TEAR = { thick: 0.017, run: 0.05, lump: 0.055, fine: 0.022, deep: 0.13 };
/** Pieces of the torn line follow each other when their ends are this near, metres of a man; fewer of them than `few` are a crack, not a break. */
export const KNIT = { near: 0.003, few: 12 };
/** How far what lies has sunk into the paving, metres. */
export const SUNK = 0.1;
/** The levels of detail he is drawn in near, from afar and in the shadow maps (soldier/draw.ts). */
export const LEVELS = { near: 3, far: 1, shade: 0 };
/**
 * The layer of his bronze: forged steel's, a tight highlight without the clear coat's pale edge, which whitened
 * every thin plate seen from behind. Its own scratches are in the program of what moves alone.
 */
export const PATINA = FORGED;

const X: Vec3 = [1, 0, 0];
const Y: Vec3 = [0, 1, 0];
const Z: Vec3 = [0, 0, 1];
const turned = (x: number, y = 0, z = 0): Quat =>
  mul(axis(Y, y), mul(axis(Z, z), axis(X, x))) as Quat;

/** Upright on both feet, one a little before the other, his chest out: a monument's stand. */
const stand = (
  arms: Partial<Record<number, Quat>>,
  apart = 0.1,
  head = turned(0, -0.1),
): Quat[] => {
  const own: Record<number, Quat> = {
    [J.SPINE]: turned(0.05, 0.05),
    [J.CHEST]: turned(0.06, 0.06),
    [J.NECK]: turned(-0.04),
    [J.HEAD]: head,
    [J.THIGH_L]: turned(0.16, 0.14, -apart),
    [J.SHIN_L]: turned(-0.1),
    [J.FOOT_L]: turned(-0.06, 0.1, apart),
    [J.THIGH_R]: turned(-0.1, -0.16, apart),
    [J.SHIN_R]: turned(-0.06),
    [J.FOOT_R]: turned(0.16, -0.12, -apart),
    ...arms,
  };
  return Array.from({ length: J.TOE_R + 1 }, (_, j) => own[j] ?? turned(0));
};

const MARINE: Figure = {
  role: ROLE.MARINE,
  state: { rifled: 1, ammo: 20 },
  curls: [0.45, 0.72],
  k: 3.3,
  // His rifle at the shoulder, both arms as he holds it in play (carried()),
  // his shoulders turned behind it.
  rot: stand({
    [J.SPINE]: turned(0.05, -0.12),
    [J.CHEST]: turned(0.06, -0.42),
    [J.NECK]: turned(-0.04, 0.22),
    [J.HEAD]: turned(0, 0.2),
    [J.CLAVICLE_L]: [0, 0.004, -0.024, 1],
    [J.ARM_L]: [0.459, 0.093, 0.244, 0.849],
    [J.FOREARM_L]: [0.507, 0.249, 0.126, 0.815],
    [J.HAND_L]: [-0.182, 0.316, -0.059, 0.929],
    [J.CLAVICLE_R]: [0, 0.009, 0.03, 1],
    [J.ARM_R]: [0.505, 0.432, 0.3, 0.685],
    [J.FOREARM_R]: [0.554, -0.366, -0.273, 0.697],
    [J.HAND_R]: [-0.145, 0.081, 0.233, 0.958],
  }),
  limb: { at: [0, 1.6, -0.5], n: [0, 0, -1] },
  piece: { roll: 1.35, yaw: 0.25, at: [-4.6, 2] },
  lie: { roll: 0.6, yaw: 0.06, at: [-2.5, 9.7], sunk: SUNK },
};

const NINJA: Figure = {
  role: ROLE.NINJA,
  state: { wield: true, ammo: -1 },
  curls: [0.9, 0.9],
  k: 3.3,
  // His katana upright before him in both hands.
  rot: stand({
    [J.CLAVICLE_L]: [-0.001, -0.136, -0.005, 0.991],
    [J.ARM_L]: [0.557, -0.175, -0.1, 0.806],
    [J.FOREARM_L]: [0.508, 0.129, 0.048, 0.85],
    [J.HAND_L]: [-0.175, 0.178, 0.01, 0.968],
    [J.CLAVICLE_R]: [-0.004, 0.163, 0.029, 0.986],
    [J.ARM_R]: [0.568, 0.128, 0.283, 0.762],
    [J.FOREARM_R]: [0.472, -0.228, -0.095, 0.846],
    [J.HAND_R]: [0, -0.288, 0, 0.958],
  }),
  limb: { at: [0, 1.99, -0.5], n: [0, 1, 0] },
  piece: { roll: 0.2, yaw: 0.25, at: [-4.6, 2] },
  lie: { roll: 0.6, yaw: 0.06, at: [-2.5, 9.7], sunk: SUNK },
};

const HUNTER: Figure = {
  role: ROLE.HUNTER,
  state: { wield: true, ammo: -1 },
  curls: [0.55, 0.45],
  k: 2.85,
  // His claws raised before him; the other arm held off his side, which the fall broke.
  rot: stand(
    {
      [J.CLAVICLE_L]: [0.006, 0.073, 0.035, 0.997],
      [J.ARM_L]: turned(0.15, 0, -0.55),
      [J.FOREARM_L]: turned(0.5),
      [J.CLAVICLE_R]: [0.003, -0.056, 0.003, 0.998],
      [J.ARM_R]: turned(1.2, -0.3, 0.15),
      [J.FOREARM_R]: turned(1.2, 0.1),
      [J.HAND_R]: turned(-0.1),
    },
    0.1,
    turned(-0.08, -0.16),
  ),
  limb: { at: [-0.53, 1.3, 0.02], n: [-0.5, -0.8, -0.3], within: [[-0.66, 1.15, -0.08], 0.32] },
  piece: { roll: 0.5, yaw: 0.35, at: [-4.6, 2] },
  lie: { roll: 0.6, yaw: 0.06, at: [-2.5, 9.7], sunk: 0.45 },
};

/** The statue of the faction `role`; of nobody's, the Terrans' (the xenos raise none). */
export const figureOf = (role?: number): Figure =>
  role === ROLE.NINJA ? NINJA : role === ROLE.HUNTER ? HUNTER : MARINE;
