// A searchlight's pool of light as both sides have it (docs/INFILTRATION.md): the one test of who is in
// its beam, the host's, and what the page draws of it. Light: the page reads it without the guards.
import type { FortDef, LampState, SneakState, Vec3 } from './types';

/** Steps a metre of a pool's place on the wire (i16). */
export const POOL_STEPS = 100;

/** A searchlight to draw this frame. */
export interface Pool {
  /** The lamp's head, the beam's tip. */
  head: Vec3;
  /** The middle of the pool on the floor: the beam's foot is the level circle of `r` metres round it. */
  middle: Vec3;
  r: number;
  /** Off once shot out: no beam, no pool. */
  lit: boolean;
}

/**
 * Whether the point `p` is in the beam: the cone whose tip is the lamp's `head` and whose foot is the
 * level circle of `r` metres round `middle`. On the pool's floor that is the circle itself; higher up
 * the beam is narrower, and nearer the lamp.
 */
export const inBeam = (head: Vec3, middle: Vec3, r: number, p: Vec3): boolean => {
  const drop = head[1] - p[1];
  if (drop <= 0) {
    return false;
  }
  // Where the light through him comes down on the pool's level.
  const k = (head[1] - middle[1]) / drop;
  const x = head[0] + (p[0] - head[0]) * k - middle[0];
  const z = head[2] + (p[2] - head[2]) * k - middle[2];
  return x * x + z * z <= r * r;
};

/**
 * The searchlights between two snapshots, `u` of the way (0 to 1) from `a` to `b`, in the order of
 * FortDef.searchlights: none on a map without them.
 */
export const poolsAt = (
  fort: Pick<FortDef, 'searchlights'> | undefined,
  a: SneakState | undefined,
  b: SneakState | undefined,
  u: number,
): Pool[] =>
  (fort?.searchlights ?? []).flatMap((s, k) => {
    const to = b?.lamps?.[k] ?? a?.lamps?.[k];
    if (!to) {
      return [];
    }
    const from: LampState = a?.lamps?.[k] ?? to;
    const mix = (m: number, n: number) => m + (n - m) * u;
    return [
      {
        head: s.at,
        middle: [mix(from.x, to.x), mix(from.y, to.y), mix(from.z, to.z)] as Vec3,
        r: s.r,
        lit: to.lit,
      },
    ];
  });
