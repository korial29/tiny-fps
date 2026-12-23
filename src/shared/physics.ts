// Player movement, shared by the host and the client's prediction: no DOM, no Node API.
// Deterministic for a given state and input, so the client's replay of unacked inputs lands where
// the host does. The state is float32 and Math.hypot is not used (its rounding is the engine's).
//
// One move() is one step of 1 / TICK_HZ s. A player is in one MODE: on the ground, in the air, on
// a wall-run, hanging from a ledge, climbing it, sliding or crouching. Each step first decides
// from the mode, the keys and the state (jump, dash, let go, climb, stand up...), then moves the
// cylinder by its speed (fly), then looks at where it ended (landed, left the floor, next to a
// ledge or a wall it can take). Time spent in a mode (t), the coyote and buffer windows, the dash
// cooldown, the jumps left and the stumble of a tackle are all in the state, so a snapshot is
// enough to carry on. A tackle itself (`stumble()`) is the host's: it changes the state between two
// steps, and the tackled client gets the result in the next snapshot, then replays on it.
export { TAU, norm, forward, TOWARD } from './physics/maths';
export { shove, gapTo, nearBody, floorAt } from './physics/collision';
export type { Body } from './physics/collision';
export {
  STILL,
  spawn,
  respawn,
  sink,
  heightOf,
  eyeHeight,
  speedOf,
  sprinting,
  bruise,
  gravity,
  floored,
  stumble,
} from './physics/state';
export { coast } from './physics/fly';
export { move } from './physics/move';
