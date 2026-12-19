// The bunkers' laser machine guns on the client (issue #961), a chunk of its own loaded on a map
// with the landing's places (play/match.ts): each gun drawn at its pivot, turned to its gunner's
// look (the own predicted, the others as interpolated) or drooping in its seat's middle when nobody
// holds it, its emitters glowing with its heat; the prompt of E at a gun; the held gun's heat bar.
import { GUN_HEAT } from '../../shared/assault/data';
import { NOBODY } from '../../shared/types';
import type { AssaultState, PlayerState } from '../../shared/types';
import type { World } from '../../shared/world';
import { glow } from '../flag/flag';
import { basis, place } from '../mesh';
import type { Vec3 } from '../mesh';
import { OUT_HINT } from '../hud/text';
import type { Out } from '../verts';
import { DROOP, FAR, GLOW_COLD, GLOW_HOT } from './data';
import { createHeatBar } from './heat';
import { LEAVE_ACT, gunAct } from './hint';
import { gunModel } from './model';

/** The predictor's view of the gun the own player holds (Predictor.gunning()). */
type Held = { k: number; heat: number; hot: boolean } | undefined;

export interface GunPost {
  /**
   * What E does at a gun for `me` of `team` at `now` ms: LEAVE_ACT for OUT_HINT seconds after he
   * mounts one, the prompt to man one within reach (hint.ts), else ''.
   */
  act(
    me: PlayerState | undefined,
    a: AssaultState | undefined,
    team: number,
    held: Held,
    now: number,
  ): string;
  /** The held gun's heat bar; hidden off a gun. */
  heat(held: Held): void;
  /** Each gun near `eye`, turned to its gunner among `bodies` (the own one first). */
  draw(o: Out, eye: Vec3, bodies: readonly PlayerState[], a: AssaultState | undefined): void;
}

export const createGunPost = (screen: HTMLElement, world: World): GunPost => {
  const def = world.def.assault!;
  const model = gunModel();
  const bar = createHeatBar(screen);
  /** When the own player mounted the gun he holds, ms; -1 off a gun. */
  let since = -1;
  return {
    act(me, a, team, held, now) {
      if (held) {
        since = since < 0 ? now : since;
        return now - since < OUT_HINT * 1000 ? LEAVE_ACT : '';
      }
      since = -1;
      return gunAct(me, def, a, team);
    },
    heat: held => bar.show(held),
    draw(o, eye, bodies, a) {
      def.bunkers.forEach(({ gun }, k) => {
        const [x, y, z, yaw] = gun;
        if (Math.hypot(x - eye[0], y - eye[1], z - eye[2]) > FAR) {
          return;
        }
        const state = a?.bunkers[k];
        const by =
          state && state.gunner !== NOBODY ? bodies.find(p => p.id === state.gunner) : undefined;
        const [turn, tilt] = by ? [by.yaw, by.pitch] : [yaw, DROOP];
        const at: Vec3 = [x, y, z];
        place(o, model.base, at, basis(turn, 0), [0, 0, 0], 1);
        place(o, model.head, at, basis(turn, tilt), [0, 0, 0], 1);
        const from = o.length;
        place(o, model.emitters, at, basis(turn, tilt), [0, 0, 0], 1);
        glow(o, from, GLOW_COLD + (GLOW_HOT * (state?.heat ?? 0)) / GUN_HEAT);
      });
    },
  };
};
