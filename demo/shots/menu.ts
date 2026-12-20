import { PORTRAIT } from '../../src/client/render';
import type { Shot } from '../../src/client/render';
import { RIFLE_CLIP } from '../../src/shared/constants/guns';
import { ROLE } from '../../src/shared/kit';

/**
 * The character screen's frame and each class's weapon in it (hud/lobby.ts), where the tree
 * exports them; a tree from before has them as numbers of its own, the marine's copied here.
 */
const menu = Object.values(
  import.meta.glob<{ MENU_SHOT?: Shot; MENU_ARMS?: Partial<Record<number, Partial<Shot>>> }>(
    '../../src/client/hud/lobby.ts',
    { eager: true },
  ),
)[0];
export const MENU_SHOT = menu?.MENU_SHOT ?? {
  ...PORTRAIT,
  eye: 0.95,
  away: 3.9,
  turn: -0.35,
  fov: 30,
};
export const MENU_ARMS = menu?.MENU_ARMS ?? {
  [ROLE.MARINE]: {
    hold: { rifle: RIFLE_CLIP, clip: RIFLE_CLIP, rifled: true, pitch: -0.2 },
    spin: 0.35,
  },
};
