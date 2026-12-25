// The Dictator's stances in his shell of stones (docs/BOSS.md "SHELL"; acts/shell.ts, throws.ts,
// raise.ts), beside stances.ts's: body.ts says what the numbers are. Each gesture is written with
// his right hand leading; mirrored() makes the other side's. No hand goes further than about 0.95 m
// from his axis, nor over 2.2 m: the stones turn from 1.13 m on, the lid is at 2.24 m.
import type { Body } from './body';
import { SPENT } from './data';
import { HUNG } from './stances';

/** Between two gestures: upright, the chest out, both hands before him and open, palms down, as on a leash. */
export const POISED: Body = {
  ...HUNG,
  hips: [0, 1.03, 0],
  pelvis: [0.05, 0.05, 0.02],
  spine: [-0.05, 0.02, -0.02],
  chest: [-0.1, -0.05, 0.01],
  neck: [0.1, -0.02, 0],
  head: [0.13, 0, 0.03],
  clavL: [0.03, 0.02],
  clavR: [0.07, 0.06],
  legL: [-0.11, 0.17, 0.13, -0.2, 0.6, -0.7, 0.88, 0, 0.14, 0],
  legR: [0.1, 0.31, 0.29, 0.2, 0.6, -0.72, 1.08, 0, -0.17, 0],
  armL: [-0.24, -0.29, -0.22, 1, -1, -0.5, 0.5, 0.05, -0.2, -1, -0.35, 1, -0.2],
  armR: [0.26, -0.2, -0.29, 1, 1, -0.55, 0.45, -0.1, 0, -1, 0.3, 1, 0],
};

/** The rings and the shove drawn in: folded over his crossed forearms, the knees up, the eyes on them under his brow. */
export const FURLED: Body = {
  ...POISED,
  hips: [0, 1.01, 0.05],
  pelvis: [0.26, -0.12, 0.02],
  spine: [0.22, -0.08, 0.02],
  chest: [0.18, -0.08, 0],
  neck: [-0.06, 0.1, 0],
  head: [-0.16, 0.1, 0],
  clavL: [0.18, 0.4],
  clavR: [0.26, 0.42],
  legL: [-0.11, 0.33, 0.14, -0.22, 0.7, -0.9, 0.95, 0, 0.1, 0],
  legR: [0.1, 0.45, 0.26, 0.2, 0.7, -0.9, 1.15, 0, -0.12, 0.1],
  armL: [0.1, -0.2, -0.27, 1, -1, -0.6, 0.35, 0.65, 0.6, -0.35, -0.4, 0.5, -0.75],
  armR: [-0.12, -0.12, -0.31, 1, 1, -0.6, 0.2, -0.65, 0.65, -0.35, 0.4, 0.5, -0.75],
};

/** A ring thrown: both arms flung out to the sides, the right one higher, the chest open, the legs left behind. */
export const FLUNG: Body = {
  ...POISED,
  hips: [0, 1.06, -0.04],
  pelvis: [-0.02, 0.1, -0.02],
  spine: [-0.14, 0.06, -0.03],
  chest: [-0.2, 0.06, -0.03],
  neck: [0.08, -0.08, 0],
  head: [0.06, -0.08, 0],
  clavL: [0.1, -0.2],
  clavR: [0.24, -0.24],
  legL: [-0.15, 0.2, 0.2, -0.25, 0.6, -0.6, 1.0, 0, 0.2, 0],
  legR: [0.14, 0.3, 0.38, 0.24, 0.6, -0.6, 1.2, 0, -0.22, 0],
  armL: [-0.5, -0.06, -0.14, 1, -0.3, -1, 0.3, -1, 0.35, -0.35, 0.3, 0.8, 0.5],
  armR: [0.48, 0.17, -0.1, 1, 0.35, -1, 0.3, 1, 0.5, -0.25, -0.3, 0.7, 0.6],
};

/** The shove: both palms thrust out before him, low and short, his weight behind them. */
export const SHOVED: Body = {
  ...FURLED,
  hips: [0, 1.04, -0.05],
  pelvis: [0.1, 0.08, 0],
  spine: [0.05, 0.05, 0],
  chest: [-0.02, 0.05, 0],
  neck: [0, -0.04, 0],
  head: [-0.02, -0.06, 0],
  clavL: [0.06, 0.25],
  clavR: [0.1, 0.3],
  legL: [-0.14, 0.22, 0.24, -0.22, 0.6, -0.7, 1.05, 0, 0.16, 0],
  legR: [0.13, 0.34, 0.36, 0.22, 0.6, -0.7, 1.2, 0, -0.18, 0],
  armL: [-0.3, -0.12, -0.38, 1, -1, -0.6, 0.3, -0.25, 0.75, -0.65, 0.1, 0.7, 0.75],
  armR: [0.26, -0.04, -0.41, 1, 1, -0.6, 0.3, 0.2, 0.8, -0.6, -0.1, 0.65, 0.8],
};

/** The low wave drawn up: both arms over him, stretched from the toes to the hands. */
export const REARED: Body = {
  ...POISED,
  hips: [0, 1.09, 0],
  pelvis: [-0.04, -0.06, 0.02],
  spine: [-0.14, -0.04, 0],
  chest: [-0.18, -0.04, 0],
  neck: [-0.06, 0, 0],
  head: [-0.02, 0.02, 0],
  clavL: [0.34, 0.1],
  clavR: [0.48, 0.05],
  legL: [-0.1, 0.17, 0.12, -0.2, 0.6, -0.7, 1.1, 0, 0.12, 0],
  legR: [0.09, 0.24, 0.26, 0.2, 0.6, -0.7, 1.25, 0, -0.14, 0],
  armL: [-0.24, 0.39, -0.12, 1, -1, -0.4, -0.1, -0.1, 0.9, -0.35, -0.4, 0.4, 0.8],
  armR: [0.2, 0.44, -0.14, 1, 1, -0.4, -0.1, 0.05, 0.95, -0.35, 0.4, 0.4, 0.8],
};

/** Struck down: folded, both palms at the floor's height, the knees snatched up under him. */
export const SLAMMED: Body = {
  ...POISED,
  hips: [0, 0.95, 0.08],
  pelvis: [0.4, 0.06, 0.02],
  spine: [0.3, 0.04, 0],
  chest: [0.22, 0.04, 0],
  neck: [-0.12, -0.04, 0],
  head: [-0.2, -0.04, 0],
  clavL: [-0.06, 0.22],
  clavR: [-0.1, 0.28],
  legL: [-0.14, 0.38, 0.12, -0.26, 0.6, -0.9, 0.8, 0, 0.16, 0],
  legR: [0.12, 0.5, 0.26, 0.24, 0.6, -0.9, 1.1, 0, -0.18, 0.1],
  armL: [-0.24, -0.42, -0.16, 1, -1, 0.1, 0.5, -0.3, -0.5, -0.9, -0.3, 1, -0.4],
  armR: [0.2, -0.43, -0.22, 1, 1, 0.1, 0.5, 0.2, -0.45, -1, 0.3, 1, -0.4],
};

/** A fan drawn: the right hand cocked back by his ear, the trunk wound after it, the left one held out at its mark. */
export const COCKED: Body = {
  ...POISED,
  hips: [0.02, 1.04, 0.04],
  pelvis: [0.02, -0.28, -0.03],
  spine: [-0.06, -0.18, -0.05],
  chest: [-0.12, -0.18, -0.06],
  neck: [0.08, 0.28, 0],
  head: [0.1, 0.3, 0.02],
  clavL: [0.05, 0.25],
  clavR: [0.22, -0.18],
  legL: [-0.12, 0.26, 0, -0.22, 0.6, -0.8, 0.75, 0, 0.06, 0],
  legR: [0.13, 0.28, 0.34, 0.26, 0.6, -0.6, 1.15, 0, -0.3, 0],
  armL: [-0.02, -0.06, -0.46, 1, -0.7, -1, 0, 0.05, 0.15, -1, -0.5, 1, 0.1],
  armR: [0.37, 0.13, -0.02, 1, 0.9, -0.5, 0.7, 0.15, 1, 0.05, 0.35, -0.05, 1],
};

/** Thrown: the right arm whipped across before him, the trunk gone after it, the left one swept back. */
export const HURLED: Body = {
  ...COCKED,
  hips: [-0.02, 1.03, -0.06],
  pelvis: [0.14, 0.26, 0.04],
  spine: [0.12, 0.18, 0.04],
  chest: [0.08, 0.18, 0.04],
  neck: [-0.02, -0.26, 0],
  head: [-0.04, -0.28, 0],
  clavL: [0.04, -0.12],
  clavR: [0.04, 0.38],
  legL: [-0.13, 0.22, 0.28, -0.24, 0.6, -0.7, 1.05, 0, 0.26, 0],
  legR: [0.1, 0.36, 0.14, 0.2, 0.6, -0.8, 0.95, 0, -0.08, 0],
  armL: [-0.33, -0.33, 0.03, 1, -0.8, 0, 0.8, -0.4, -0.8, -0.1, -0.9, 0.3, 0.4],
  armR: [-0.1, -0.08, -0.48, 1, 0.9, -0.6, 0.3, -0.35, -0.15, -1, 0.35, 1, -0.1],
};

/** The spiral stirred: one hand high, palm down, one low, palm up, a ball's width between, and round. */
export const STIRRING: Body = {
  ...POISED,
  hips: [0, 1.05, 0],
  pelvis: [0.03, 0, 0],
  spine: [-0.08, 0, -0.04],
  chest: [-0.12, 0, -0.05],
  neck: [0.1, 0, 0.03],
  head: [0.1, 0, 0.04],
  clavL: [-0.02, 0.15],
  clavR: [0.24, 0.12],
  legL: [-0.13, 0.19, 0.12, -0.22, 0.6, -0.7, 0.9, 0, 0.16, 0],
  legR: [0.12, 0.34, 0.25, 0.22, 0.6, -0.7, 1.1, 0, -0.18, 0],
  armL: [-0.13, -0.33, -0.27, 1, -1, -0.4, 0.5, 0.5, 0.1, -0.9, -0.15, -1, -0.15],
  armR: [0.17, 0.2, -0.31, 1, 1, -0.5, 0.2, -0.4, 0.35, -0.85, 0.3, 0.9, 0.4],
};

/** As GATHER starts: what he held let go, the breath out of him, not beaten: the head sinks, the hands fall open. */
export const EMPTIED: Body = {
  ...POISED,
  hips: [0, 0.99, 0.04],
  pelvis: [0.16, 0.03, 0.03],
  spine: [0.18, 0, 0.03],
  chest: [0.18, 0.02, 0.02],
  neck: [0.2, 0, 0.03],
  head: [0.22, 0.03, 0.05],
  clavL: [-0.12, 0.18],
  clavR: [-0.08, 0.2],
  legL: [-0.11, 0.14, 0.06, -0.19, 0.6, -0.8, 0.85, 0, 0.12, 0],
  legR: [0.1, 0.22, 0.2, 0.19, 0.6, -0.8, 1.05, 0, -0.15, 0],
  armL: [-0.13, -0.48, -0.14, 1, -0.9, -0.1, 0.8, 0.1, -0.85, -0.5, -0.9, 0.1, -0.3],
  armR: [0.15, -0.47, -0.17, 1, 0.9, -0.1, 0.8, -0.1, -0.85, -0.55, 0.9, 0.15, -0.3],
};

/** The light coming to him: the elbows in at his ribs, the palms up and open, the head going back. */
export const BASKING: Body = {
  ...POISED,
  hips: [0, 1.04, -0.02],
  pelvis: [0.03, 0.02, 0.02],
  spine: [-0.1, 0, 0.01],
  chest: [-0.14, 0.03, 0],
  neck: [-0.16, 0, 0.02],
  head: [-0.24, 0.03, 0.03],
  clavL: [0, -0.1],
  clavR: [0.05, -0.12],
  legL: [-0.1, 0.16, 0.14, -0.2, 0.6, -0.7, 0.98, 0, 0.13, 0],
  legR: [0.09, 0.26, 0.28, 0.19, 0.6, -0.7, 1.15, 0, -0.16, 0],
  armL: [-0.17, -0.27, -0.2, 1, -0.5, -1, 0.7, -0.45, 0.1, -1, -0.1, -1, -0.15],
  armR: [0.15, -0.22, -0.24, 1, 0.45, -1, 0.7, 0.35, 0.2, -1, 0.1, -1, -0.2],
};

/** Full of it: arched, the chest swollen, the head thrown back, the hands drawn up to his breast, still open, a knee drawn up. */
export const BRIMMING: Body = {
  ...BASKING,
  hips: [0, 1.09, -0.05],
  pelvis: [-0.02, -0.02, 0],
  spine: [-0.2, 0, -0.01],
  chest: [-0.24, 0.04, 0],
  neck: [-0.28, 0, 0],
  head: [-0.38, 0, -0.03],
  clavL: [0.14, -0.22],
  clavR: [0.2, -0.24],
  legL: [-0.12, 0.2, 0.26, -0.22, 0.6, -0.6, 1.15, 0, 0.17, 0],
  legR: [0.12, 0.42, 0.24, 0.22, 0.6, -0.7, 1.2, 0, -0.18, 0],
  armL: [-0.2, -0.13, -0.17, 1, -0.6, -1, 0.6, -0.55, 0.4, -0.75, 0, -1, -0.5],
  armR: [0.17, -0.07, -0.21, 1, 0.55, -1, 0.6, 0.45, 0.5, -0.8, 0, -1, -0.55],
};

/** Shut on it: the fists snatched to his ribs, the chin down, the eyes back on them. */
export const CLENCHED: Body = {
  ...POISED,
  hips: [0, 1.01, 0.03],
  pelvis: [0.14, -0.05, 0],
  spine: [0.12, -0.03, 0],
  chest: [0.04, -0.03, 0],
  neck: [0.12, 0.03, 0],
  head: [0.18, 0.04, 0],
  clavL: [0.16, -0.05],
  clavR: [0.2, -0.02],
  legL: [-0.12, 0.28, 0.12, -0.22, 0.65, -0.8, 0.95, 0, 0.12, 0],
  legR: [0.11, 0.38, 0.26, 0.21, 0.65, -0.8, 1.12, 0, -0.14, 0.1],
  armL: [-0.13, -0.3, -0.1, 1, -0.7, -0.4, 1, 0.25, 0.25, -1, -0.6, -0.8, -0.2],
  armR: [0.11, -0.27, -0.14, 1, 0.7, -0.4, 1, -0.25, 0.3, -1, 0.6, -0.8, -0.2],
};

/** RISE into the shell, still on his knees: bowed, both hands driven down to the floor, palms up, under the stones. */
export const DELVED: Body = {
  ...SPENT,
  hips: [0, 0.54, 0.08],
  pelvis: [0.42, 0.06, 0],
  spine: [0.4, 0.05, 0.03],
  chest: [0.34, 0.06, 0.03],
  neck: [-0.02, -0.04, 0],
  head: [-0.1, -0.05, 0],
  clavL: [-0.08, 0.3],
  clavR: [-0.12, 0.34],
  armL: [-0.36, 0.24, -0.36, 0, -1, 0.4, 0.4, -0.3, -0.5, -0.8, -0.5, -0.8, 0.3],
  armR: [0.4, 0.2, -0.3, 0, 1, 0.4, 0.4, 0.35, -0.55, -0.8, 0.5, -0.8, 0.3],
};

/** The first of them out: the back straightening under the load, the arms bent, the palms up at his hips. */
export const HAULED: Body = {
  ...DELVED,
  hips: [0, 0.74, 0.02],
  pelvis: [0.2, -0.05, 0],
  spine: [0.14, -0.04, 0],
  chest: [0.08, -0.04, 0],
  neck: [-0.06, 0.04, 0],
  head: [-0.12, 0.05, 0],
  clavL: [0.26, 0.05],
  clavR: [0.34, 0.08],
  legL: [-0.17, 0.12, 0.4, -0.19, 0.25, -0.7, 1.35, 0, 0.1, 0.1],
  legR: [0.17, 0.13, 0.45, 0.19, 0.25, -0.7, 1.4, 0, -0.14, 0.15],
  armL: [-0.32, -0.28, -0.16, 1, -0.7, -0.6, 0.9, -0.5, -0.05, -0.9, -0.1, -1, 0],
  armR: [0.33, -0.22, -0.2, 1, 0.7, -0.6, 0.9, 0.5, 0.05, -0.9, 0.1, -1, 0],
};

/** Off the floor among them: the arms wide, the palms up, the chest open, the legs hanging. */
export const LIFTED: Body = {
  ...POISED,
  hips: [0, 1.04, -0.03],
  pelvis: [-0.02, 0.06, 0],
  spine: [-0.14, 0.02, 0.02],
  chest: [-0.2, 0.04, 0],
  neck: [-0.1, 0, 0],
  head: [-0.14, 0, 0.02],
  clavL: [0.24, -0.16],
  clavR: [0.32, -0.18],
  legL: [-0.13, 0.17, 0.18, -0.22, 0.6, -0.6, 1, 0, 0.16, 0],
  legR: [0.12, 0.28, 0.34, 0.22, 0.6, -0.6, 1.2, 0, -0.2, 0],
  armL: [-0.45, 0.08, -0.08, 1, -0.5, -1, 0.2, -0.9, 0.5, -0.3, -0.4, -0.8, -0.2],
  armR: [0.43, 0.17, -0.1, 1, 0.5, -1, 0.2, 0.85, 0.6, -0.3, 0.45, -0.75, -0.2],
};

/** The bar empty, the stones blown off him: the arms and the chest thrown open, the shins already under him. */
export const BLOWN: Body = {
  ...POISED,
  hips: [0, 0.97, -0.02],
  pelvis: [-0.02, 0.06, 0.03],
  spine: [-0.13, 0, 0.04],
  chest: [-0.14, 0.05, 0.03],
  neck: [-0.16, 0, 0.03],
  head: [-0.26, 0.04, 0.05],
  clavL: [0.2, -0.12],
  clavR: [0.14, -0.15],
  legL: [-0.17, 0.19, 0.24, -0.23, 0.5, -0.7, 1.2, 0, 0.13, 0],
  legR: [0.18, 0.27, 0.32, 0.22, 0.5, -0.7, 1.35, 0, -0.18, 0.1],
  armL: [-0.47, 0.02, 0.02, 1, -0.5, -0.8, 0.5, -0.9, 0.1, -0.2, 0, 0.7, 0.7],
  armR: [0.42, -0.1, 0, 1, 0.5, -0.8, 0.5, 0.9, -0.1, -0.3, 0, 0.7, 0.7],
};
