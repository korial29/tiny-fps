/** What one of the caves' brood is told of the others' ways up (room/caves/aloft.ts). */
export interface BroodSight {
  /** Whether it may start for a wall or the ceiling: few enough of the others are at it. */
  climbs: boolean;
  /** Whether it may start its warning to drop off the ceiling, and leap off a wall: long enough after the last. */
  dives: boolean;
  leaps: boolean;
}
