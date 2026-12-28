// What the client's prediction offers the match (predict.ts makes it).
import type { WeakState } from '../../shared/weak/state';
import type { Pool } from '../../shared/infiltration/pools';
import type { Input, PlayerState, Rover, Snapshot, Trait } from '../../shared/types';

export interface Predictor {
  /**
   * The own player id and team, from the roster. Snapshots before it are only used for the others.
   * The team picks the spawn a fall puts the player back at, the role (ROLE) the kit of the steps,
   * and in a ranked room (World.ranked, conquest) the rank too (1 when not given, as the host reads
   * a join without one) and his region bonuses (`perks`, PlayerInfo.perks); elsewhere both are
   * ignored, as the host ignores them. `officer`: he is assassination's officer, whose kit has
   * more health (officerKit()), as the host's Room.kit(). `trait`: his squad's in a conquest army (PlayerInfo.trait).
   */
  you(
    id: number,
    team?: number,
    role?: number,
    teams?: ReadonlyMap<number, number>,
    rank?: number,
    perks?: readonly string[],
    officer?: boolean,
    trait?: Trait,
  ): void;
  /**
   * One local step: gives the input the next seq, rounds its yaw and pitch to the wire, moves the
   * own player with it, keeps it for replay, and returns it for the caller to send (the very
   * values predicted with, which the host reads back). Until the own player is known (no snapshot
   * shows it yet) it only numbers and keeps the input: the first snapshot replays it.
   * With `now` (ms, performance.now()) the input carries the view tick, unless a displayed tick is supplied.
   */
  step(i: Omit<Input, 'seq' | 'view'>, now?: number, displayed?: number): Input;
  /** A decoded snapshot, received at `now` (ms, performance.now()). */
  snapshot(s: Snapshot, now: number): void;
  /**
   * The local time (ms) the last snapshot is drawn as received at: its host time on the smoothed
   * host clock, free of the network's jitter. For what is drawn INTERP_DELAY behind like the others.
   */
  stamp(): number;
  /**
   * What happened in the own player's live steps since the last call: the EV bits of every one of
   * them or-ed together, and the fastest landing. In deathmatch, capture the flag and for the
   * landing's defenders a respawn is the snapshot's. Replays after a snapshot do not count: a move is
   * reported once, when it is first predicted. For the camera, the body and the sounds.
   */
  events(): { ev: number; fall: number };
  /**
   * The own player, eased between the state before and after the last step by alpha in [0, 1]
   * (the share of a step elapsed since it), so the camera moves smoothly at any frame rate.
   * Undefined until a snapshot shows the own player. Seated, his body is on the seat of the rover
   * as rovers() draws it on the same frame: the predicted one at the wheel, the interpolated one
   * beside it (at the time of the last step plus alpha of a step).
   */
  me(alpha: number): PlayerState | undefined;
  /** The own player for drawing, previewing the next step without changing prediction or inputs. */
  view(alpha: number, input: Omit<Input, 'seq' | 'view'>): PlayerState | undefined;
  /** The other players at the host time of `now`, less INTERP_DELAY; a player missing from the latest snapshot is gone. */
  others(now: number): PlayerState[];
  viewTick(now: number): number | undefined;
  piloting(): boolean;
  /**
   * The map's rovers, in the order of WorldDef.rovers: the one the own player drives predicted and
   * eased by alpha like me(), the others at now - INTERP_DELAY. Empty on a map without rovers.
   * The one he has just left rolls on as predicted until the snapshots' one, which rolls the same
   * way a lag behind, has caught up with it.
   */
  rovers(now: number, alpha: number): Rover[];
  /**
   * The landing's round tick the barges are drawn at (assault/), fractional: while a barge carries
   * the own player his own, free of the network's jitter (tide.ts), at the last alpha view() took,
   * else the others' at now - INTERP_DELAY. Undefined outside the landing.
   */
  landing(now: number): number | undefined;
  /** The infiltration's searchlights as they are drawn (infiltration/pools.ts), at now - INTERP_DELAY like the others: none elsewhere. */
  lamps(now: number): Pool[];
  /**
   * The infiltration's weak spots (weak/) in the order of FortDef.weak, as the own steps meet them: his
   * blows opened ahead of the host. The same list and entries at each call, changed in place; empty elsewhere.
   */
  weak(): readonly Readonly<WeakState>[];
  /** The rover the own player is seated in (its index) and his seat (0 the driver's), or undefined on foot. */
  riding(): { rover: number; seat: 0 | 1 } | undefined;
  /** The bunker whose gun the own player holds (its index) and the gun's predicted heat, or undefined. */
  gunning(): { k: number; heat: number; hot: boolean } | undefined;
  /**
   * The own player played by the host (`on`: a tactics hero his squad's bot plays): me() draws him
   * from the snapshots as others() does, and step() keeps nothing. Off, the prediction starts
   * afresh from the last snapshot, the next one replaying the inputs since.
   */
  follow(on: boolean): void;
}
