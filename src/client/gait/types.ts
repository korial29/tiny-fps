import type { Stance } from '../ready/data';
import type { PlayerState } from '../../shared/types';
import type { Plant } from '../render/prints';
import type { Pose } from '../rig';
import type { Fidget } from './fidget';
import type { Leap } from './leap';
import type { Land } from './land';
import type { Vault } from './vault';
import type { Stagger } from './stagger';
import type { Ledge } from './ledge';
import type { Deck } from './deck';
import type { World } from '../../shared/world';

/** The height of the ground at (x, z), for feet that stand on stairs and slopes. */
export type Floor = (x: number, z: number) => number;

/** The seat of a player in a rover (MODE.RIDE): the rover's attitude and its front wheels' angle, and the seat, 0 the driver's, 1 the rider's. */
export interface Seat {
  yaw: number;
  pitch: number;
  roll: number;
  steer: number;
  s: number;
}

export interface Gait {
  /**
   * Moves to the state `p` after dt seconds. Without `floor` the feet stand on y = p.y. `seat` is
   * where a player who rides sits: without it he sits level, a rider, facing his look. Without
   * `world` a vault's obstacle is not known: its clip does not play (vault.ts).
   */
  update(p: PlayerState, dt: number, floor?: Floor, seat?: Seat, world?: World): void;
  /** The pose now: one object, rewritten by each call. */
  pose(): Pose;
  /** Stride phase, in cycles: the left foot lands at 0 and the right one at a half. */
  readonly phase: number;
  /** Footsteps so far: a foot set down, or along a wall each half of the stride. */
  readonly steps: number;
  /** The gesture standing still now (fidget()): its weight is 0 between two, and always for the eye's own body. */
  readonly fidget: Fidget;
  /** How much of the slide is in the pose now, 0 to 1: it eases out over the crouch after it. */
  readonly slid: number;
  /** The class's combat-ready stance he stands still in (ready/stance.ts); none for the eye's own body or one at ease. */
  stance: Stance | undefined;
  /**
   * The landing barge's deck he is on (deck.ts deckOf()), set before update();
   * the state it then takes moves against it (onDeck()). None on his own feet.
   */
  deck: Deck | undefined;
  /** How far he stands braced on that deck, 0 to 1, eased in and out. */
  readonly aboard: number;
  /** How far he stands in it, 0 to 1: none on the move, crouched or in a lock. */
  readonly ready: number;
  /** The same for his arms, which leave it after his legs have set off. */
  readonly taut: number;
  /** The last foot set down flat (not along a wall): one object, rewritten at each footfall. */
  readonly plant: Plant;
  /** The jump under way, if any (leap.ts): one object, rewritten each frame. */
  readonly leap: Readonly<Leap>;
  /** The landing of a big drop under way, if any (land.ts): one object, rewritten each frame. */
  readonly land: Readonly<Land>;
  /** The vault under way, if any (vault.ts): one object, rewritten each frame. */
  readonly vault: Readonly<Vault>;
  /** How far the pose is on a bunker's gun, its hands on the grips (0 to 1; PlayerState.gun). */
  readonly mount: number;
  /** The ledge's grab, hang and climb (ledge.ts): one object, rewritten each frame. */
  readonly ledge: Readonly<Ledge>;
  /** A bump's stagger on his feet (stagger.ts): one object, rewritten each frame. */
  readonly stagger: Readonly<Stagger>;
  /** Whether an arc of energy has him on the ground (floored()), which a parried attacker is not. */
  readonly fallen: boolean;
}
export interface Foot {
  /** The ankle now. */
  x: number;
  y: number;
  z: number;
  /** Planted: where the flat foot stands, and the ground height there. */
  px: number;
  pz: number;
  gy: number;
  /** Swing: where the ankle left, the stride phase it left at, and the ground height it lands on. */
  lx: number;
  ly: number;
  lz: number;
  dl: number;
  tg: number;
  /** Stride phase last frame, how far along the stance (0 to 1), and the weight it has on the pelvis. */
  u: number;
  x0: number;
  w: number;
  /** What a pull away from it (PULL) has left of its weight this stance: it comes back on a landing, or standing. */
  pw: number;
  /** Pitch of the foot, toes up positive, and how much of the toes' bend against it holds. */
  th: number;
  tw: number;
  /** The way the foot points: kept while it stands, turned in the swing from `la`, the way it left. */
  fy: number;
  la: number;
  /** The pitch it left with. */
  lt: number;
  /** How far along a step taken standing is, 0 to 1, on its own clock; -1 in a stride. */
  k: number;
  on: boolean;
}
