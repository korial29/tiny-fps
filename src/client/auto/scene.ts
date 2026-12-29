// What Auto times: the match's own map seen all round from its first spawn, with fighters close by,
// as a fight costs more than an empty map. The same views on every run of a map, whoever plays and
// wherever he starts.
import { KITS } from '../../shared/kit';
import { eyeHeight, spawn } from '../../shared/physics';
import type { PlayerState } from '../../shared/types';
import type { World } from '../../shared/world';
import type { CtfScene } from '../flag/flag';
import type { Vec3 } from '../mesh';
import type { Effects } from '../play/effects';
import type { Renderer } from '../render/types';
import { FIGHTERS, VIEWS } from './data';
import { extent } from './state';

/** The ids drawn: no player's, and the renderer keeps their runners apart (Renderer.trial()). */
const FIRST_ID = 250;

export interface Scene {
  rd: Renderer;
  gl: WebGL2RenderingContext;
  world: World;
  /** What lies on the map, as the match last drew it. */
  ctf: CtfScene | undefined;
  /** The players' colours in the match: pieces already made. */
  colors: readonly string[];
  /** The frame's clock, ms. */
  now: number;
}

/** Draws view `i` of the turn at the screen's size; false when the renderer cannot draw. */
export const viewsOf = ({ rd, world, ctf, colors, now }: Scene) => {
  // The caves start where he wakes, not at a team's camp.
  const kit = world.caves ? { ...KITS[0], captive: true as const } : KITS[0];
  const at = spawn(FIRST_ID, world, 0, 0, kit);
  const eye: Vec3 = [at.x, at.y + eyeHeight(at), at.z];
  const [width, height] = extent();
  const lens = { fov: 0, roll: 0, lines: 0 } as Effects;
  const fighters: PlayerState[] = FIGHTERS.map((_, k) => ({ ...at, id: FIRST_ID + 1 + k }));
  const tints = new Map(fighters.map((p, k) => [p.id, colors[k % colors.length] ?? '#888']));
  const none = undefined;
  const view = { width, height, now };
  return (i: number) => {
    const yaw = at.yaw + (i * 2 * Math.PI) / VIEWS;
    const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
    fighters.forEach((p, k) => {
      const [ahead, right] = FIGHTERS[k];
      p.x = at.x - s * ahead + c * right;
      p.z = at.z - c * ahead - s * right;
      p.yaw = yaw + Math.PI;
    });
    return rd.frame(eye, yaw, 0, fighters, tints, lens, [], none, ctf, none, [], none, none, view);
  };
};
