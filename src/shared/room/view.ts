// What each team may see of the others (multiplayer lot 4, 2026-12-21): a mode with a fog of war
// (tactics) sets Room.view, and the snapshot then goes out once per team, without the enemies that
// team does not see, so that no client ever receives a hidden enemy's place. Types only: the room
// holds the callbacks and never imports the mode that provides them (the tactics chunk stays lazy).
//
// And what a commander's page tells the room (multiplayer lot 5, 2026-12-21): Room.tactics, set by
// the same layer, reads the tactics text messages and drives a hero his squad's bot plays.
import type { Bot } from '../bot';
import type { Intent } from '../bot/types';
import type { Rover } from '../types';

export interface TeamView {
  /** The enemies of `team` its snapshot carries, by id: its own fighters always go. */
  seen(team: number): ReadonlySet<number>;
  /** Whether player `id` is out of play and in nobody's snapshot, not even as one lying (the tactics' spare crews). */
  absent?(id: number): boolean;
  /** The vehicles as `team` sees them, in the same order: an enemy's it does not see is an empty slot. */
  rovers?(team: number, rovers: readonly Rover[]): Rover[];
  /** A frame of the mode's own for `team`, sent beside the snapshot of tick `tick` when due, else undefined. */
  frame?(team: number, tick: number): ArrayBuffer | undefined;
}

/** The teams a view splits the snapshot by. */
export const VIEW_TEAMS = [0, 1] as const;

/** A mode's commands over the room (tactics/hook.ts sets Room.tactics). */
export interface TacticsHook {
  /**
   * A text frame from player `id`: true when it is the mode's message (applied, or refused for a
   * sender who may not give it), false to leave it to the room.
   */
  text(id: number, raw: string): boolean;
  /** The input of player `id` this tick while the mode drives him (Player.driven false), else undefined. */
  drive(id: number): Intent | undefined;
  /** The bot that drives player `id`, for his sure jumps (bot/sure/), else undefined. */
  pilot?(id: number): Bot | undefined;
  /** The commander seat of player `id`, which the roster tells him (`tactics.seat`), else undefined. */
  seat(id: number): number | undefined;
  /** Seconds left of the wait for the commanders while the room is held (a server's seats), else undefined. */
  wait?(): number | undefined;
}
