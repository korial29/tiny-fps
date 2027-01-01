// The fists' glory kill in its killer's own eyes (after DOOM 2016; docs/WEAPON.md): the view led by the
// move, his body and his foe's posed for it, in his view alone. The host, the victim and everyone
// else keep theirs (xeno/feast/). Pure but for the page's `?glory=` (moves.ts), no DOM.
import { EXEC } from '../../shared/constants/health';
import { TICK_HZ } from '../../shared/constants/core';
import type { PlayerState } from '../../shared/types';
import type { Laid } from '../body/types';
import { add, mix, sub } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, rest, solve } from '../rig';
import type { Pose } from '../rig';
import { drift, fateOf } from '../xeno/feast/flex';
import { wrap } from '../xeno/feast/helpers';
import { KILL, LED, LOOSE, NECK, SEEN } from './data';
import { blended, figure, spot, way } from './figure';
import type { Stage } from './figure';
import { nearer, standIn } from './boss/marks';
import type { Marks } from './boss/marks';
import { wield } from './hilt';
import { holding } from './grip';
import { armed } from './moves';
import { foeLaid, larger, lets, moveOf, spurt } from './played';
import type { Drawn } from './played';
import { thrown } from './room';
import type { Room } from './room';
import { stageOn } from './stage';
import { nearing } from './boss/lean';
import { kinOf, longOf, ownBlades, run } from './steel';
import type { Hold } from './steel';
import { at, knocked, over } from './track';
import { carried, clutch, headOf, headless } from './trophy';
import type { Held } from './trophy';
import type { Move } from './types';

const D = Math.PI / 180;
/** Of the way a larger foe's skull should be farther from the eye, for all of it to be in the picture. */
const FARTHER = 1.2;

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
  /** Of the way the move throws the foe, how much the map leaves him (Played.room). */
  room: number;
  /** Where the killer was at the kill: he is free to walk from there, and takes his view along. */
  from?: Vec3;
  /** The drops each of the move's spurts has let out. */
  shed: number[];
  /** The foe's head off his body, on the kill's tick (Move.trophy), and the tick he lets go of it on. */
  head?: Held;
  dropped?: number;
  /** The tick the view and the body start back to his own. */
  leaves: number;
  /** Let go of before the kill: ticks since. */
  cut?: number;
  /** What the view follows of a boss (Move.boss), off the stage: a little late on him. */
  sees?: Vec3;
}

export interface Glory {
  /** Moves on `dt` seconds with the own player and the others as drawn this frame. */
  frame(me: PlayerState | undefined, others: readonly PlayerState[], dt: number): void;
  /** Whether the kill of player `id` is this view's: the kill camera leaves it alone. */
  mine(id: number): boolean;
  /** Runs `say` when the kill of player `id` (any, without) has been seen through, at once when it is not this view's. */
  after(id: number | undefined, say: () => void): void;
  /** The view is the move's, by any share. */
  readonly led: boolean;
  /** Nothing in the hands, and nothing of the aim on the screen. */
  readonly bare: boolean;
  /** The weapon stays in his hand, and the host's own cuts are not to be drawn (soldier/disarm.ts stilled()). */
  readonly armed: boolean;
  /** His blade is in the foe, or his hands are round him: his own body is drawn in the scene's depth (render/types.ts FrameView.amid). */
  readonly amid: boolean;
  readonly blind: boolean;
  /** The player's own view, turned to the move's. */
  view(own: View): View;
  /** The own body as the move has it (body/). */
  laid(): Laid | undefined;
  /** The foes whose bodies are the moves', each with his pose from his own; and those given back since the last call, with none. */
  pins(): [
    id: number,
    pose?: (own: Pose, drawn?: Drawn, helm?: number) => Pose,
    curls?: number[],
    trophy?: Held,
  ][];
  /** The move's blood since the last call: `gore` throws drops out of a place, as the tracer's (beams/). */
  bleed(
    gore: (at: Vec3, n: number, speed: number, dir: Vec3, foe: number, near?: number) => void,
  ): void;
}

/** `hunter` tells whose blades are a Hunter's, `room` how far the map lets a body be thrown. */
export const createGlory = (
  hunter: (id: number) => boolean = () => false,
  room: Room = () => 1,
  sabre: (p: PlayerState) => boolean = () => false,
  /** Where a boss is struck, as he was last drawn (boss/marks.ts). */
  marks: (id: number) => Marks | undefined = () => undefined,
): Glory => {
  let k: Kill | undefined;
  /** The bodies of the kills before it, which lie as they fell until they are gone. */
  let lying: Kill[] = [];
  let given: number[] = [];
  /** The foe's skeleton, for where he is touched. */
  let bones: Pose = rest();
  /** And where his joints are drawn, when they are not the runner's. */
  let theirs: Drawn | undefined;
  /** How thick a helmet he wears. */
  let helm = 0;
  let now: PlayerState | undefined;
  /** What waits for the end of the kill of player `id`. */
  let told: { id: number; say: () => void }[] = [];
  const due = (id: number) => k?.foe !== id || k.cut !== undefined || k.e >= LED.SAY;

  const share = (): number =>
    !k
      ? 0
      : over(LED.IN, k.e) *
        (1 - over([k.leaves, k.leaves + LED.OUT[1] - LED.OUT[0]], k.e)) *
        (k.cut === undefined ? 1 : 1 - over([0, LED.CUT], k.cut));
  const foeAt = (own: Pose, l: Kill): Pose => foeLaid(own, l, over(LED.FOE, l.e), !!theirs);
  /** The killer's stage goes with him once he is free. */
  const mine = (): Stage => {
    const { g, from } = k!;
    return from && now
      ? { ...g, o: add(g.o, [now.x - from[0], now.y - from[1], now.z - from[2]]) }
      : g;
  };
  /** The foe's joints, and how much larger than a man's he is drawn, as far as the move follows him (Move.follow). */
  const his = (): { pos: Vec3[]; rot: Pose['rot']; size: number; off?: Vec3; skull: Vec3 } => {
    const { move, g, e } = k!;
    if (move.boss) {
      const { pos, rot } = marks(k!.foe) ?? standIn(g);
      return { pos, rot, size: 1, skull: pos[J.HEAD] };
    }
    const base = { ...bones, at: g.o, yaw: g.yaw + Math.PI };
    const pose = foeAt(base, k!);
    const s = solve(pose);
    const w = theirs && move.follow ? at(move.follow, e)[0] : 0;
    const off = headless(move, e);
    // The view stays with the head, whatever becomes of the body it was cut from.
    const was = off ? foeAt(base, { ...k!, e: KILL }) : pose;
    const on = off ? solve(was) : s;
    const skull = on.pos[J.HEAD];
    /** The head in his hand, no longer on the body. */
    const cut = (pos: Vec3[], drawn?: Drawn): Vec3[] => {
      if (off) {
        k!.head ??= headOf(was, drawn);
        const held = carried(move, e, g, k!.head);
        [pos[J.HEAD], s.rot[J.HEAD]] = [held.at, held.q];
      }
      return pos;
    };
    if (!w) {
      return { pos: cut(s.pos), rot: s.rot, size: 1, skull };
    }
    const own = theirs!(s, pose);
    return {
      pos: cut(
        s.pos.map((p, i) => mix(p, own[i], w)),
        theirs,
      ),
      rot: s.rot,
      size: 1 + (larger(own, s.pos) - 1) * w,
      off: sub((off ? theirs!(on, was) : own)[J.HEAD], skull).map(c => c * w) as Vec3,
      skull,
    };
  };
  /** The foe's head as it hangs in his hand, until he lets go of it. */
  const trophy = (): Held | undefined => {
    const { move, g, from, dropped, cut } = k!;
    if (!move.trophy || !from || dropped || cut !== undefined) {
      return undefined;
    }
    const { pos, rot } = his();
    return { at: add(pos[J.HEAD], sub(mine().o, g.o)), q: rot[J.HEAD] };
  };
  /** How far the view goes with a taller foe, now. */
  const follows = () => (theirs && k?.move.follow ? at(k.move.follow, k.e)[0] : 0);
  const eye = (g: Stage): Vec3 => {
    const { move, e, fate } = k!;
    const taller = follows();
    const from = spot(
      g,
      at(move.view.eye, e).map(
        (x, i) => x + LOOSE.eye * drift(e, fate, 60 + i) + taller * (move.taller?.eye[i] ?? 0),
      ),
    );
    if (!taller) {
      return from;
    }
    // The same picture of a larger head: as much farther off it.
    const { off, size, skull } = his();
    return off
      ? add(add(from, off), sub(from, skull).map(c => c * (size - 1) * FARTHER) as Vec3)
      : from;
  };

  /** How far the view is turned to a boss from the eye `from` [yaw to the left of the way to him, pitch up], radians (Move.boss). */
  const watching = (from: Vec3): [number, number] => {
    const { move, sees, g, e } = k!;
    if (!move.boss || !sees) {
      return [0, 0];
    }
    const [x, y, z] = sub(add(g.o, sees), from);
    const [c, n] = [Math.cos(g.yaw), Math.sin(g.yaw)];
    const [across, ahead] = [c * x - n * z, -n * x - c * z];
    const [by] = at(move.boss.watch, e);
    return [by * Math.atan2(-across, ahead), by * Math.atan2(y, Math.hypot(across, ahead))];
  };

  return {
    frame(me, others, dt) {
      now = me;
      const foe = me?.exec && me.lock ? others.find(q => q.id === me.foe) : undefined;
      const move = me && foe && !me.down ? moveOf(me, foe, hunter(me.id), sabre(me)) : undefined;
      const down = (id: number) => !!others.find(q => q.id === id)?.down;
      const drop = (l: Kill) => {
        if (!l.move.boss) {
          given.push(l.foe);
        }
        return false;
      };
      if (me && foe && move) {
        const e = EXEC.TICKS - me.lock!;
        if (!k || k.foe !== foe.id || k.from || k.cut !== undefined) {
          if (k && k.foe !== foe.id) {
            lying.push(k);
          }
          const fate = fateOf(me.id, foe.id, me.hits);
          const g = stageOn(me, nearer(me, foe));
          k = {
            move,
            foe: foe.id,
            fate,
            e,
            g,
            room: thrown(move, g, room),
            leaves: move.stay ?? LED.OUT[0],
            shed: [],
          };
          [bones, theirs, helm] = [rest(), undefined, 0];
        } else {
          // The snapshots bring every second tick: smoothed, as the others' executions are.
          k.e = Math.abs(k.e - e) > 6 ? e : Math.min(Math.max(k.e + dt * TICK_HZ, e - 1), e + 1);
          const g = stageOn(me, nearer(me, foe), k.g);
          if (g !== k.g) {
            [k.g, k.room] = [g, thrown(k.move, g, room)];
          }
        }
      } else if (
        k &&
        k.cut === undefined &&
        !me?.down &&
        // Drawn at a few frames a second, the lock ends well before its last tick was seen: he is down then.
        k.e >= KILL - (down(k.foe) ? LED.LATE : 3)
      ) {
        if (!k.from) {
          k.e = Math.max(k.e, KILL - 3);
          k.from = me && [me.x, me.y, me.z];
        }
        k.e += dt * TICK_HZ;
        if (k.move.trophy && me) {
          const walks = Math.hypot(me.vx, me.vz) > SEEN.WALK;
          k.dropped ??= lets(k, me, walks) ? k.e : undefined;
          // Gone before its time, he is held no longer than by another move.
          k.leaves =
            k.dropped && k.dropped < k.move.trophy.drop
              ? Math.min(k.leaves, Math.max(k.dropped, LED.OUT[0]))
              : k.leaves;
        }
        if (k.e > k.leaves + LED.OUT[1] - LED.OUT[0]) {
          lying.push(k);
          k = undefined;
        }
      } else if (k) {
        // Let go of, or put down himself: the foe has his own body back at once.
        k.cut = (k.cut ?? 0) + dt * TICK_HZ;
        k = k.cut > LED.CUT ? (drop(k), undefined) : k;
      }
      if (k?.move.boss) {
        const [, up] = at(k.move.boss.watch, k.e);
        const { pos } = his();
        const to = sub(mix(pos[J.CHEST], pos[J.HEAD], up), k.g.o);
        k.sees = k.sees ? mix(k.sees, to, 1 - Math.exp(-dt * LED.WATCH)) : to;
      }
      // A body lies as it fell until it is gone, or up again elsewhere.
      lying = lying.filter(l => {
        l.e += dt * TICK_HZ;
        return (l.foe !== k?.foe && down(l.foe)) || (l.foe !== k?.foe && drop(l));
      });
      const ready = told.filter(t => due(t.id));
      told = told.filter(t => !ready.includes(t));
      ready.forEach(t => t.say());
    },
    after(id, say) {
      const of = id ?? k?.foe;
      if (of === undefined || due(of)) {
        say();
      } else {
        told.push({ id: of, say });
      }
    },
    mine: id =>
      (k?.foe === id && k.cut === undefined) || lying.some(l => l.foe === id && l.e >= KILL),
    get led() {
      return share() > 0;
    },
    get armed() {
      return !!k && armed(k.move);
    },
    get bare() {
      return !!k && !armed(k.move) && k.cut === undefined && k.e < LED.GUN;
    },
    get amid() {
      const { steel, trophy, round } = k?.move ?? {};
      return !!k && [steel?.on, trophy?.on, round].some(t => t && at(t, k!.e)[0] > 0);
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
      const taller = follows();
      const [y, p, r] = at(move.view.look, e).map(
        (a, i) => a + LOOSE.look * drift(e, fate, 63 + i) + taller * (move.taller?.look?.[i] ?? 0),
      );
      const [ry, rp] = watching(eye(mine()));
      const lens = at(move.view.lens, e)[0] + taller * (move.taller?.lens ?? 0);
      const to = g.yaw + (y + ky) * D + ry;
      return {
        at: mix(own.at, eye(mine()), w),
        yaw: own.yaw + wrap(to - own.yaw) * w,
        pitch: own.pitch + ((p + kp) * D + rp - own.pitch) * w,
        roll: own.roll + ((r + kr) * D - own.roll) * w,
        fov: own.fov + (lens + kf - own.fov) * w,
      };
    },
    laid() {
      const w = share();
      if (!k || !w) {
        return undefined;
      }
      const { move, e, fate, g } = k;
      const { pos, rot, size } = his();
      const own = mine();
      const kin = kinOf(bones.rest, !!theirs);
      const gone = sub(own.o, g.o);
      // Gone with him, as he walks.
      const grasp = clutch(
        move,
        e,
        { pos: headless(move, e) ? pos.map(p => add(p, gone)) : pos, rot, kin },
        helm,
      );
      const [behind, under] = NECK;
      const [x, y, z] = eye(own);
      const [side, on, up] = move.view.lean ? at(move.view.lean, e) : [0, 0, 0];
      const neck = add([x, y, z], way(g, [side, on - behind, up - under]));
      const [l, r] = at(move.curls, e);
      return {
        w,
        // Opened, once he has let go of it.
        curls: [k.dropped ? l * (1 - over([k.dropped, k.dropped + 6], e)) : l, r],
        long: longOf(move, e, kin),
        ...(move.hilt?.lean && { lean: w * at(move.hilt.lean, e)[0] }),
        pose: body => {
          /** On a boss, the root of his neck, gone to him by what his arms lack to reach. */
          let root = neck;
          const lay = (arm?: Hold, left?: Hold) =>
            figure(move.killer, e, own, body, fate, {
              back: false,
              neck: root,
              held: limb => {
                if ((arm && limb === J.ARM_R) || (left && limb === J.ARM_L)) {
                  return limb === J.ARM_R ? arm : left;
                }
                if (grasp && limb === J.ARM_L) {
                  return grasp;
                }
                const t = move.touches.find(q => q.limb === limb && at(q.on, e)[0] > 0);
                if (!t) {
                  return undefined;
                }
                const [to, hand] = holding(t, e, g, { pos, rot, kin }, size);
                return [to, at(t.on, e)[0], undefined, undefined, hand];
              },
            });
          const meets = move.boss ? move.touches.filter(t => at(t.on, e)[0] > 0) : [];
          if (meets.length) {
            const sent = meets.map(t => ({
              limb: t.limb,
              to: holding(t, e, g, { pos, rot, kin }, size)[0],
              share: at(t.on, e)[0],
            }));
            root = add(neck, way(g, nearing(solve(lay()).pos, sent, g)));
          }
          const foe = () => ({ pos, rot, kin });
          const both = (q: Pose) => {
            const s = solve(q);
            return { own: s, shown: s };
          };
          const q = move.hilt
            ? wield(move, e, own, foe, lay)
            : run(move, e, foe, lay, both, ownBlades, g);
          return blended(body, q, w);
        },
      };
    },
    pins() {
      const out: ReturnType<Glory['pins']> = given.map(id => [id]);
      given = [];
      for (const l of k ? [...lying, k] : lying) {
        if (l.move.boss) {
          // His body is his own act's.
          continue;
        }
        out.push([
          l.foe,
          (own, drawn, thick = 0) => {
            [bones, theirs, helm] = l === k ? [own, drawn, thick] : [bones, theirs, helm];
            return foeAt(own, l);
          },
          at(l.move.foeCurls, l.e),
          l === k ? trophy() : undefined,
        ]);
      }
      return out;
    },
    bleed(gore) {
      if (!k || k.cut !== undefined) {
        return;
      }
      let pos: Vec3[] | undefined;
      spurt(
        k,
        () => (pos ??= his().pos),
        (at, n, speed, dir, near) => gore(at, n, speed, dir, k!.foe, near),
      );
    },
  };
};
