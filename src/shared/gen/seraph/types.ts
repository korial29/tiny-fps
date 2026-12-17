// The shapes of a generated Seraphfall half (lane.ts, centre.ts, routes.ts). Red's half, z from
// the centre line (100) to the perch (176 to 192). No DOM, no Node API.
import type { Kind, Piece } from '../../seraph/constants';
import type { GapKind, LaneKind } from './data';

export type Vec3 = [number, number, number];

/**
 * A floor of a lane: the line run over it at `x`, its top `y`, its span along z (`z[0]` toward the
 * centre line), its half-width across x and its kind. The first is where the lane starts (the
 * perch, or the low lane's anchor), the last its floor on the centre line.
 */
export interface Stone {
  x: number;
  y: number;
  z: [near: number, far: number];
  half: number;
  kind: Kind;
}

/** The void between two stones, and for a `run` the side of the line its feather on edge stands (+x or -x). */
export interface Gap {
  kind: GapKind;
  side?: 1 | -1;
}

/**
 * A lane, red's: its stones (the first and the last are not its own pieces) and the gaps between
 * them, gap i between stone i and stone i + 1; the low lane's stair from the perch too.
 */
export interface Lane {
  kind: LaneKind;
  x: number;
  stones: Stone[];
  gaps: Gap[];
  stair?: { pieces: Piece[]; foot: number };
}

/** The floors on the centre line: the lanes' ends, by lane, and every piece written once there. */
export interface Centre {
  ends: Record<LaneKind, Stone>;
  pieces: Piece[];
  /** Whether it is the nave (the variant). */
  nave: boolean;
}
