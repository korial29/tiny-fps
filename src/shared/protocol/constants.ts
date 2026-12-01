// The wire's frame types and section sizes (the layout is in protocol.ts).
export const MSG_INPUT = 1;
export const MSG_SNAPSHOT = 2;

export const INPUT_BYTES = 12;
export const SNAP_HEAD = 5;
export const SNAP_PLAYER = 67;
/** Bytes of a rover: thirteen float32, the two seats, then the kind and health, the wreck's time and a ship's missiles. */
export const SNAP_ROVER = 57;
/** The most rovers and ships a snapshot carries (Tranquility has eight: four rovers, four ships). */
export const MAX_ROVERS = 15;
export const SNAP_MATCH = 10;

/** Bytes of a plasma ball. */
export const SNAP_BALL = 11;
