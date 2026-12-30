import type { Choice, PlayerState } from '../../shared/types';
import type { Runner } from '../soldier/types';

/**
 * What createRenderer's frame and portrait share and change: the runners drawn, the modes the
 * caller switched on, and where a picture is being drawn.
 */
export interface Session {
  /** The animation state of each runner drawn. */
  runners: Map<number, Runner>;
  builds: ReadonlyMap<number, number>;
  looks: ReadonlyMap<number, Choice>;
  /** The players drawn in gold (gild()): a conquest capital's champion. */
  gilded: ReadonlySet<number>;
  clock: number | undefined;
  /** The xeno's vision is on (vision()). */
  seeing: boolean;
  /** Hunter vision is local; only the caller supplies eligible enemies. */
  hunterMode: number;
  hunterTargets: PlayerState[];
  /** Who the thermal view shows cold, all in blue: the xenos (the user, 2026-11-23). */
  hunterCold: PlayerState[];
  /** Whether weak enemies flash outside of portraits. */
  keen: boolean;
  /** True while portrait() draws: its runner stands high over the map, never in orbit. */
  posing: boolean;
  /** True while trial() draws frames to time (trial.ts): no footprint, no slice of a late build. */
  trying: boolean;
  /** Seconds a posing frame moves its runner on: 0 but for a picture drawn again (see `posed`). */
  poseDt: number;
  /** Where portrait() draws: its size in pixels, which posing frames take instead of the screen's. */
  poseAt: [number, number] | undefined;
  /** The WebGL context is lost, until it is restored. */
  lost: boolean;
  /**
   * What the switch distances of the levels of detail (runners, rovers, ships, a map's fine detail)
   * are multiplied by: 1, or in the pixel mode its drawn rows over the canvas's, so that a piece
   * changes level where it spans as many drawn pixels as it does in the classic picture. The
   * runners' close level was left out at first for a +2 ms read on landfall.close; that read was the
   * GPU clocking down under vsync, uncapped it is a gain (2026-12-16, docs/PERFORMANCE.md).
   */
  reach: number;
}

export const createSession = (): Session => ({
  runners: new Map(),
  builds: new Map(),
  looks: new Map(),
  gilded: new Set(),
  clock: undefined,
  seeing: false,
  hunterMode: 0,
  hunterTargets: [],
  hunterCold: [],
  keen: false,
  posing: false,
  trying: false,
  poseDt: 0,
  poseAt: undefined,
  lost: false,
  reach: 1,
});
