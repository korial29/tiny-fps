// The tactics page's way to its match (multiplayer lot 7, 2026-12-21): the room in the page's own
// tab (host.ts) or a server's tactics room over a WebSocket (remote.ts). mount.ts draws, controls
// and boards one match through either, so solo and multiplayer share one code path.
import type { DropView } from '../dropship/draw';
import type { Vec3 } from '../../../src/shared/nav';
import type { TacticsText } from '../../../src/shared/protocol/tactics';
import type { Kinds, SquadKind } from '../../../src/shared/tactics/data';
import type { Shop } from '../../../src/shared/tactics/force';
import type { HeroStatus } from '../../../src/shared/tactics/heroes';
import type { Point } from '../../../src/shared/tactics/points';
import type { Result, TacticsResult } from '../../../src/shared/tactics/result';
import type { Squad } from '../../../src/shared/tactics/squads';
import type { TacticsVehicle } from '../../../src/shared/protocol/vehicles';
import type { Training } from '../../../src/shared/tactics/loading';
import type { LastChance } from '../../../src/shared/tactics/vehicles/types';
import type { Site } from '../../../src/shared/tactics/buildings/site/place';
import type { PlayerState, SocketLike } from '../../../src/shared/types';
import type { World, WorldDef } from '../../../src/shared/world';

/**
 * The match as our seat sees it: what the view, the controls and the boards read. The host's is
 * the tactics layer itself (tactics.ts); a remote page's is made of the room's MSG_TACTICS frames,
 * its roster and the runners its snapshots carry (side.ts).
 */
export interface Side {
  /** Our seat's team. */
  team(): number;
  /** Our hero's id, undefined before the seat is ours. */
  hero(): number | undefined;
  /** Our squads, and the enemy's as far as our page knows them. */
  squads(): readonly Squad[];
  /** The type of the squad of each fighter up our page may tell: ours, and the enemies in sight. */
  types(): ReadonlyMap<number, number>;
  alive(id: number): PlayerState | undefined;
  sees(team: number, id: number): boolean;
  /** Each side's reinforcement points (NaN: not known to our page). */
  bank(): readonly number[];
  landing(hit: Vec3): Vec3;
  drops(): readonly DropView[];
  /** Our squads being loaded. */
  trainings(): readonly Training[];
  held(): readonly number[];
  high(sq: Squad): boolean;
  income(team: number): number;
  points(): readonly Point[];
  result(): Result | undefined;
  /** Each side's fighters up, and in its squads. */
  sides(): readonly number[];
  strength(): readonly number[];
  kindOf(sq: Squad): SquadKind;
  up(sq: Squad): number;
  benched(id: number): boolean;
  onRadar(team: number, at: Vec3): boolean;
  /** Our vehicles, those there or on their way, and the enemy's we see: none without motor pools. */
  vehicles(): readonly TacticsVehicle[];
  /** Our jeep being loaded. */
  loading(): Training | undefined;
  /** The sides' last chances come this match, plane and squad, whatever the fog. */
  chances(): readonly LastChance[];
  heroStatus(): HeroStatus;
  sinceTakeover(): number | undefined;
}

export interface TacticsLink {
  map: string;
  /** The definition the room plays, its buildings with it (match.ts tacticsDef()). */
  def: WorldDef;
  /** The seed of a generated variant, sent to the game so that it draws the same map. */
  mapSeed?: number;
  world: World;
  buildings: boolean;
  site: Site | undefined;
  /** Our budget and kinds. */
  shop: Shop;
  /** The kinds the enemy buys, whose classes say whose ship brings his squads (dropship/fleets.ts). */
  foe: Kinds;
  side: Side;
  /** The game's socket: its inputs to the room and the room's frames back. */
  socket: SocketLike;
  /** A tactics message of ours to the room (tactics/hook.ts reads it for our seat). */
  send(msg: TacticsText): void;
  /** Where fighter `id`'s order sends him, when our page knows it (the host's bots' orders). */
  orderTo(id: number): Vec3 | undefined;
  /** Our own body, once the room placed it. */
  me(): PlayerState | undefined;
  /** The runners of each frame the game draws, and our own (overview.ts runners). */
  look(all: readonly PlayerState[], me: PlayerState | undefined): void;
  /** Connects to the room, before the game mounts. */
  open(): void;
  /** Whether our seat is known: the room has us. */
  seated(): boolean;
  /** Takes our seat in the match (the host's setup), once the game draws. */
  seat(): void;
  /** Whether the room is held till its commanders are ready. */
  held(): boolean;
  /** Whether our commander is asked for his word before the match starts (a server's room). */
  asks: boolean;
  /** Seconds left of the wait for the commanders, when the room tells it. */
  wait(): number | undefined;
  /** Why the room refused us (both seats taken), else undefined. */
  full(): string | undefined;
  /** `cb` is told each match's end for our side, the first once (createEnd()). */
  onEnd(cb: (r: TacticsResult) => void): void;
  destroy(): void;
  /** For the picture script and the checks. */
  debug: Record<string, unknown>;
}
