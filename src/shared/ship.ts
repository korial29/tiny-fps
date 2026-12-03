// The moon's spaceship, shared by the host and the client's prediction: no DOM, no Node API.
// A combat ship on each landing pad, flown by one pilot with the arcade controls of docs/MOON.md
// (the look aims the nose, W and S thrust and brake, A and D slide, Space and C climb and sink,
// Shift boosts). It is a Rover with `ship` set: the same seats, snapshot slot, prediction and
// camera; rover.ts hands it to pilot() wherever it would drive() a rover. Like drive(), pilot() is
// deterministic for a given state and input: the state is float32 after every step.
//
// The flight has a limit: a ceiling CEIL metres over the crater's floor and an ellipse EDGE of the
// crater's bound. Inside WARN of either the climb or the way out fades; past it the ship is braked
// and pushed back, and the HUD warns (limits()). Past the world's seam (ORBIT.SEAM) the ship is in
// space, up to the ceiling at ORBIT.TOP: altitude() is how high that is drawn.
export * from './ship/constants';
export * from './ship/axes';
export * from './ship/bodies';
export * from './ship/pilot';
export * from './ship/hits';
