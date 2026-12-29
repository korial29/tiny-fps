import type { Legs } from '../../dropship/legs';
import type { Axes } from '../../dropship/parts';
import type { Vec3 } from '../../mesh';

/** A rotor's place in the ship's space: its middle, its axes (its shaft the second) and the way it turns. */
export interface Rotor {
  c: Vec3;
  axes: Axes;
  way: 1 | -1;
}

/** A ship built: all that never moves on it, then each moving part in its own space. */
export interface EvacShip {
  still: number[];
  /** What holds each rotor, in the rotors' order: about the rotor's middle, on the ship's axes. It tilts about x. */
  pods: number[][];
  /** The ramp round its hinge, lying along +z, its walking face up. */
  ramp: number[];
  /** Its landing legs, which unfold; without them it stands on what is still of it. */
  legs?: Legs;
  /** One rotor about its shaft (y), and where it turns: every rotor is this one. */
  rotor: number[];
  rotors: readonly Rotor[];
  /** What pulses: its position lights. */
  lights: number[];
}
