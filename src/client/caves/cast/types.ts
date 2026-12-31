// What a scene of the caves is played with (docs/CAVES.md "Scenes").
import type { PlayerState } from '../../../shared/types';
import type { Tracer } from '../../beams';
import type { Vec3 } from '../../mesh';
import type { Light } from '../../render/lights';
import type { Pieces } from '../../render/store';
import type { Out } from '../../verts';

/** What a frame gives a scene: where it writes, where it is seen from, and how far it has moved on. */
export interface Show {
  v: Out;
  pieces: Pieces;
  eye: Vec3;
  /** Seconds into the scene, and since the last frame. */
  t: number;
  dt: number;
  /** Who else the frame draws, the room's own. */
  others?: readonly PlayerState[];
  tracer?: Pick<Tracer, 'flash' | 'streak' | 'burst' | 'rockets'>;
}

/** Where a cinematic is seen from: the look in radians, `fov` in degrees over the page's. */
export interface View {
  at: Vec3;
  yaw: number;
  pitch: number;
  roll: number;
  fov: number;
}

/** One scene, played from any moment of it: what moves is a function of `t` alone, but the bodies' own easing. */
export interface Act {
  draw(show: Show): void;
  /** A cinematic's own camera, `me` standing where it stopped him, `others` the room's own bodies. */
  view?(t: number, me?: PlayerState, others?: readonly PlayerState[]): View;
  /** Has the room's own bodies play it, `others` as the frame draws them, before they are posed: seen by `me`. */
  direct?(t: number, others: readonly PlayerState[], me?: PlayerState): void;
  /** Whether the room's own `p` is not to be drawn at `t`; past the scene, at Infinity. */
  hides?(t: number, p: PlayerState): boolean;
  /** A light of its own at `t`, for who is far from it to find it by. */
  light?(t: number): Light | undefined;
  /** Himself, seen from outside by its camera, as he is but for where it has him: drawn while it gives one. */
  self?(t: number, me: PlayerState): PlayerState | undefined;
  /** What it does to the lens of his own eyes, degrees, where he stands and looks, at `speed` (m/s): he leans in to see. */
  lens?(t: number, eye: Pick<View, 'at' | 'yaw' | 'pitch'>, speed: number): number;
}
