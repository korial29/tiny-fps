// What the client knows of its own deeds, turned into XP (the user, 2026-12-16): a frag message
// from the own player, a flag he carried home, a flag he sent home, a wave held, the match's end.
// The wire carries states, not events, so a capture and a return are read off two snapshots
// (play/beats.ts). No DOM.
import { ALERT } from '../../shared/infiltration/types';
import type { BossKind } from '../../shared/boss/kinds';
import type { Beat } from '../play/beats';
import { winnerOf } from '../../shared/protocol/text';
import type { ServerText } from '../../shared/protocol/text';
import { FLAG } from '../../shared/types';
import type { GameMode } from '../../shared/mode';
import type { Snapshot } from '../../shared/types';
import { standing } from './store';
import type { Standing } from './store';
import { beaten } from '../../shared/boss/names';
import { DEEDS } from './run';
import type { Deed, Outcome, Run } from './run';
import { STAR_NAMES, starsOf } from './stars';
import type { StarMode, Stars } from './stars';
import type { LiveProfile } from './store';

/** Within this many metres of a dropped flag, the own player is taken for the one who sent it home. */
export const RETURN_REACH = 4;

/** The match's XP as the end screen lists it: a line a deed that earned or cost something, the total and the bar. */
export interface XpSummary {
  /** `label` replaces the deed's fixed name (a star's, by mode). */
  lines: { deed: Deed; times: number; xp: number; label?: string }[];
  /** The stars of the match, earned or not, with their names. */
  stars: { on: boolean; name: string }[];
  total: number;
  /** Where the profile stood before the match and stands now: the bar's two ends. */
  before: Standing;
  after: Standing;
}

type End = Extract<ServerText, { t: 'end' }>;
type Frag = Extract<ServerText, { t: 'frag' }>;

/** How the match ended for the own player: deathmatch by the ids at the top, survival by holding out, flags by the score. */
export const outcomeOf = (m: End, you: { id: number; team: number }): Outcome => {
  if (m.top) {
    return !m.top.includes(you.id) ? 'loss' : m.top.length > 1 ? 'draw' : 'win';
  }
  if (m.lost !== undefined) {
    return m.lost ? 'loss' : 'win';
  }
  const win = winnerOf(m);
  return win < 0 ? 'draw' : win == you.team ? 'win' : 'loss';
};

export const createXpEvents = (run: Run, profile: LiveProfile) => {
  let wave = 0;
  let before = standing(profile.xp());
  /** The own falls, and the clock (seconds to the end) at the match's first snapshot and its latest. */
  let deaths = 0;
  let down = false;
  /** The times the own player downed the officer (assassination), from the kill feed. */
  let officerDowns = 0;
  /** An infiltration's snapshots carry its guards' state: the alarms raised, and whether one is on. */
  let infiltration = false;
  let alarms = 0;
  let alarmed = false;
  /** The insurgent city's snapshots carry its relays' state (docs/UPRISING.md). */
  let uprising = false;
  let [first, last]: (number | undefined)[] = [];
  return {
    /** The profile's rank now, for the host's roster (sent on the end screen). */
    rank: () => profile.rank(),
    /** A frag message: the own player's frag on an enemy is worth XP. */
    frag(
      m: Frag,
      you: { id: number; team: number },
      teamOf: (id: number) => number | undefined,
      nemesisOf?: (id: number) => boolean,
      officer?: number,
    ) {
      if (m.by === you.id && m.who !== you.id && teamOf(m.who) !== you.team) {
        officerDowns += m.who === officer ? 1 : 0;
        run.deed('frag');
        if (nemesisOf?.(m.who)) {
          run.deed('nemesis');
        }
      }
    },
    /**
     * A beat of snapshot `prev` to `cur`: a capture while the own player carried the other team's
     * flag, a return while he stood by the dropped flag of his own team.
     */
    beat(beat: Beat, prev: Snapshot | undefined, cur: Snapshot, you: { id: number; team: number }) {
      if (beat.kind == 'start') {
        run.reset();
        before = standing(profile.xp());
        wave = 0;
        [deaths, officerDowns, down, first, last] = [0, 0, false, undefined, undefined];
        [infiltration, alarms, alarmed, uprising] = [false, 0, false, false];
      } else if (beat.kind == 'capture' && beat.team === you.team) {
        const carried = prev?.flags[1 - beat.team];
        if (carried?.state === FLAG.CARRIED && carried.by === you.id) {
          run.deed('capture');
        }
      } else if (beat.kind == 'return' && beat.flag === you.team) {
        const flag = prev?.flags[beat.flag];
        const me = cur.players.find(p => p.id === you.id);
        if (
          flag?.state === FLAG.DROPPED &&
          me &&
          Math.hypot(me.x - flag.x, me.z - flag.z) <= RETURN_REACH
        ) {
          run.deed('return');
        }
      }
    },
    /** Each snapshot: the own falls, the match's clock and the alarms, for the second and third stars. */
    snap(cur: Snapshot, you: { id: number }) {
      if (cur.over) {
        return;
      }
      first ??= cur.clock;
      last = cur.clock;
      uprising ||= !!cur.revolt;
      if (cur.sneak) {
        infiltration = true;
        const on = cur.sneak.alert === ALERT.ALARM;
        alarms += on && !alarmed ? 1 : 0;
        alarmed = on;
      }
      const me = cur.players.find(p => p.id === you.id);
      if (me) {
        const now = me.down > 0;
        deaths += now && !down ? 1 : 0;
        down = now;
      }
    },
    /** The roster's wave: each one past is a wave held. */
    wave(n: number) {
      if (n > wave && wave >= 1) {
        run.deed('wave', n - wave);
      }
      wave = n;
    },
    /** The host's end message: settles the match and returns what the end screen shows. */
    /**
     * `played`: the room's mode (the roster's), which decides the stars' rules where the end message
     * cannot; `chief`, who was fought in mode 'boss'.
     */
    end(m: End, you: { id: number; team: number }, played?: GameMode, chief?: BossKind): XpSummary {
      if (m.lost === false) {
        // Survival held to the end: the last wave counts too.
        run.deed('wave');
      }
      const mode: StarMode = m.top
        ? 'deathmatch'
        : m.lost !== undefined
          ? 'survival'
          : played === 'boss' && chief && chief !== 'dictator'
            ? chief
            : played === 'assassination' && infiltration
              ? 'infiltration'
              : played === 'assassination' && uprising
                ? 'uprising'
                : played === 'assassination' || played === 'escort' || played === 'boss'
                  ? played
                  : 'ctf';
      const outcome = outcomeOf(m, you);
      run.end(
        outcome,
        m.players.find(p => p.id === you.id),
      );
      // The Dictator beaten: the conquest's last and richest win (XP.DICTATOR). A capital's boss
      // is named too (`chief`).
      const boss = played === 'boss' && !m.top && m.lost === undefined ? mode : undefined;
      if (boss && outcome == 'win') {
        run.deed(boss === 'boss' ? 'dictator' : 'chief');
      }
      const earned: Stars = starsOf({
        mode,
        outcome,
        elapsed: first !== undefined && last !== undefined ? first - last : undefined,
        limit: first,
        caps: m.players.find(p => p.id === you.id)?.caps ?? 0,
        officerDowns,
        alarms,
        // Escort's end message carries the VIP's downs as blue's score (ctf.ts).
        vipDowns: m.score[1],
        deaths,
      });
      const names = STAR_NAMES[mode];
      earned.forEach((on, i) => on && run.deed(`star${i + 1}` as Deed));
      return {
        lines: DEEDS.filter(d => run.count(d)).map(deed => ({
          deed,
          times: run.count(deed),
          xp: run.xp(deed),
          ...(deed.startsWith('star') ? { label: `★ ${names[+deed.slice(4) - 1]}` } : {}),
          ...(deed === 'chief' ? { label: beaten(chief!) } : {}),
        })),
        stars: earned.map((on, i) => ({ on, name: names[i] })),
        total: run.total(),
        before,
        after: standing(profile.xp()),
      };
    },
  };
};

export type XpEvents = ReturnType<typeof createXpEvents>;
