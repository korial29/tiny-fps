// What a faction's ship is to whoever draws one: the same parts from the same makers, so that the tactics and the
// caves only choose whose. fleetOf() gives the tactics' meshes, built once a level of detail and a team.
import { teamRgb } from '../flag/flag';
import type { Vec3 } from '../mesh';
import { along } from '../shape/vec';
import { PAINT_K } from '../../shared/tactics/dropship/data';
import type { Legs } from './legs';
import type { Axes } from './parts';
import { PIVOT, podFrames } from './pods';

/** The makers of one ship's parts, at a level `lod`: 0 far, 2 near, 3 what stands before the player's eyes. */
export interface Kind {
  /** All that never moves on it but the pods; `open`, no bay in its mouth: whoever builds the inside puts it there. */
  body: (out: number[], lod: number, paint: number[], open?: boolean) => void;
  /** The four pods; each to its own of `each`, when given: it is what tilts. */
  pods: (out: number[], lod: number, paint: number[], each?: number[][]) => void;
  /** The ramp round its hinge, lying along +z. */
  ramp: (out: number[], lod: number, paint: number[]) => void;
  legs: (lod: number, paint: number[]) => Legs;
  /** One fan's blades about +y. */
  blades: (lod: number) => number[];
  /** What pulses, in `rgb`. */
  lights: (out: number[], rgb: number[], lod: number) => void;
}

export interface Ship {
  body: number[];
  ramp: number[];
  legs: Legs;
  blades: number[];
  /** Where each fan's blades turn: its middle and its pod's axes (the duct's is the second). */
  rotors: { c: Vec3; axes: Axes }[];
  lights: number[];
}

/** A faction's ship at a level of detail in a team's colour (fleetOf()). */
export type ShipOf = (lod: number, team: number) => Ship;

/** The team's colour as its paint on armour. */
export const paintOf = (team: number) => teamRgb(team).map(c => c * PAINT_K);

/** What `f` draws, on its own. */
export const drawnBy = (f: (out: number[]) => void) => {
  const out: number[] = [];
  f(out);
  return out;
};

export const fleetOf = (kind: Kind) => {
  const made = new Map<string, Ship>();
  /** The ship at level `lod` (0 far, 2 near; 1 is the near one) in `team`'s colours, built once. */
  const shipOf = (lod: number, team: number): Ship => {
    const key = `${lod ? 2 : 0} ${team}`;
    let s = made.get(key);
    if (!s) {
      const l = lod ? 2 : 0;
      const paint = paintOf(team);
      s = {
        body: drawnBy(out => {
          kind.body(out, l, paint);
          kind.pods(out, l, paint);
        }),
        ramp: drawnBy(out => kind.ramp(out, l, paint)),
        legs: kind.legs(l, paint),
        blades: l ? kind.blades(l) : [],
        rotors: podFrames().map(({ c, axes }) => ({ c: along(c, axes[1], PIVOT), axes })),
        lights: drawnBy(out => kind.lights(out, teamRgb(team), l)),
      };
      made.set(key, s);
    }
    return s;
  };
  /** Each ship the match can show (both levels of detail, both teams), a build to run ahead, in idle time. */
  const shipWarmups = (): (() => Ship)[] =>
    [0, 2].flatMap(lod => [0, 1].map(team => () => shipOf(lod, team)));
  return { shipOf, shipWarmups };
};
