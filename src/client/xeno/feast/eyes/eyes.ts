// The xeno's glory kill from its own eyes (the user, 2026-12-27; docs/WEAPON.md): the view rides the
// head of its body as the others see it, posed here by the same animate() and stance() over the same
// lock, and its own body is laid in that pose. Its killer's alone: nothing on the wire, and every
// other view of the kill is as it was. No DOM.
import { ROLE } from '../../../../shared/kit';
import type { PlayerState } from '../../../../shared/types';
import type { World } from '../../../../shared/world';
import type { Laid } from '../../../body/types';
import { blended } from '../../../glory/figure';
import type { View } from '../../../glory/glory';
import { mortal } from '../../../glory/played';
import { add, basis, dot, mix } from '../../../mesh';
import type { Vec3 } from '../../../mesh';
import { JOINT as J, slerp, turn } from '../../../rig';
import type { Pose, Quat } from '../../../rig';
import { ease } from '../../../shape/ease';
import type { Runner } from '../../../soldier/types';
import { crawled } from '../../../survival/crawler/kin';
import { arms } from '../../../weapons/kit';
import { wrap } from '../helpers';
import { EYES } from './data';

export interface Eyes {
  /** Moves on `dt` seconds with the own player and the others as drawn this frame. */
  frame(me: PlayerState | undefined, others: readonly PlayerState[], dt: number): void;
  /** Whether the kill of player `id` is this view's: the kill camera leaves it alone. */
  mine(id: number): boolean;
  /** The view is its head's, by any share: the own player is posed among the others then, not drawn. */
  readonly led: boolean;
  /** The player's own view, taken to its head. */
  view(own: View): View;
  /** The own body in the feast's pose (Body.lay()). */
  laid(): Laid | undefined;
}

/** The yaw, pitch and roll (basis()) of a head turned by `q`, looking along its -z. */
export const looking = (q: Quat): [number, number, number] => {
  const f = turn(q, [0, 0, -1]);
  const right = turn(q, [1, 0, 0]);
  const [yaw, pitch] = [Math.atan2(-f[0], -f[2]), Math.asin(Math.max(-1, Math.min(1, f[1])))];
  const [r, u] = basis(yaw, pitch);
  return [yaw, pitch, Math.atan2(-dot(right, u), dot(right, r))];
};

/** `roleOf` is a player's class. */
export const createEyes = (world: World | undefined, roleOf: (id: number) => number): Eyes => {
  /** The two of the kill, posed as the renderer poses them. */
  let book = new Map<number, Runner>();
  let foe = -1;
  /** The share of the view, uneased, and what takes it back. */
  let k = 0;
  let out: number = EYES.OUT;
  /** Seconds since the kill, Infinity without one. */
  let since = Infinity;
  /** The lock last seen. */
  let lock = 0;
  let pose: Pose | undefined;
  let at: Vec3 = [0, 0, 0];
  let look: Quat | undefined;
  let curls: [number, number] = [0, 0];

  return {
    frame(me, others, dt) {
      const on =
        !!me?.lock &&
        !me.down &&
        !me.exec &&
        !me.wield &&
        roleOf(me.id) === ROLE.XENO &&
        !crawled(me) &&
        others.find(q => q.id === me.foe && mortal(q) && roleOf(q.id) !== ROLE.XENO);
      if (on) {
        if (!lock || on.id !== foe) {
          [book, look, foe] = [new Map(), undefined, on.id];
        }
        [lock, since, out] = [me.lock!, Infinity, EYES.OUT];
      } else if (lock) {
        // Over: he is down with the lock's last ticks, else it let go of him.
        const eaten = !!others.find(q => q.id === foe)?.down && !me?.down;
        [since, out] = eaten ? [0, EYES.OUT] : [Infinity, EYES.CUT];
        lock = 0;
      } else {
        since += dt;
      }
      const held = !!on || (since < EYES.HOLD && !me?.down);
      out = me?.down ? EYES.CUT : out;
      k = Math.max(0, Math.min(1, k + (held ? dt / EYES.IN : -dt / out)));
      const xeno = me && k > 0 ? me : undefined;
      if (!xeno) {
        return;
      }
      const prey = others.find(q => q.id === foe);
      const two = prey ? [prey, xeno] : [xeno];
      const looks = new Map(two.map(p => [p.id, { role: roleOf(p.id) }]));
      arms.animate(book, two, dt, world, undefined, [], undefined, looks);
      for (const p of two) {
        const r = book.get(p.id)!;
        r.s = arms.stance(r).s;
      }
      const r = book.get(xeno.id)!;
      const { pos, rot } = r.s!;
      pose = r.drawn;
      curls = [r.curls[0], r.curls[1]];
      at = add(pos[J.HEAD], turn(rot[J.HEAD], EYES.AT));
      look = look ? slerp(look, rot[J.HEAD], 1 - Math.exp(-dt / EYES.EASE)) : rot[J.HEAD];
    },
    mine: id => id === foe && (lock > 0 || since < EYES.KEPT),
    get led() {
      return k > 0 && !!pose;
    },
    view(own) {
      if (!k || !look) {
        return own;
      }
      const w = ease(k);
      const [yaw, pitch, roll] = looking(look);
      return {
        at: mix(own.at, at, w),
        yaw: own.yaw + wrap(yaw - own.yaw) * w,
        pitch: own.pitch + (pitch - own.pitch) * w,
        roll: own.roll + (roll - own.roll) * w,
        fov: own.fov * (1 - w),
      };
    },
    laid() {
      const [w, p] = [ease(k), pose];
      return k && p ? { w, curls, pose: own => blended(own, p, w) } : undefined;
    },
  };
};
