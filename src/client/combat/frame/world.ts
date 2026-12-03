// What the frame draws of everyone at once: the saber locks, the balls in flight and where they burst.
import { sabering } from '../../../shared/gun';
import { MODE } from '../../../shared/types';
import type { PlayerState } from '../../../shared/types';
import type { Vec3 } from '../../mesh';
import { SOUND } from '../../sfx/sounds';
import { BUZZ } from '../constants';
import { burstAll } from '../bursts';
import { landed } from '../flak';
import type { CombatState } from '../state';

/** Each saber lock, once: sparks where the blades cross, between the two, and a buzz. */
export const saberLocks = (
  s: CombatState,
  me: PlayerState | undefined,
  others: PlayerState[],
  dt: number,
) => {
  s.buzz += dt;
  const all = me ? [me, ...others] : others;
  for (const p of all) {
    // A glory kill's lock has no blades to cross.
    const f = sabering(p) && p.wield ? all.find(q => q.id === p.foe) : undefined;
    if (f && (p.id < f.id || !f.lock)) {
      const at: Vec3 = [(p.x + f.x) / 2, (p.y + f.y) / 2 + 1.45, (p.z + f.z) / 2];
      s.tracer.crackle(at);
      if (s.buzz > BUZZ) {
        s.audio.play(SOUND.ZAP, at, -9.1, 0.8 + 0.4 * s.cues.jitter());
      }
    }
  }
  s.buzz = s.buzz > BUZZ ? 0 : s.buzz;
};

/** What was kept of the players no longer in `others`, dropped. */
export const forget = (s: CombatState, others: PlayerState[]) => {
  for (const id of s.seen.keys()) {
    if (!others.some(p => p.id == id)) {
      s.seen.delete(id);
      s.lives.delete(id);
      s.blades.delete(id);
      s.charges.delete(id);
      s.dashed.delete(id);
    }
  }
};

/** The balls in flight from their muzzles, and where they bounce, burst and strike. */
export const flight = (
  s: CombatState,
  me: PlayerState | undefined,
  others: PlayerState[],
  from: Vec3 | undefined,
  now: number,
) => {
  const { world, audio, tracer, fx, balls, hunter, ninja, gun } = s;
  const { rate } = s.cues;
  const { orbs, bursts: flown } = balls.frame(
    now,
    id => {
      const p = id == me?.id ? me : others.find(q => q.id == id);
      // Seated, his balls are his rover's bolts: they leave from its lasers, where they are.
      return !p || p.mode === MODE.RIDE ? undefined : p === me ? from : gun(p);
    },
    (kind, at) =>
      audio.play(
        kind === 'return' ? SOUND.HUNTER_DISC_RETURN : SOUND.HUNTER_DISC_CATCH,
        at,
        kind === 'return' ? -2.8 : -1.2,
        rate(),
      ),
    // The Hunter's pistol's balls are yellow (the user, 2026-11-28).
    id => {
      const p = id == me?.id ? me : others.find(q => q.id == id);
      return !!p?.sided && hunter(id);
    },
    // A ninja's grenades are smoke bombs.
    ninja,
  );
  tracer.orbs(orbs);
  // The flak shotgun's shards and pellets bouncing and bursting: sparks and pings.
  const bursts = landed(tracer, audio, balls.bounced?.() ?? [], flown, now, s.pinged);
  // The shoulder cannon's balls that struck: a thunderclap's shock where each did.
  for (const at of tracer.landed()) {
    audio.play(SOUND.HUNTER_SHOCK, at, 1.5, rate());
  }
  burstAll(world, audio, tracer, fx, me, bursts, rate);
};
