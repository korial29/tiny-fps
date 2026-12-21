// What each team may see of the others (multiplayer lot 4, 2026-12-21): a mode with a fog of war
// (tactics) sets Room.view, and the snapshot then goes out once per team, without the enemies that
// team does not see, so that no client ever receives a hidden enemy's place. Types only: the room
// holds the callbacks and never imports the mode that provides them (the tactics chunk stays lazy).

export interface TeamView {
  /** The enemies of `team` its snapshot carries, by id: its own fighters always go. */
  seen(team: number): ReadonlySet<number>;
  /** A frame of the mode's own for `team`, sent beside the snapshot of tick `tick` when due, else undefined. */
  frame?(team: number, tick: number): ArrayBuffer | undefined;
}

/** The teams a view splits the snapshot by. */
export const VIEW_TEAMS = [0, 1] as const;
