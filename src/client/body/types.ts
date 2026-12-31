import type { Fend } from '../katana/ward/state';
import type { PlayerState } from '../../shared/types';
import type { Plant } from '../render/prints';
import type { Vec3 } from '../mesh';
import type { Chain } from '../ninja/kusarigama/beat';
import type { Pose, solve } from '../rig';

import type { Out } from '../verts';
import type { Pieces } from '../render/store';

export type Solved = ReturnType<typeof solve>;

/** A whole-body pose laid over the own body's, and its hands' curls, left and right, by the share `w` (glory/). */
export interface Laid {
  w: number;
  curls: readonly [number, number];
  /** How much farther than in a fight the Hunter's blades are slid out, 1 as far. */
  long?: number;
  /** By how much the marine's sabre lies on the slant of his hand (glory/types.ts Hilt.lean). */
  lean?: number;
  /** The own pose with it laid over, by that share. */
  pose(own: Pose): Pose;
}

export interface Body {
  /** The own player's id, -1 before the first snapshot. */
  readonly id: number;
  /** The own player as of the last update. */
  readonly me?: PlayerState;
  /** Advances dt seconds: the own player, eased (undefined before the first snapshot), the kick of the gun (0 to 1) and the aspect of the screen, which keeps the gun in a narrow one; in a saber lock, the foe and the two's mean size (sizeOf() in duel/near.ts). */
  update(
    me: PlayerState | undefined,
    dt: number,
    kick?: number,
    aspect?: number,
    foe?: PlayerState,
    size?: number,
  ): void;
  /**
   * Where the look ray ends, in the camera's space (right, up, forward), each frame: the gun points
   * at it, at least 3 m out, so that the beam leaves the emitter along its long axis.
   * With `dt` it follows a change of distance smoothly, else at once.
   */
  aim(target: Vec3, dt?: number): void;
  /**
   * The own melee blow landed: its own view's play head (the claws' swipe, the katana's cut) stands
   * still `seconds` at the impact, then catches up; drawn only, the steps and the host go on.
   */
  halt(seconds: number): void;
  /** The muzzle of the gun in the right hand, in the camera's space (right, up, forward), as of the last update. */
  muzzle(): Vec3;
  /** How far a share of the trunk's twist in a cut has turned the body as of the last update (radians, trunk()): the drawn view turns with it. */
  spun(): number;
  /** The roll of the view through the own katana's cut, radians to the left. */
  tilt(): number;
  /** Where the own head's tilt looking down carries the render camera from the simulation's eye, metres in the world (headOf()). */
  head(): Vec3;
  /** How strongly the own Tesla bolt holds its target, 0 to 1 (Tracer.held()): the gun fights the hands harder. */
  grip(k: number): void;
  /** The katana in hand just struck a ball back: it snaps into the parry (DEFLECT, katana.ts) and eases back; or its guard met a cut (`met`, katana/ward/). */
  parried(met?: Fend): void;
  /** The katana's own cut under way is blocked by a guard: the blade stops on it and springs back (katana/stop.ts). */
  blocked(): void;
  /** What is laid over its pose from now on, or nothing. */
  lay(laid: Laid | undefined): void;
  /** The ninja's own kusarigama's chain this frame, if it is out (Tracer.chain()). */
  chain(out: Chain | undefined): void;
  /** His own sickle whirling, seen from `eye` looking along `yaw` and `pitch`; with `arc`, the glowing arc it leaves. */
  whirl(out: Out, eye: Vec3, yaw: number, pitch: number, arc?: boolean): void;
  /** Where its two hands were at the last draw(): the world to each hand's own space (palmsOf()), for the shader's skin pass on bare hands. */
  readonly palms: Float32Array;
  /** Its gait's footsteps so far and stride phase (Gait.steps, Gait.phase): the sounds of its steps and the bob of the view go with its feet. */
  readonly steps: number;
  readonly phase: number;
  /** Its gait's last footfall (Gait.plant), for the prints it leaves. Recreated with the gait. */
  readonly plant: Plant;
  /** The joints for a camera at `eye`; undefined without a player, or with the camera away from the body. */
  pose(eye: Vec3, yaw: number, pitch: number, roll?: number): Solved | undefined;
  /**
   * Appends the body's vertices (see STRIDE) in the jacket `color`; nothing when pose() has none.
   * Its rigid pieces go to `pieces` when given (the Hunter's armour and harpoon): kept on the GPU,
   * they carry their rest place, which their textures need, where the frame's vertices have none.
   * With `view`, the frame's view and projection, its armour off the screen is left out.
   */
  draw(
    out: Out,
    eye: Vec3,
    yaw: number,
    pitch: number,
    roll?: number,
    color?: number[],
    pieces?: Pieces,
    view?: ArrayLike<number>,
  ): void;
  /** The own player's character (BUILD in rig.ts, PlayerInfo.body): the woman's arms are slimmer and her hands smaller, on the same grips; `tone` the skin he picked (the default's when absent). */
  wear(
    build: number,
    tone?: number[],
    ninja?: boolean,
    xeno?: boolean,
    hunter?: boolean,
    /** In a ranked room, his rank: its armour. */
    rank?: number,
  ): void;
}
