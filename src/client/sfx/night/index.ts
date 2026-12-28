// The night infiltration heard (docs/INFILTRATION.md, lot 5), a chunk loaded on a fort alone
// (play/match.ts): the wind and the far sounds, the guards' steps, what they let out as they doubt,
// raise the alarm and calm down (SneakState), and the silent kill. Numbers in data.ts.
import { EXEC, GLORY_TICKS } from '../../../shared/constants/health';
import { behind } from '../../../shared/infiltration/silent';
import { ALERT } from '../../../shared/infiltration/types';
import type { PlayerState, Snapshot } from '../../../shared/types';
import { BLOW_HEARD } from '../../../shared/weak/data';
import type { Vec3 } from '../../mesh';
import type { WeakTold } from '../../render/scene';
import type { Audio } from '../audio';
import { fadeOf } from '../presence';
import { SOUND } from '../sounds';
import { EVEN, LOOSER, SLACK, STRAY, STRAY_DB, noisy } from './breaks';
import {
  AWAY,
  BETWEEN,
  BREATH_AT,
  BY,
  EASE_DB,
  FAR,
  FEET,
  FIRST,
  GUST,
  HM_AGAIN,
  HM_AT,
  HM_GAP,
  HUSHED,
  LATELY,
  LAY,
  LAY_DB,
  QUIET_AT,
  REACH,
  RUNS,
  SHUT,
  SIREN_AGAIN,
  SIREN_DB,
  SNIFF_DB,
  THROAT,
  TREAD,
} from './data';
import { NIGHT_SOUNDS, nightSamples } from './render';
import type { Veil } from './veil';

export interface NightDeps {
  veil: Pick<Veil, 'over' | 'shut'>;
  /** A guard's voice: the pitch of his throat. */
  voice: (id: number) => number;
  /** Whether a player is a xeno: its glory kill has no Exec. */
  beast: (id: number) => boolean;
  /** The officer's id: he is never taken silently. */
  officer: () => number | undefined;
  /** In [0, 1). */
  random?: () => number;
}

export interface Night {
  /** Each frame, before the kills' sounds: the last snapshot, the own player, the others as drawn, the eye, and now (ms). */
  frame(
    match: Snapshot | undefined,
    me: PlayerState | undefined,
    others: PlayerState[],
    eye: Vec3,
    now: number,
  ): void;
  /** The footfall `n` of `p`, the sound `id` of what is under it, at `at` (foley.ts). */
  step(p: PlayerState, n: number, id: number, at: Vec3): void;
  /**
   * A blow on a weak spot (`kind`, at `at`), or its break (`open`), as the host tells it (ServerText 'weak'). `low`:
   * a window broken by a player who keeps low, or not. The host's word does not say it yet: without it a window is silent. */
  weak(m: WeakTold, low?: boolean): void;
}

/** The sounds of the own blows, heard centred: a silent kill's are left out. */
const BLOWS = new Set<number>([
  SOUND.HIT,
  SOUND.KILL,
  SOUND.HEAD_HIT,
  SOUND.TACKLE,
  SOUND.ZAP,
  SOUND.SWISH,
  SOUND.CLAW,
  SOUND.SHING,
  SOUND.SLICE,
  SOUND.REND,
  SOUND.SEVER,
  SOUND.HUNTER_BLADE_HIT,
  SOUND.HUNTER_BLADE_SWISH,
]);
const isBlow = (id: number) =>
  BLOWS.has(id) || (id >= SOUND.KATANA_THRUST_A && id <= SOUND.KATANA_GUARD);

const mouth = (p: PlayerState): Vec3 => [p.x, p.y + 1.6, p.z];
/** Metres a placed sound is at its level within (audio.ts NEAR). */
const NEAR = 2;

export const createNight = (
  audio: Pick<Audio, 'bank' | 'play' | 'loop'>,
  { veil, voice, beast, officer, random = Math.random }: NightDeps,
): Night => {
  for (const id of NIGHT_SOUNDS) {
    audio.bank(id, nightSamples(id));
  }
  const wind = audio.loop(SOUND.NIGHT_WIND);
  let ear: Vec3 = [0, 0, 0];
  let due: number | undefined;
  let last = -1;
  /** How the guards stood, when the calm last came back. */
  let alert: number = ALERT.CALM;
  let calmed = -Infinity;
  /** The guards who have let their doubt out: how far (1 a breath, 2 "hm?"), and when each last said "hm?". */
  const told = new Map<number, number>();
  const hms = new Map<number, number>();
  let spoke = -Infinity;
  /** The guards the player may take silently, and when he last could. */
  const open = new Map<number, number>();
  /** The silent kill: its guard, how many ticks its lock had left, when it was over, and whether he is laid down. */
  let kill:
    | { id: number; at: Vec3; me: Vec3; lock: number; end?: number; laid?: boolean }
    | undefined;
  /** The lock under way was looked at already. */
  let locked = false;

  /** Plays `id` at `at` as heard by distance along `heard`. */
  const near = (
    id: number,
    at: Vec3,
    heard: readonly (readonly [number, number])[],
    db = 0,
    rate = 1,
  ) => {
    const d = Math.hypot(at[0] - ear[0], at[1] - ear[1], at[2] - ear[2]);
    const level = fadeOf(heard, d, NEAR);
    if (level > -Infinity) {
      audio.play(id, at, db + level, rate);
    }
  };

  /** The blows each weak spot has taken, by its number. */
  const blows = new Map<number, number>();
  /** What a blow heard `reach` metres off sounds like, the `n`th on it. */
  const crash = (id: number, at: Vec3, reach: number, n = 0, db = 0) => {
    const [a, b] = [2 * random() - 1, 2 * random() - 1];
    audio.play(
      id,
      at,
      noisy(reach) + EVEN[id] + db + STRAY_DB * a,
      (1 - SLACK * n) * (1 + STRAY * b),
    );
  };

  const weather = (t: number, still: boolean) => {
    const [a, b, c] = GUST.periods.map((s, i) => Math.sin((2 * Math.PI * t) / s + 2 * i));
    const k = 0.5 + 0.5 * a * b + 0.25 * c * (1 - Math.abs(a * b));
    wind.set(
      GUST.level * (GUST.low + (GUST.high - GUST.low) * Math.min(Math.max(k, 0), 1)),
      1 + GUST.rate * b,
    );
    due ??= t + FIRST[0] + FIRST[1] * random();
    if (t < due) {
      return;
    }
    due = t + BETWEEN[0] + BETWEEN[1] * random();
    // Nothing far off over an alarm: it would cover the steps that come.
    if (still) {
      // Never the last one again.
      last =
        last < 0
          ? Math.floor(random() * FAR.length)
          : (last + 1 + Math.floor(random() * (FAR.length - 1))) % FAR.length;
      const [id, db] = FAR[last];
      const [way, r] = [2 * Math.PI * random(), AWAY.near + AWAY.span * random()];
      audio.play(
        id,
        [ear[0] + r * Math.sin(way), ear[1] + AWAY.up, ear[2] + r * Math.cos(way)],
        db,
        1 + AWAY.stray * (2 * random() - 1),
      );
    }
  };

  const guards = (m: Snapshot, others: PlayerState[], t: number) => {
    const s = m.sneak!;
    if (s.alert === ALERT.ALARM && alert !== ALERT.ALARM) {
      if (t - calmed > SIREN_AGAIN) {
        audio.play(SOUND.NIGHT_SIREN, undefined, SIREN_DB);
      }
    } else if (alert === ALERT.ALARM && s.alert !== ALERT.ALARM) {
      audio.play(SOUND.NIGHT_EASE, undefined, EASE_DB);
      calmed = t;
      told.clear();
    }
    alert = s.alert;
    if (s.doubt < QUIET_AT) {
      told.clear();
    }
    const p = s.by < 0 || alert === ALERT.ALARM ? undefined : others.find(o => o.id === s.by);
    if (!p || p.down || p.lock || t - spoke < HM_GAP) {
      return;
    }
    const was = told.get(p.id) ?? 0;
    if (s.doubt >= HM_AT && was < 2) {
      told.set(p.id, 2);
      if (t - (hms.get(p.id) ?? -Infinity) > HM_AGAIN) {
        near(SOUND.NIGHT_HM, mouth(p), THROAT, 0, voice(p.id));
        hms.set(p.id, (spoke = t));
      }
    } else if (s.doubt >= BREATH_AT && !was) {
      told.set(p.id, 1);
      near(SOUND.NIGHT_SNIFF, mouth(p), THROAT, SNIFF_DB, voice(p.id));
      spoke = t;
    }
  };

  const killing = (m: Snapshot, me: PlayerState | undefined, others: PlayerState[], t: number) => {
    const lock = me?.lock ?? 0;
    if (me && !lock) {
      for (const p of others) {
        if (
          !p.down &&
          p.id !== officer() &&
          !(m.sneak!.aware & (1 << p.id)) &&
          Math.hypot(p.x - me.x, p.y - me.y, p.z - me.z) < REACH &&
          behind(me, p)
        ) {
          open.set(p.id, t);
        }
      }
    }
    const foe = lock ? others.find(p => p.id === me!.foe) : undefined;
    const mine = me && (me.exec === EXEC.KILLER || (!me.exec && beast(me.id)));
    if (foe && mine && !locked && t - (open.get(foe.id) ?? -Infinity) < LATELY) {
      kill = { id: foe.id, at: mouth(foe), me: mouth(me), lock: Infinity };
    }
    locked = !!foe;
    if (!kill) {
      return;
    }
    if (foe?.id === kill.id && kill.end === undefined) {
      const all = me!.exec ? EXEC.TICKS : GLORY_TICKS;
      const [was, is] = [1 - kill.lock / all, 1 - lock / all];
      [kill.at, kill.me, kill.lock] = [mouth(foe), mouth(me!), lock];
      for (const [k, id, on, db, rate] of HUSHED) {
        if (was < k && k <= is) {
          audio.play(
            id,
            on ? kill.at : kill.me,
            db,
            rate * (id === SOUND.NIGHT_STIFLE ? voice(foe.id) : 1),
          );
        }
      }
      return;
    }
    kill.end ??= t;
    // Let go before its end, nobody is laid down.
    if (!kill.laid && t - kill.end >= LAY && kill.lock <= 3) {
      kill.laid = true;
      audio.play(SOUND.NIGHT_LAID, [kill.at[0], kill.at[1] - 1.4, kill.at[2]], LAY_DB);
    }
    if (t - kill.end >= SHUT) {
      kill = undefined;
    }
  };

  veil.shut = (id, at) =>
    !!kill &&
    (at ? [kill.at, kill.me].some(p => Math.hypot(at[0] - p[0], at[2] - p[2]) < BY) : isBlow(id));

  return {
    frame(m, me, others, eye, now) {
      const t = now / 1000;
      ear = eye;
      if (!m?.sneak) {
        return;
      }
      veil.over = !!m.over;
      weather(t, !m.over && m.sneak.alert !== ALERT.ALARM);
      if (m.over) {
        alert = ALERT.CALM;
        kill = undefined;
        told.clear();
        return;
      }
      killing(m, me, others, t);
      guards(m, others, t);
    },
    weak({ k, kind, at, open: broken }, low) {
      const n = blows.get(k) ?? 0;
      blows.set(k, broken ? 0 : n + 1);
      const [quiet, loud] = BLOW_HEARD[kind];
      if (kind === 'wall') {
        crash(SOUND.NIGHT_BLOW, at, loud, n);
        if (broken) {
          crash(SOUND.NIGHT_FALL, at, loud);
        } else {
          crash(SOUND.NIGHT_CRUMBS, at, loud, n, LOOSER[Math.min(n, LOOSER.length - 1)]);
        }
      } else if (kind === 'grate') {
        crash(SOUND.NIGHT_CLANK, at, loud, n);
        if (broken) {
          crash(SOUND.NIGHT_BARS, at, loud);
        }
      } else if (low !== undefined) {
        crash(low ? SOUND.NIGHT_CRACK : SOUND.NIGHT_SHATTER, at, low ? quiet : loud);
      }
    },
    step(p, n, id, at) {
      const run = Math.hypot(p.vx, p.vz) >= RUNS;
      const { heard, rate } = run ? TREAD.run : TREAD.walk;
      const r = rate * (1 + (n & 1 ? FEET : -FEET));
      near(id, at, heard, 0, r);
      if (run) {
        near(SOUND.NIGHT_GEAR, [at[0], at[1] + 1, at[2]], heard, TREAD.run.gear, r);
      }
    },
  };
};
