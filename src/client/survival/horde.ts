// Survival's crawlers and zombies among a frame's runners, in the order render/fill.ts draws them: a
// crawler in place of the xeno it plays as, on its victim's face while it is latched, one
// seated on each zombie's head, the bodies zombies rose from left out, the bursts as they die. No GL.
import { ROLE } from '../../shared/kit';
import { KIND } from '../../shared/survival/crawler/data';
import type { PlayerState } from '../../shared/types';
import type { World } from '../../shared/world';
import type { Solved } from '../body/types';
import type { Vec3 } from '../mesh';
import { CLOSE, NEAR } from '../render/constants';
import type { Draw } from '../render/store';
import { JOINT } from '../rig';
import type { Quat } from '../rig';
import type { Runner } from '../soldier/types';
import type { Out } from '../verts';
import { arms } from '../weapons/kit';
import { createBursts } from './burst/burst';
import { createSplashes } from './burst/splash';
import type { Fit } from './crawler/data';
import { kindOf } from './crawler/kin';
import { crawler, headOf } from './crawler/model';
import { fitOf, rider } from './crawler/rider';
import { takenBy } from './rise/taken';

export const createHorde = (world: World) => {
  const [bursts, splashes] = [createBursts(), createSplashes()];
  /** Each head as the rig posed it this frame, and the crawlers latched on one: drawn after the crowd, on the head their victim's body has (grip.ts). */
  const heads = new Map<number, [Vec3, Quat, Fit]>();
  const latched: [PlayerState, PlayerState, number][] = [];
  let crowd: readonly PlayerState[] = [];
  let self: PlayerState | undefined;
  let eye: Vec3 = [0, 0, 0];

  /** The crawler's level of detail at `p`. */
  const lodOf = (p: PlayerState) => {
    const d = Math.hypot(p.x - eye[0], p.z - eye[2]);
    return d < CLOSE ? 2 : +(d < NEAR);
  };

  /** The head of `p` the crawler holds: as posed this frame, with what is worn on it. */
  const headAt = (p: PlayerState) => {
    const [at, q, fit] = heads.get(p.id) ?? [];
    return { ...headOf(p), joint: at && q && ([at, q] as [Vec3, Quat]), fit };
  };

  return {
    /** Before the crowd `all` is drawn: `own` the own player seen from outside, `from` the eye. */
    begin(all: readonly PlayerState[], own: PlayerState | undefined, from: Vec3): void {
      [crowd, self, eye] = [all, own, from];
      heads.clear();
      latched.length = 0;
    },

    /** Whether `p` is not drawn as a runner: a crawler, drawn here, or the body a zombie rose from. */
    takes(v: Out, p: PlayerState): boolean {
      if (kindOf(p.id) !== KIND.CRAWLER) {
        // Nor once that zombie is put down.
        return takenBy(p, crowd) !== undefined;
      }
      // Burst as it died (end()): nothing of it lies there.
      if (p.down) {
        return true;
      }
      // Latched: on its victim's face, the own player's too, seen from outside then
      // (play/victim/death.ts): on him by his own lock, which he knows before the others'
      // states, drawn a little in the past, bring the crawler's.
      const mine = !!self?.lock && self.foe === p.id;
      const prey = mine ? self : p.lock ? crowd.find(q => q.id === p.foe) : undefined;
      if (prey?.down) {
        // Its victim is dead: it stays on his head, drawn with the body (wears()).
        return true;
      }
      if (prey) {
        latched.push([mine ? { ...p, lock: self!.lock } : p, prey, lodOf(p)]);
      } else {
        crawler(v, p, lodOf(p), undefined, performance.now() / 1000);
      }
      return true;
    },

    /**
     * After the runner `r` of `p` is drawn, posed as `s`: the crawler on its head, if it wears one,
     * into the frame's `pieces`.
     */
    wears(p: PlayerState, s: Solved | undefined, r: Runner, pieces: Draw[]): void {
      if (s) {
        // The Hunter's own bones are his stature's (hunterAt, soldier/hunter.ts, through the weapons' chunk), his turns the rig's.
        const role = r.look?.role;
        const hunter = role === ROLE.HUNTER;
        const at = hunter ? arms.hunterAt[JOINT.HEAD] : s.pos[JOINT.HEAD];
        // None yet when the first Hunter drawn is the Jarl, whose bones are his own (jarl/draw.ts).
        if (at) {
          heads.set(p.id, [[...at], s.rot[JOINT.HEAD], fitOf(role, !!world.def.helmets)]);
        }
      }
      if (kindOf(p.id) === KIND.ZOMBIE ? !p.down : p.down && r.empty) {
        // Its crawler seated on its head, holding it as it held the man's face: on the body it
        // killed too, from the kill to the rise (the user, 2026-12-13: he watches it all).
        const head = heads.get(p.id);
        if (head) {
          pieces.push(rider(lodOf(p), ...head, performance.now() / 1000));
        }
      }
    },

    /** After the crowd: the bursts moved on by `step` seconds and the new ones, then the latched crawlers. */
    end(v: Out, step: number): void {
      splashes.update(step);
      bursts.frame(crowd, heads, at => splashes.burst(at, world));
      for (const [p, prey, lod] of latched) {
        crawler(v, p, lod, headAt(prey), performance.now() / 1000);
      }
    },

    /** The bursts' pieces, which cast their shadows. */
    solids: splashes.solids,
    /** The bursts' ichor, which casts none. */
    ichor: splashes.ichor,
  };
};
