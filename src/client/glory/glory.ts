// The fists' glory kill in its killer's own eyes (after DOOM 2016; docs/WEAPON.md): the view led by the
// move, his body and his foe's posed for it, in his view alone. The host, the victim and everyone
// else keep theirs (xeno/feast/). Pure but for the page's `?glory=` (moves.ts), no DOM.
import { EXEC } from '../../shared/constants/health';
import { TICK_HZ } from '../../shared/constants/core';
import type { PlayerState } from '../../shared/types';
import type { Laid } from '../body/types';
import { isDictator } from '../dictator/state';
import { add, mix } from '../mesh';
import type { Vec3 } from '../mesh';
import { rest, solve } from '../rig';
import type { Pose } from '../rig';
import { drift, fateOf } from '../xeno/feast/flex';
import { wrap } from '../xeno/feast/helpers';
import { pummeling } from '../xeno/feast/pummel';
import { KILL, LED, LOOSE, NECK } from './data';
import { blended, figure, held, spot } from './figure';
import type { Stage } from './figure';
import { pick } from './moves';
import { at, knocked, over } from './track';
import type { Move } from './types';

const D = Math.PI / 180;

/** What the camera is drawn from. */
export interface View {
  at: Vec3;
  yaw: number;
  pitch: number;
  /** Added to the player's own, radians and degrees. */
  roll: number;
  fov: number;
}

/** One kill under way, or over with its body lying there. */
interface Kill {
  move: Move;
  foe: number;
  fate: number;
  e: number;
  g: Stage;
  /** Where the killer was at the kill: he is free to walk from there, and takes his view along. */
  from?: Vec3;
  /** Let go of before the kill: ticks since. */
  cut?: number;
}

/** The bosses are executed as they always were. */
const mortal = (p: PlayerState): boolean =>
  !p.giant && !p.dread && !p.kaze && !p.shrine && !isDictator(p.id);

export interface Glory {
  /** Moves on `dt` seconds with the own player and the others as drawn this frame. */
  frame(me: PlayerState | undefined, others: readonly PlayerState[], dt: number): void;
  /** Whether the kill of player `id` is this view's: the kill camera leaves it alone. */
  mine(id: number): boolean;
  /** The view is the move's, by any share. */
  readonly led: boolean;
  /** Nothing in the hands, and nothing of the aim on the screen. */
  readonly bare: boolean;
  readonly blind: boolean;
  /** The player's own view, turned to the move's. */
  view(own: View): View;
  /** The own body as the move has it (body/). */
  laid(): Laid | undefined;
  /** The foes whose bodies are the moves', each with his pose from his own; and those given back since the last call, with none. */
  pins(): [id: number, pose?: (own: Pose) => Pose, curls?: number[]][];
  /** The move under way, for its sounds. */
  readonly move: Move | undefined;
}

export const createGlory = (): Glory => {
  let k: Kill | undefined;
  /** The bodies of the kills before it, which lie as they fell until they are gone. */
  let lying: Kill[] = [];
  let given: number[] = [];
  /** The foe's skeleton, for where he is touched. */
  let bones: Pose = rest();
  let now: PlayerState | undefined;

  const share = (): number =>
    !k
      ? 0
      : over(LED.IN, k.e) *
        (1 - over(LED.OUT, k.e)) *
        (k.cut === undefined ? 1 : 1 - over([0, LED.CUT], k.cut));
  const foeAt = (own: Pose, { move, fate, e, g }: Kill): Pose => {
    const fig = figure(move.foe, Math.min(e, LED.LIES), { ...g, o: own.at }, own, fate, {
      back: true,
    });
    return blended(own, fig, over(LED.FOE, e));
  };
  /** The killer's stage goes with him once he is free. */
  const mine = (): Stage => {
    const { g, from } = k!;
    return from && now
      ? { ...g, o: add(g.o, [now.x - from[0], now.y - from[1], now.z - from[2]]) }
      : g;
  };
  const eye = (g: Stage): Vec3 => {
    const { move, e, fate } = k!;
    return spot(
      g,
      at(move.view.eye, e).map((x, i) => x + LOOSE.eye * drift(e, fate, 60 + i)),
    );
  };

  return {
    frame(me, others, dt) {
      now = me;
      const foe = me && pummeling(me) ? others.find(q => q.id === me.foe) : undefined;
      const down = (id: number) => !!others.find(q => q.id === id)?.down;
      const drop = (l: Kill) => {
        given.push(l.foe);
        return false;
      };
      if (me && !me.down && foe && mortal(foe)) {
        const e = EXEC.TICKS - me.lock!;
        if (!k || k.foe !== foe.id || k.from || k.cut !== undefined) {
          if (k && k.foe !== foe.id) {
            lying.push(k);
          }
          const fate = fateOf(me.id, foe.id, me.hits);
          const yaw = Math.atan2(-(foe.x - me.x), -(foe.z - me.z));
          k = { move: pick(fate), foe: foe.id, fate, e, g: { o: [foe.x, foe.y, foe.z], yaw } };
          bones = rest();
        } else {
          // The snapshots bring every second tick: smoothed, as the others' executions are.
          k.e = Math.abs(k.e - e) > 6 ? e : Math.min(Math.max(k.e + dt * TICK_HZ, e - 1), e + 1);
        }
      } else if (k && k.e >= KILL - 3 && k.cut === undefined && !me?.down) {
        k.from ??= me && [me.x, me.y, me.z];
        k.e += dt * TICK_HZ;
        if (k.e > LED.OUT[1]) {
          lying.push(k);
          k = undefined;
        }
      } else if (k) {
        // Let go of, or put down himself: the foe has his own body back at once.
        k.cut = (k.cut ?? 0) + dt * TICK_HZ;
        k = k.cut > LED.CUT ? (drop(k), undefined) : k;
      }
      // A body lies as it fell until it is gone, or up again elsewhere.
      lying = lying.filter(l => {
        l.e += dt * TICK_HZ;
        return (l.foe !== k?.foe && down(l.foe)) || (l.foe !== k?.foe && drop(l));
      });
    },
    mine: id =>
      (k?.foe === id && k.cut === undefined) || lying.some(l => l.foe === id && l.e >= KILL),
    get led() {
      return share() > 0;
    },
    get bare() {
      return !!k && k.cut === undefined && k.e < LED.GUN;
    },
    get blind() {
      return !!k && k.cut === undefined && k.e < LED.SIGHT;
    },
    view(own) {
      const w = share();
      if (!k || !w) {
        return own;
      }
      const { move, e, fate, g } = k;
      const [ky, kp, kr, kf] = knocked(move.view.knocks, e);
      const [y, p, r] = at(move.view.look, e).map(
        (a, i) => a + LOOSE.look * drift(e, fate, 63 + i),
      );
      const to = g.yaw + (y + ky) * D;
      return {
        at: mix(own.at, eye(mine()), w),
        yaw: own.yaw + wrap(to - own.yaw) * w,
        pitch: own.pitch + ((p + kp) * D - own.pitch) * w,
        roll: own.roll + ((r + kr) * D - own.roll) * w,
        fov: own.fov + (at(move.view.lens, e)[0] + kf - own.fov) * w,
      };
    },
    laid() {
      const w = share();
      if (!k || !w) {
        return undefined;
      }
      const { move, e, fate, g } = k;
      const his = solve(foeAt({ ...bones, at: g.o, yaw: g.yaw + Math.PI }, k));
      const own = mine();
      const [behind, under] = NECK;
      const [x, y, z] = eye(own);
      const neck: Vec3 = [x + Math.sin(g.yaw) * behind, y - under, z + Math.cos(g.yaw) * behind];
      const [l, r] = at(move.curls, e);
      return {
        w,
        curls: [l, r],
        pose: body => {
          const fig = figure(move.killer, e, own, body, fate, {
            back: false,
            neck,
            held: root => {
              const t = move.touches.find(q => q.limb === root && at(q.on, e)[0] > 0);
              return t && [held(g, his.pos[t.joint], t.off), at(t.on, e)[0]];
            },
          });
          return blended(body, fig, w);
        },
      };
    },
    pins() {
      const out: ReturnType<Glory['pins']> = given.map(id => [id]);
      given = [];
      for (const l of k ? [...lying, k] : lying) {
        out.push([
          l.foe,
          own => {
            bones = l === k ? own : bones;
            return foeAt(own, l);
          },
          at(l.move.foeCurls, l.e),
        ]);
      }
      return out;
    },
    get move() {
      return k?.move;
    },
  };
};
