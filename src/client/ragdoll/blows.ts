// How the weapon that put a runner down throws his limp body (the user, 2026-12-02: the laser
// throws him, the flak more so, the katana tips him over). The host's frag message says the
// weapon; the snapshot's fall (PlayerState.fell) the way the hit went. Client side only.
import { FRAG } from '../../shared/protocol/text';
import { FALL } from '../../shared/types';
import { JOINT as J, JOINTS } from '../rig';
import type { Vec3 } from '../mesh';
import type { Rag } from './create';
import { THROWN, WAIT } from './data';

/**
 * A throw: m/s along the hit on the trunk and the head, on the pelvis, on the arms and on the
 * legs (below 0, swept the other way), m/s up on all of it, and a tumble, radians a second.
 */
export interface Blow {
  trunk: number;
  hips: number;
  arms: number;
  legs: number;
  up: number;
  spin: number;
}

const blow = (trunk: number, hips: number, arms: number, legs: number, up: number, spin = 0) => ({
  trunk,
  hips,
  arms,
  legs,
  up,
  spin,
});

/** The kinds of throw: the weapons, then the falls of a down with no frag told (a fall, a blast of his own). */
export const BLOW = {
  /** The pistol's laser: he staggers back and drops. */
  PISTOL: blow(2.2, 1, 1.5, 0.4, 0.3, 1),
  /** The laser rifle: thrown back off his feet. */
  LASER: blow(5, 2.5, 4, 1, 1, 2.5),
  /** The flak shotgun: the whole charge at once, lifted and thrown far. */
  FLAK: blow(8.5, 5, 7.5, 2, 2.2, 4.5),
  /** The grenade's blast: up and away, tumbling. */
  NADE: blow(6, 6, 6, 6, 5, 6),
  /**
   * The rocket (2026-12-09: a gun kill throws as hard as the weapon hits, the rocket hardest):
   * thrown farther along the shot than the flak, lifted less than by a grenade's blast.
   */
  ROCKET: blow(9.5, 8, 9, 6, 3.5, 4.5),
  /** The katana: the trunk goes with the cut, the legs swept from under him: he tips over. */
  BLADE: blow(3, 0.5, 2, -1.2, 0.4, 2.5),
  /** The fists: knocked back onto his back. */
  FIST: blow(3.5, 1.2, 2.5, 0, 0.7, 2),
  /** A rover: struck whole, thrown far and turning. */
  VEHICLE: blow(8, 8, 8, 7, 3, 3),
  /** The Hunter's kill that takes the head and the four limbs (PlayerState.shred): what is left is thrown hard. */
  SHRED: blow(6, 5, 6, 3, 1.5, 3),
  /** The xenomorph's claws: torn backward. */
  CLAW: blow(3.5, 1.5, 2.5, 0.5, 0.6),
  SHOT: blow(3, 1.8, 2.2, 1, 0.8),
  STRUCK: blow(2.5, 1, 1.5, 0, 1),
  NONE: blow(0, 0, 0, 0, 0),
} as const satisfies Record<string, Blow>;

/** The throw of a frag `how` (FRAG), `rifle` when the killer held the laser rifle. */
export const blowOf = (how: number, rifle: boolean): Blow | undefined =>
  how == FRAG.GUN
    ? rifle
      ? BLOW.LASER
      : BLOW.PISTOL
    : how == FRAG.FLAK
      ? BLOW.FLAK
      : how == FRAG.ROCKET
        ? BLOW.ROCKET
        : how == FRAG.NADE
          ? BLOW.NADE
          : how == FRAG.BLADE
            ? BLOW.BLADE
            : how == FRAG.FIST
              ? BLOW.FIST
              : how == FRAG.VEHICLE
                ? BLOW.VEHICLE
                : how == FRAG.CLAW
                  ? BLOW.CLAW
                  : undefined;

/** The throw of a down that no frag told of, by its fall (PlayerState.fell). */
export const fallOf = (fell: number | undefined): Blow =>
  fell === undefined
    ? BLOW.NONE
    : fell >> 5 == FALL.SHOT
      ? BLOW.SHOT
      : fell >> 5 == FALL.STRUCK
        ? BLOW.STRUCK
        : BLOW.NONE;

/** The way the hit went, flat, from the fall's 32nds of a turn. */
export const wayOf = (fell: number | undefined): Vec3 => {
  const a = (((fell ?? 0) & 31) * Math.PI) / 16;
  return [-Math.sin(a), 0, -Math.cos(a)];
};

const TRUNK: number[] = [J.SPINE, J.CHEST, J.NECK, J.HEAD, J.CLAVICLE_L, J.CLAVICLE_R];
const ARMS: number[] = [J.ARM_L, J.FOREARM_L, J.HAND_L, J.ARM_R, J.FOREARM_R, J.HAND_R];

/** Adds `k` times the throw `b` along `way` to the body's speeds. */
export const strike = (r: Rag, way: Vec3, b: Blow, k = 1) => {
  // The tumble turns about the flat axis across the hit, round the body's middle: the head goes
  // with the hit, the feet the other way.
  const mid = r.x[J.SPINE];
  const ax: Vec3 = [way[2], 0, -way[0]];
  for (let j = 0; j < JOINTS; j++) {
    const along =
      j == J.PELVIS ? b.hips : TRUNK.includes(j) ? b.trunk : ARMS.includes(j) ? b.arms : b.legs;
    const o = [r.x[j][0] - mid[0], r.x[j][1] - mid[1], r.x[j][2] - mid[2]];
    // ω × o, ω = ax * spin
    const spin: Vec3 = [
      ax[1] * o[2] - ax[2] * o[1],
      ax[2] * o[0] - ax[0] * o[2],
      ax[0] * o[1] - ax[1] * o[0],
    ];
    for (let i = 0; i < 3; i++) {
      r.v[j][i] += k * (way[i] * along + (i == 1 ? b.up : 0) + spin[i] * b.spin);
    }
    // No joint thrown past THROWN: a runner's speed and the hardest throw together flung him
    // across the map.
    const n = Math.hypot(...r.v[j]);
    if (n > THROWN) {
      r.v[j] = r.v[j].map(t => (t * THROWN) / n) as Vec3;
    }
  }
  r.still = 0;
};

/** The frags told, by the id of the one put down: the throw, and when, ms. */
const told = new Map<number, { b: Blow; at: number }>();

/** The host told that `who` was put down by `how` (FRAG); `rifle`, the killer held the laser rifle. */
export const tell = (who: number, how: number, rifle: boolean) => {
  const b = blowOf(how, rifle);
  if (b) {
    told.set(who, { b, at: performance.now() });
  }
};

/** The throw told for `who`, taken: undefined when none came, or it came too long ago. */
export const take = (who: number): Blow | undefined => {
  const t = told.get(who);
  told.delete(who);
  return t && performance.now() - t.at < WAIT ? t.b : undefined;
};
