// The leader's drawing, reached from the barge that carries him (barge/draw.ts, in the map's chunk) without bringing his body, his
// poses and his gestures there: figure.ts fills it as its own chunk comes in (play/leader.ts), before the round's first barge.
import type { drawLeader } from './figure';

export const leaderKit: { draw?: typeof drawLeader } = {};
