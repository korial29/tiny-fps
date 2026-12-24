import type { PlayerState } from '../../../shared/types';
import type { Out } from '../../verts';

/**
 * A view a page puts in place of the game's camera, frame by frame: the demo's tactics camera over a
 * match (demo/rts/, a proof of concept, 2026-12-19). While `at()` gives one, the own player is drawn
 * from outside as a chase view draws him, and his first-person arms are not. Absent: the game's own.
 */
export interface Overview {
  /** The eye, metres. */
  pov: [number, number, number];
  /** Its yaw (0 faces -z) and pitch (negative looks down), radians. */
  yaw: number;
  pitch: number;
  /** Degrees added to the field of view at rest (FOV_DEG). */
  fov: number;
  /** The ground point looked at, metres: the sun's shadow window is centred there, `area` metres a side. */
  at: [number, number, number];
  area: number;
  /** The fog's density is times this. */
  fog: number;
}

export const overview: {
  at?: () => Overview | undefined;
  /**
   * The runners the page's view leaves out while it is on: the tactics demo's fog of war hides the
   * enemies its side does not see (src/shared/tactics/fog.ts, 2026-12-20). Their shots, effects and sounds
   * stay. Absent: every runner.
   */
  hide?: (id: number) => boolean;
  /**
   * Called each frame, in either view, with every runner the frame has (before `hide`) and the own
   * player: a remote commander's page reads the fighters' places from them (demo/rts/link/, lot 7).
   */
  runners?: (all: readonly PlayerState[], me: PlayerState | undefined) => void;
  /**
   * Whether the view leaves the map's racks and pick-ups out of the frame (the tactics view, where
   * nobody takes them; the user, 2026-12-24). They stay loaded: only their draws are skipped.
   * Absent or false: drawn.
   */
  bare?: () => boolean;
  /** Called while a view is on, after the camera, with the runners the frame draws and the own player (the page's markers). */
  seen?: (others: readonly PlayerState[], me: PlayerState | undefined) => void;
  /**
   * Whether the host plays the own player (a tactics hero his squad's bot plays while the view is
   * on, multiplayer lot 5): not predicted but drawn from the snapshots (predict.ts follow()), his
   * look following him, no input sent and the keys pressed meanwhile dropped. Absent or false: the
   * player's own.
   */
  follow?: () => boolean;
  /**
   * The page's own pieces into each frame's vertices, in either view (the tactics demo's buildings
   * on its control points, demo/rts/buildings/, 2026-12-20). Absent: nothing more.
   */
  draw?: (v: Out) => void;
  /**
   * The radius, metres, the scenery is cut open round each runner drawn while the page's view is
   * on (render/cut/, 2026-12-20): what stands over his head between him and the eye goes, so a
   * squad under Landfall's palms or behind Seraphfall's chains reads from the tactics camera. Set
   * from the page's start (its programs are linked then), even while the view is off. Absent:
   * never cut.
   */
  cut?: number;
} = {};
