// The storm as the snapshots tell it (Snapshot.boss, shared/types.ts Strike): which bolts are told
// and when they fall, those that have fallen, and the shock of his RISE. A bolt fell when a snapshot
// no longer lists it and its ticks had run out by then; one that goes before its time (a new match,
// room/boss.ts) goes without a bolt. A phase's change drops none: the room lets them all fall. A
// match that is over freezes the last ones on the wire: they go too. No DOM, no GL.
import { ACT, PHASE } from '../../../shared/boss/data';
import { LEAP, RISE_SHOCK, WARN } from '../../../shared/boss/acts';
import { TICK_HZ } from '../../../shared/constants/core';
import type { Snapshot } from '../../../shared/types';
import { FALLS_MAX } from './data';

/** What the storm reads of a snapshot. */
export type Told = Pick<Snapshot, 'tick' | 'over' | 'boss'> & {
  players: readonly { id: number; x: number; y: number; z: number }[];
};

/** A bolt told on the floor: its ticks left at the last snapshot, and when it falls on the drawn clock, s. */
export interface Mark {
  x: number;
  y: number;
  z: number;
  t: number;
  at: number;
}

/** A bolt that fell at `at` (s, the drawn clock): `n` its number, which draws its shape; `ox`, `oz` where he hung. */
export interface Fall {
  x: number;
  y: number;
  z: number;
  at: number;
  n: number;
  ox: number;
  oz: number;
}

/** What a snapshot brought: the bolts it tells for the first time, those that fell, and where the shock wave left from. */
export interface News {
  told: readonly Mark[];
  fell: readonly Fall[];
  wave?: { x: number; y: number; z: number };
}

/** The ticks his act's time is told in, less one: the wire rounds it up (protocol/boss.ts T_STEP). */
const SLACK = 3;
/** How much of a mark's clock each snapshot sets right: its fill runs on through the network's jitter. */
const PULL = 0.25;

export const createTrack = () => {
  let marks: Mark[] = [];
  const falls: Fall[] = [];
  const wave = { x: 0, y: 0, z: 0, at: -Infinity };
  let seen: number | undefined;
  let count = 0;
  let rising: number | undefined;

  const clear = () => {
    marks.length = 0;
    rising = undefined;
  };

  return {
    /** The bolts told and not fallen. */
    marks: (): readonly Mark[] => marks,
    /** The last FALLS_MAX bolts fallen, the oldest written over first. */
    falls: falls as readonly Fall[],
    /** The last shock wave: where, and when it left. */
    wave: wave as Readonly<typeof wave>,
    /** Reads `s` at `now` (s, the drawn clock), once each: its bolts, and his place (his id `him`). What it brought, if anything. */
    see(s: Told | undefined, him: number | undefined, now: number): News | undefined {
      if (!s?.boss || s.over) {
        clear();
        seen = s?.tick;
        return undefined;
      }
      if (s.tick === seen) {
        return undefined;
      }
      // The host's ticks since the last one read, a u16 that wraps: several snapshots may have come.
      const gone = seen === undefined ? 0 : (s.tick - seen) & 0xffff;
      seen = s.tick;
      const { act, t, phase, strikes } = s.boss;
      const body = s.players.find(p => p.id === him);
      const next: Mark[] = [];
      const [told, fell]: [Mark[], Fall[]] = [[], []];
      for (const q of strikes) {
        const i = marks.findIndex(
          m => m.x === q.x && m.z === q.z && m.y === q.y && m.t - gone === q.t,
        );
        const due = now + q.t / TICK_HZ;
        const m = i < 0 ? { x: q.x, y: q.y, z: q.z, t: q.t, at: due } : marks.splice(i, 1)[0];
        m.t = q.t;
        m.at += (due - m.at) * PULL;
        next.push(m);
        if (i < 0) {
          told.push(m);
        }
      }
      for (const m of marks) {
        if (m.t <= gone) {
          const f = {
            x: m.x,
            y: m.y,
            z: m.z,
            at: now,
            n: count++,
            ox: body?.x ?? m.x,
            oz: body?.z ?? m.z,
          };
          falls[f.n % FALLS_MAX] = f;
          fell.push(f);
        }
      }
      marks = next;
      // The shock leaves RISE_SHOCK before the end of his rise, before his leap to the bunker.
      const gate = RISE_SHOCK + (phase === PHASE.BUNKER ? LEAP : 0) + SLACK;
      const off = act === ACT.RISE && t <= gate && rising !== undefined && rising > gate;
      if (off && body) {
        [wave.x, wave.y, wave.z, wave.at] = [body.x, body.y, body.z, now];
      }
      rising = act === ACT.RISE ? t : undefined;
      const left = off && body ? wave : undefined;
      return told.length || fell.length || left ? { told, fell, wave: left } : undefined;
    },
  };
};

/** How far the time of the mark `m` has run at `now`, 0 as it is told to 1 as it falls. */
export const ran = (m: Mark, now: number): number =>
  Math.min(1, Math.max(0, 1 - ((m.at - now) * TICK_HZ) / WARN));
