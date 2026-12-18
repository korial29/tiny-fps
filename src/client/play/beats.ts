// What happened in the match, read off two snapshots in a row: the banners and the sounds of the
// flags, of the tackles and of the katana's shocks. The wire carries states, not events: a take, a
// drop, a return, a capture, a new match, a tackle and a shock are the differences between the flags,
// the score and the stumble timers of one snapshot and the next. No DOM.
import { TEAM_NAME } from '../../shared/constants/core';
import { FFA } from '../../shared/deathmatch';
import { HOOKED } from '../../shared/ninja/constants';
import { PHASE } from '../../shared/station';
import { FLAG } from '../../shared/types';
import type { Snapshot } from '../../shared/types';
import type { Vec3 } from '../mesh';
import { SOUND } from '../sfx/sounds';
import { kindOf } from '../survival/crawler/kin';
import { KIND } from '../../shared/survival/crawler/data';

/** One thing that happened. `flag` is the team the flag belongs to. */
export type Beat =
  | { kind: 'take'; flag: number; by: number }
  | { kind: 'drop'; flag: number }
  | { kind: 'return'; flag: number }
  | { kind: 'capture'; team: number }
  | { kind: 'start' }
  /**
   * Player `who` was tackled by player `by`, at `at` (the middle of his body in the snapshot);
   * `hook`: caught by his kusarigama's chain; `bump`: bumped with no flag (tackle.ts), thrown the
   * way his `vx`, `vz` go in the snapshot.
   */
  | { kind: 'tackle'; who: number; by: number; at: Vec3; hook?: boolean; bump?: boolean }
  /** Player `who` was shocked by the katana of player `by`: a stumble with `zap` set. */
  | { kind: 'shock'; who: number; by: number; at: Vec3 }
  /** The orbital station's mission (station.ts): `team` armed it, an enemy of it cancelled it, its lasers struck. */
  | { kind: 'armed' | 'cancelled' | 'strike'; team: number };

/**
 * The beats from snapshot `a` to `b`. Nothing at the first snapshot, nothing while a match is
 * over (the flags and the score are frozen), and a new match is one beat of its own, whatever
 * its flags and score reset from. A capture is one beat: the carried flag going home with it is
 * not a return. A carried flag that is home in the next snapshot without a capture was dropped and
 * sent home by its tackler within the same two ticks: one return. A tackle is a player whose
 * stumble timer is higher than it was (a new stumble), one beat each, after the flag beats; a
 * stumble with `zap` is a shock of the katana, not a tackle.
 */
export const beats = (a: Snapshot | undefined, b: Snapshot): Beat[] => {
  if (!a) {
    return [];
  }
  if (a.over || b.over) {
    return a.over && !b.over ? [{ kind: 'start' }] : [];
  }
  const out: Beat[] = [];
  // King of the hill's score is seconds held (Snapshot.zone): it rises every second, no capture.
  for (const team of b.zone === undefined ? [0, 1] : []) {
    if (b.score[team] > a.score[team]) {
      out.push({ kind: 'capture', team });
    }
  }
  const scored = out.length > 0;
  b.flags.forEach((f, flag) => {
    const was = a.flags[flag];
    if (f.state === FLAG.CARRIED && (was.state !== FLAG.CARRIED || was.by !== f.by)) {
      out.push({ kind: 'take', flag, by: f.by });
    } else if (f.state === FLAG.DROPPED && was.state === FLAG.CARRIED) {
      out.push({ kind: 'drop', flag });
    } else if (
      f.state === FLAG.HOME &&
      (was.state === FLAG.DROPPED || (was.state === FLAG.CARRIED && !scored))
    ) {
      out.push({ kind: 'return', flag });
    }
  });
  const [was, now] = [a.station, b.station];
  if (was && now && was.phase !== now.phase) {
    if (now.phase === PHASE.ARMED || now.phase === PHASE.STRUCK) {
      out.push({ kind: now.phase === PHASE.ARMED ? 'armed' : 'strike', team: now.team });
    } else if (was.phase === PHASE.ARMED) {
      out.push({ kind: 'cancelled', team: was.team });
    }
  }
  for (const p of b.players) {
    // A survival crawler's leaps, hops and misses are stumbles of its own, no tackle (the user,
    // 2026-12-12: "Tackled Xeno" on every crawler attack): nothing told, no tackle sound.
    if (kindOf(p.id) === KIND.CRAWLER || kindOf(p.by) === KIND.CRAWLER) {
      continue;
    }
    if (p.stun > (a.players.find(q => q.id === p.id)?.stun ?? Infinity)) {
      out.push({
        kind: p.zap ? 'shock' : 'tackle',
        who: p.id,
        by: p.by,
        at: [p.x, p.y + 1, p.z],
        ...(!p.zap && b.balls?.some(o => o.power === HOOKED && o.by === p.by) && { hook: true }),
        ...(p.bump && { bump: true }),
      });
    }
  }
  return out;
};

/**
 * A line for the banner, and the team whose colour it is in, or none: a tackle is told to the
 * tackler only, a shock to nobody. `me` is the own player; `bunker`: the mission is Landfall's
 * bunker's flash, not the orbital strike.
 */
export const say = (
  beat: Beat,
  me: { id: number; team: number },
  name: (id: number) => string,
  bunker = false,
): { text: string; team?: number } | undefined => {
  const strike = bunker ? 'Flash' : 'Orbital strike';
  const flag = (k: number) => TEAM_NAME[k].toLowerCase();
  switch (beat.kind) {
    case 'take': {
      const taker = 1 - beat.flag;
      return {
        team: taker,
        text:
          beat.flag === me.team
            ? `${TEAM_NAME[taker]} took your flag`
            : beat.by === me.id
              ? `You took the ${flag(beat.flag)} flag`
              : `${name(beat.by)} took the ${flag(beat.flag)} flag`,
      };
    }
    case 'drop':
      return {
        team: beat.flag,
        text:
          beat.flag === me.team ? 'Your flag was dropped' : `${TEAM_NAME[beat.flag]} flag dropped`,
      };
    case 'return':
      return {
        team: beat.flag,
        text:
          beat.flag === me.team ? 'Your flag returned' : `${TEAM_NAME[beat.flag]} flag returned`,
      };
    case 'capture':
      return { team: beat.team, text: `${TEAM_NAME[beat.team]} scored` };
    case 'tackle':
      return beat.by === me.id
        ? {
            team: me.team,
            text: `${beat.hook ? 'Hooked' : beat.bump ? 'Bumped' : 'Tackled'} ${name(beat.who)}!`,
          }
        : undefined;
    case 'shock':
      return undefined;
    case 'armed':
      return beat.team === me.team
        ? { team: beat.team, text: `${strike} armed` }
        : { team: beat.team, text: `Enemy ${bunker ? 'flash' : 'strike'}! Cancel it` };
    case 'cancelled':
      // A deathmatch team (FFA on) has no one other side: the banner in white.
      return { team: beat.team < FFA ? 1 - beat.team : undefined, text: `${strike} cancelled` };
    case 'strike':
      return beat.team === me.team
        ? { team: beat.team, text: `${strike}! Go score` }
        : { team: beat.team, text: bunker ? 'Burnt by the flash' : 'Disintegrated' };
    default:
      return { text: 'New match' };
  }
};

/** A sound to play: its id, where (none: centred, the own player's), how loud and at what speed. */
export interface Cue {
  id: number;
  at?: Vec3;
  gain?: number;
  rate?: number;
}

/**
 * The sounds of a beat: a lower pitch for bad news for the own team (its flag taken, the enemy
 * flag dropped or returned, a point for the other side), the plain one for good news. A tackle
 * is an impact at the spot for the others, a close one for the tackler, and for the one tackled
 * an impact and a grunt, centred. A shock is a zap, centred for the one shocked and at the spot
 * for the others; the attacker hears his own with the hit (combat.ts). None for a new match.
 */
export const cues = (beat: Beat, me: { id: number; team: number }): Cue[] => {
  const { team } = me;
  switch (beat.kind) {
    case 'take':
      return [{ id: SOUND.TAKE, rate: beat.flag === team ? 0.8 : 1 }];
    case 'drop':
      return [{ id: SOUND.DROP, rate: beat.flag === team ? 1 : 0.85 }];
    case 'return':
      return [{ id: SOUND.RETURN, rate: beat.flag === team ? 1 : 0.85 }];
    case 'capture':
      return [{ id: SOUND.CAPTURE, rate: beat.team === team ? 1 : 0.8 }];
    case 'tackle':
      return beat.who === me.id
        ? [{ id: SOUND.TACKLE }, { id: SOUND.GRUNT }]
        : beat.by === me.id
          ? [{ id: SOUND.TACKLE, gain: 0.8, rate: 1.1 }]
          : [{ id: SOUND.TACKLE, at: beat.at }];
    case 'armed':
      return [{ id: SOUND.ALARM, rate: beat.team === team ? 1 : 0.9 }];
    case 'cancelled':
      return [{ id: SOUND.RETURN, rate: beat.team === team ? 0.8 : 1 }];
    case 'strike':
      return [{ id: SOUND.STRIKE, rate: beat.team === team ? 1 : 0.85 }];
    case 'shock':
      return beat.who === me.id
        ? [{ id: SOUND.ZAP }]
        : beat.by === me.id
          ? []
          : [{ id: SOUND.ZAP, at: beat.at }];
    default:
      return [];
  }
};
