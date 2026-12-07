import { guides, onScreen } from '../../shared/gun';
import { eyeHeight } from '../../shared/physics';
import type { PlayerState } from '../../shared/types';
import { hidden } from '../../shared/world';
import type { build } from '../../shared/world';
import { SOUND } from '../sfx/sounds';
import type { Controls } from '../input';
import type { Renderer } from '../render';
import type { createAudio } from '../sfx/audio';
import type { createCombat } from '../combat';
import type { createHud } from '../hud/create';

/** What the lock of the Hunter's shoulder cannon and wrist laser needs: the match's parts it reads and drives. */
export interface HunterDeps {
  world: ReturnType<typeof build>;
  audio: ReturnType<typeof createAudio>;
  hud: ReturnType<typeof createHud>;
  ctl: Controls;
  combat: ReturnType<typeof createCombat>;
  /** A player's team, from the roster. */
  team: (id: number) => number | undefined;
}

/**
 * The lock of the Hunter's shoulder cannon and wrist laser (the user, 2026-11-23): it keeps a foe on the screen, closes its
 * triangles on him over three seconds, then follows him. Holds the lock between frames.
 */
export const createHunter = ({ world, audio, hud, ctl, combat, team }: HunterDeps) => {
  let hunterLock: { id: number; since: number } | undefined;
  /** Where the locked foe's chest is, while the shoulder cannon is locked on: it points there. */
  let lockedAt: [number, number, number] | undefined;
  let hunterLockTone = -1;
  /** The shoulder cannon tracks a foe, not locked yet, this frame: its hum (HUNTER_SEEK) sounds. */
  let tracking = false;
  return {
    get tracking() {
      return tracking;
    },
    get lockedAt() {
      return lockedAt;
    },
    /** One frame of the lock, from the view (`pov`, `view`, `pitch`) of the own player `me` over the others. */
    frame(
      now: number,
      me: PlayerState,
      rd: Renderer,
      others: PlayerState[],
      pov: [number, number, number],
      view: number,
      pitch: number,
      third: boolean,
      driving: boolean,
      youTeam: number,
    ) {
      tracking = false;
      // With the cannon or the wrist laser in hand, as the host has it (guides()): the lock is kept
      // from one to the other.
      const laserSelected = ctl.hunter && guides(me) && !third && !me.down && !driving;
      const chest = (p: PlayerState): [number, number, number] => [
        p.x,
        p.y + eyeHeight(p) * 0.65,
        p.z,
      ];
      // The lock keeps its foe while he is on the screen, as the host's does (onScreen()); once he
      // leaves it, it is lost (the user, 2026-11-23).
      let target = laserSelected ? others.find(p => p.id === hunterLock?.id) : undefined;
      if (
        target &&
        (target.down ||
          Math.hypot(...chest(target).map((v, i) => v - pov[i])) >= 80 ||
          !onScreen(pov, view, pitch, chest(target)))
      ) {
        target = undefined;
      }
      if (!target) {
        hunterLock = undefined;
        hunterLockTone = -1;
      }
      if (laserSelected && !target) {
        const cp = Math.cos(pitch);
        const look: [number, number, number] = [
          -Math.sin(view) * cp,
          Math.sin(pitch),
          -Math.cos(view) * cp,
        ];
        let best = 0.985;
        for (const foe of others) {
          if (foe.down || team(foe.id) === youTeam) {
            continue;
          }
          const point = chest(foe);
          const delta = point.map((v, i) => v - pov[i]);
          const distance = Math.hypot(...delta);
          const alignment = distance
            ? delta.reduce((sum, v, i) => sum + (v / distance) * look[i], 0)
            : 1;
          if (distance < 80 && alignment > best && !hidden(world, pov, point)) {
            best = alignment;
            target = foe;
          }
        }
        if (target) {
          hunterLock = { id: target.id, since: now };
          audio.play(SOUND.HUNTER_TRACK, undefined, -2, 1);
        }
      }
      const targetPoint = target ? rd.project(...chest(target)) : undefined;
      lockedAt = undefined;
      if (!target || !hunterLock || !targetPoint) {
        // No sight with no one to track: its three sides come up only as a lock starts (the user,
        // 2026-11-26).
        hud.hunterAim();
      } else {
        const progress = Math.min(1, (now - hunterLock.since) / 3000);
        // Tracking, the cannon hums (HUNTER_SEEK, below) as the triangles close in; locked, its tone
        // (the user, 2026-11-23).
        tracking = progress < 1;
        if (progress >= 1 && hunterLockTone !== target.id) {
          audio.play(SOUND.HUNTER_LOCK, undefined, 1, 1);
          hunterLockTone = target.id;
        }
        // Locked, the cannon turns to follow him and its shots go at him.
        lockedAt = progress >= 1 ? chest(target) : undefined;
        hud.hunterAim(targetPoint, progress, now);
      }
      combat.lock(lockedAt);
    },
  };
};
