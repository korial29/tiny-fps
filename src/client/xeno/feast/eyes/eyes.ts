// The xeno's glory kill from its own eyes (the user, 2026-12-27; docs/WEAPON.md): the two are posed here
// by the animate() and stance() the others see them by, over the same lock; the view is led off its
// prey's face (lead.ts) and its own body hung under it (hold.ts). Its killer's alone: nothing on the wire, and every
// other view of the kill is as it was. No DOM.
import { GLORY_TICKS } from '../../../../shared/constants/health';
import { TICK_HZ } from '../../../../shared/constants/core';
import { KITS, ROLE } from '../../../../shared/kit';
import type { PlayerState } from '../../../../shared/types';
import type { World } from '../../../../shared/world';
import type { Laid } from '../../../body/types';
import { blended } from '../../../glory/figure';
import type { View } from '../../../glory/glory';
import type { Stage } from '../../../glory/figure';
import { isBoss, standIn } from '../../../glory/boss/marks';
import type { Marks } from '../../../glory/boss/marks';
import { spurt } from '../../../glory/played';
import { stageOn } from '../../../glory/stage';
import { at as keyed } from '../../../glory/track';
import { kit } from '../../../classes/kit';
import { add, mix, sub, unit } from '../../../mesh';
import type { Vec3 } from '../../../mesh';
import { JOINT as J, turn } from '../../../rig';
import type { Pose } from '../../../rig';
import { ease } from '../../../shape/ease';
import type { Runner } from '../../../soldier/types';
import { crawled } from '../../../survival/crawler/kin';
import { arms } from '../../../weapons/kit';
import { wrap } from '../helpers';
import { fateOf } from '../flex';
import {
  BOSS_SPURTS,
  CURLS,
  DODGE,
  DROPS,
  EYES,
  FACE,
  PROW,
  SPREAD,
  SPURTS,
  TWIST_BOSS,
} from './data';
import { pushing } from './foe';
import { holding } from './hold';
import { follow, led } from './lead';
import type { Drawn, Led, Trail } from './lead';

export interface Eyes {
  /** Moves on `dt` seconds with the own player and the others as drawn this frame. */
  frame(me: PlayerState | undefined, others: readonly PlayerState[], dt: number): void;
  /** Whether the kill of player `id` is this view's: the kill camera leaves it alone. */
  mine(id: number): boolean;
  /** The view is its head's, by any share: the own player is posed among the others then, not drawn. */
  readonly led: boolean;
  /** The player's own view, taken to its head. */
  view(own: View): View;
  /** The own body under it (Body.lay()). */
  laid(): Laid | undefined;
  /** The prey's body as his killer alone sees it (foe.ts, Renderer.pin()), and those given back since the last call, with none. */
  pins(): [id: number, pose?: (own: Pose) => Pose, curls?: number[]][];
  /** His blood at the lens since the last call: `gore` throws drops out of a place, as the tracer's (beams/). */
  bleed(
    gore: (at: Vec3, n: number, speed: number, dir: Vec3, foe: number, near?: number) => void,
  ): void;
}

/** His elbows, his wrists, and his fists or his gun past them. */
const fists = (his: readonly Vec3[]) =>
  [J.ARM_L, J.ARM_R].flatMap(j => {
    const [elbow, wrist] = [his[j + 1], his[j + 2]];
    return [elbow, wrist, add(wrist, mix([0, 0, 0], unit(sub(wrist, elbow)), DODGE.fist))];
  });

/** `roleOf` is a player's class; `struck` where the boss `id` is bitten and held, as last drawn. */
export const createEyes = (
  world: World | undefined,
  roleOf: (id: number) => number,
  struck?: (id: number) => Marks | undefined,
): Eyes => {
  /** The two of the kill, posed as the renderer poses them. */
  let book = new Map<number, Runner>();
  let foe = -1;
  /** It is a boss, who lives through it (glory/boss/): his body is his own act's. */
  let boss = false;
  /** The share of the view, uneased, and what takes it back. */
  let k = 0;
  let out: number = EYES.OUT;
  /** Seconds since the kill, Infinity without one. */
  let since = Infinity;
  /** The lock last seen. */
  let lock = 0;
  let pose: Pose | undefined;
  let trail: Trail | undefined;
  let view: Led | undefined;
  let him: Drawn | undefined;
  /** His joints as drawn. */
  let his: readonly Vec3[] | undefined;
  let g: Stage = { o: [0, 0, 0], yaw: 0 };
  /** Ticks into the kill, its seed, and the drops each spurt has let out. */
  let [e, fate] = [0, 0];
  let shed: number[] = [];
  /** His prey let go of his gun; those dead before him, who lie without theirs; those given back. */
  let dropped = false;
  let dead: number[] = [];
  let given: number[] = [];
  const pushed = (own: Pose) => pushing(own, e, fate, g);
  const back = (id: number) => given.push(id);

  return {
    frame(me, others, dt) {
      const on =
        !!me?.lock &&
        !me.down &&
        !me.exec &&
        !me.wield &&
        roleOf(me.id) === ROLE.XENO &&
        !crawled(me) &&
        others.find(q => q.id === me.foe && !q.shrine && (isBoss(q) || roleOf(q.id) !== ROLE.XENO));
      if (on) {
        if (!lock || on.id !== foe) {
          if (dropped) {
            dead.push(foe);
          }
          dropped = false;
          [book, trail, foe, shed] = [new Map(), undefined, on.id, []];
          fate = fateOf(me.id, on.id, me.hits);
          g = stageOn(me, on);
        } else {
          g = stageOn(me, on, g);
        }
        [lock, since, out, boss] = [me.lock!, Infinity, EYES.OUT, isBoss(on)];
      } else if (lock) {
        // Over: he is down with the lock's last ticks, else it let go of him.
        const eaten =
          (boss ? lock <= EYES.LATE : !!others.find(q => q.id === foe)?.down) && !me?.down;
        [since, out] = eaten ? [0, EYES.OUT] : [Infinity, EYES.CUT];
        lock = 0;
        if (!eaten && dropped) {
          dropped = false;
          back(foe);
        }
      } else {
        since += dt;
      }
      // Each lies without his gun until he is up again, or gone.
      const lies = (id: number) => !!others.find(q => q.id === id)?.down;
      dead = dead.filter(id => (id !== foe || !on) && (lies(id) || (back(id), false)));
      if (dropped && !on && !lies(foe)) {
        dropped = false;
        back(foe);
      }
      const held = !!on || (since < EYES.HOLD && !me?.down);
      out = me?.down ? EYES.CUT : out;
      k = Math.max(0, Math.min(1, k + (held ? dt / EYES.IN : -dt / out)));
      const xeno = me && k > 0 ? me : undefined;
      if (!xeno) {
        return;
      }
      const drawn = others.find(q => q.id === foe);
      // A boss is posed here as any man for its own body's sake: his acts are played once a frame, where he is drawn.
      const prey = drawn && boss ? { ...drawn, giant: false, dread: false, kaze: false } : drawn;
      const two = prey ? [prey, xeno] : [xeno];
      const looks = new Map(two.map(p => [p.id, { role: roleOf(p.id) }]));
      arms.animate(book, two, dt, world, undefined, [], undefined, looks);
      const r = book.get(xeno.id)!;
      e =
        r.maul ??
        GLORY_TICKS - (on ? xeno.lock! : 0) + (Number.isFinite(since) ? since * TICK_HZ : 0);
      dropped ||= !!on && !boss && e >= DROPS;
      const kept = book.get(foe);
      if (kept && dropped) {
        [kept.pin, kept.pinned] = [pushed, keyed(SPREAD, e)];
      }
      for (const p of two) {
        const r = book.get(p.id)!;
        r.s = arms.stance(r).s;
      }
      pose = r.drawn;
      const role = roleOf(foe);
      const f = prey && book.get(foe)?.s;
      if (drawn && boss) {
        const { pos } = struck?.(foe) ?? standIn(g);
        his = pos;
        // He has his head yet: the eye stays on it past the lock. None of his arms is at the lens.
        const { size, up } = drawn.dread ? PROW : { size: 1, up: 0 };
        const face = add(pos[J.HEAD], [0, up, 0]);
        him = { face, chest: face, size, arms: [] };
      } else if (f && prey) {
        // The Hunter on his own longer bones, as he is drawn.
        his =
          role === ROLE.HUNTER
            ? kit.hunter.hunterPose(
                f.pos,
                f.rot,
                [prey.x, prey.y, prey.z],
                book.get(foe)!.drawn!.yaw,
              )
            : f.pos;
        const size = KITS[role].size ?? 1;
        const mid = FACE.map(x => x * size) as Vec3;
        him = {
          face: add(his[J.HEAD], turn(f.rot[J.HEAD], mid)),
          chest: his[J.CHEST],
          size,
          arms: fists(his),
        };
      }
      if (him) {
        trail = follow(trail, him, e, !on, dt);
        view = led(trail, e, fate, g, [xeno.x, xeno.y, xeno.z], him.size);
      }
    },
    mine: id => id === foe && (lock > 0 || since < EYES.KEPT),
    get led() {
      return k > 0 && !!view;
    },
    view(own) {
      if (!k || !view) {
        return own;
      }
      const w = ease(k);
      return {
        at: mix(own.at, view.at, w),
        yaw: own.yaw + wrap(view.yaw - own.yaw) * w,
        pitch: own.pitch + (view.pitch - own.pitch) * w,
        roll: own.roll + (view.roll - own.roll) * w,
        fov: own.fov + (view.fov - own.fov) * w,
      };
    },
    laid() {
      if (!k || !pose || !view) {
        return undefined;
      }
      const w = ease(k);
      const held = holding(pose, view, e, fate, g, his, boss ? TWIST_BOSS : undefined);
      const [l, r] = keyed(CURLS, e);
      return { w, curls: [l, r], pose: own => blended(own, held, w) };
    },
    pins() {
      const out: ReturnType<Eyes['pins']> = given.map(id => [id]);
      given = [];
      for (const id of dead) {
        out.push([id, own => own, keyed(SPREAD, Infinity)]);
      }
      if (dropped) {
        out.push([foe, pushed, keyed(SPREAD, e)]);
      }
      return out;
    },
    bleed(gore) {
      const from = his;
      if (k && from) {
        // Its last tick is the kill's own (`since`): what waits for it waits for that.
        const now = since === Infinity ? Math.min(e, GLORY_TICKS - 0.5) : Math.max(e, GLORY_TICKS);
        const move = { spurts: boss ? BOSS_SPURTS : SPURTS };
        spurt(
          { move, fate, e: now, g, from: g.o, shed },
          () => from,
          (at, n, speed, dir, near) => gore(at, n, speed, dir, foe, near),
        );
      }
    },
  };
};
