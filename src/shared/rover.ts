// The moon's rover, shared by the host and the client's prediction: no DOM, no Node API.
// A body on four sprung wheels, driven by the keys and the look of the player at its wheel. Like
// move(), drive() is deterministic for a given state and input: the state is float32, so the
// driver's replay of unacked inputs lands where the host does.
//
// One clock a rover: the driver's inputs (ride(), on arrival at the host and in the predictor), or
// the host's tick while nobody drives. Nothing but drive() moves a driven rover, or the replay is
// no longer exact: no rover pushes another, no player pushes one. They are solid all the same: a
// rover stops on another as on a wall (drive()'s fleet), and a player on foot walks into its body
// and stands on it (hull(), move()'s bodies). A driver who hits a parked rover or a player is
// replayed exactly; one whose obstacle moves meanwhile is corrected by the next snapshot.
export * from './rover/constants';
export * from './rover/geometry';
export * from './rover/park';
export * from './rover/hits';
export * from './rover/drive';
export * from './rover/seats';
export * from './rover/guns';
