// A bot's lift in a teammate's car (bot/lift/; the buggy plan, the user, 2026-12-19: "oui pour le
// passager", on every map with cars): seat 1 beside a mate at the wheel, its own gun out of the
// window. Metres and ticks (60 a second).

/** The lift's numbers. */
export const LIFT = {
  /**
   * The shortest way worth a lift and the farthest car it walks to: RIDE.LONG's spirit, a nearer
   * car, as the car it walks to may set off without it.
   */
  LONG: 60,
  NEAR: 15,
  /** A car faster than this (m/s) is not one it runs after: at RUN_SPEED (6) it would not catch it. */
  CATCH: 4,
  /**
   * The half angle (radians) round the car's heading, or the way it faces when still, within which
   * its goal must lie for the car to go its way: 60 degrees.
   */
  CONE: Math.PI / 3,
  /** Ticks between two looks for a lift on foot, and after it got out or gave up. */
  THINK: 30,
  PAUSE: 300,
  /** Ticks it walks to the car before it gives up on it. */
  WALK: 240,
  /** Seated, it gets out this close to its goal, on the floor plane. */
  END: 12,
  /**
   * The car heading away from its goal (more than AWAY_CONE off it, 100 degrees) for AWAY ticks
   * (3 s), or LOSE metres farther from it than at its nearest: the road is not its way any more.
   * Roads twist (Landfall's wing), so not at once.
   */
  AWAY_CONE: (100 * Math.PI) / 180,
  AWAY: 180,
  LOSE: 20,
  /** Below SLOW m/s for STILL ticks (4 s), the driver has parked: it gets out on foot. */
  SLOW: 1,
  STILL: 240,
  /** Seated with no foe in sight, its look sweeps this far (radians, 70 degrees) each side of the car's nose. */
  WATCH: 1.2,
};
