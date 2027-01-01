// The Jarl's fight heard, from the snapshots (docs/JARL.md "Heard"; ../blows/hearing.ts): each act once,
// where he stands; his steps as far as he walks; his axe in flight, sent back, caught; the red he
// holds; his cuts, and what they feed. In his chunk (../jarl-fight.ts), handed each snapshot by cue.ts.
import { ACT, PHASE } from '../../../../shared/boss/data';
import { FLURRY, REST_AFTER, ROAR } from '../../../../shared/boss/jarl/data';
import type { Axe } from '../../../../shared/types';
import { hearIntro } from '../../../boss/intro/ear';
import { hearShell } from '../../../boss/shell/ear';
import { hearStorm } from '../../../boss/storm/ear';
import type { Vec3 } from '../../../mesh';
import { jarlId } from '../../../survival/look';
import type { Audio, Loop } from '../../audio';
import { SOUND } from '../../sounds';
import { createHearing, SLACK } from '../blows/hearing';
import type { Body, Fight, Scene } from '../blows/hearing';
import { createSteps, strideAt } from '../blows/steps';
import { STRIDES } from '../../../jarl/data/pace';
import { life } from '../../../combat/events';
import { CAUGHT, CUTS, FLIGHT, REACH, flightAt } from './data';
import { createFilm } from './film';
import type { Places } from './film';
import { ROUND } from './film.data';
import { JARL_SOUNDS, jarlSamples } from './render';

/** The sound that tells each act, or is it. */
const SAID: Readonly<Record<number, number>> = {
  [ACT.SWEEP_WIND]: SOUND.JARL_SWEEP_WIND,
  [ACT.SWEEP]: SOUND.JARL_SWEEP,
  [ACT.THROW_WIND]: SOUND.JARL_THROW_WIND,
  [ACT.LEAP_WIND]: SOUND.JARL_LEAP_WIND,
  [ACT.GRAB_WIND]: SOUND.JARL_GRAB_WIND,
  [ACT.HOLD]: SOUND.JARL_GRIP,
  [ACT.HOWL_WIND]: SOUND.JARL_HOWL_WIND,
  [ACT.HOWL]: SOUND.JARL_HOWL,
  [ACT.RISE]: SOUND.JARL_BREAK,
};

const spot = ({ x, y, z }: { x: number; y: number; z: number }): Vec3 => [x, y, z];
const apart = (a: Vec3, b: Vec3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** What is left of a player's life, nothing of one down. */
const lifeOf = (p: Body): number =>
  p.hp === undefined || p.down ? 0 : life({ hp: p.hp, armor: p.armor });
/** Metres from his chest a red wounded in the sweep was in its way; from the axe's middle in flight, between two snapshots. */
const BITES = { swung: 5, thrown: 2.5 };

/** The cut of the flurry he is telling with `t` ticks left, 0 to 3. */
const cutAt = (t: number): number => FLURRY.cuts - Math.max(1, Math.ceil(t / FLURRY.every));

export const createFight = (
  audio: Pick<Audio, 'play' | 'bank' | 'loop' | 'listen'>,
  clock = () => performance.now() / 1000,
): Fight => {
  // No other boss's ears are left from a match before.
  hearShell(undefined);
  hearStorm(undefined);
  /** Where his feet are. */
  let feet: Vec3 = [0, 0, 0];
  let spin: Loop | undefined;
  /** Where the axe left his hand. */
  let from: Vec3 = [0, 0, 0];
  let axe: Axe | undefined;
  /** Cuts the flurry's tell short, which no act tells. */
  let unsaid: (() => void) | undefined;
  /** Where he and his guards were last. */
  let places: Places | undefined;
  const film = createFilm(audio, clock, () => places);
  hearIntro(film.told);

  /** The axe's flight no longer heard. */
  const down = () => {
    if (axe) {
      spin?.set(0, 1, spot(axe));
      axe = undefined;
    }
  };
  /** The claws open for the cut `k`. */
  const ready = (k: number, at: Vec3) => {
    unsaid = audio.play(SOUND.JARL_CUT_WIND, at, 0, CUTS[k]) ?? undefined;
    return unsaid;
  };

  const steps = createSteps(
    v => strideAt(STRIDES, v) / 2,
    foot => audio.play(SOUND.JARL_STEP, feet, 0, foot ? 0.94 : 1.05),
  );

  const flight = ({ boss, at, players, me }: Scene) => {
    const now = boss.jarl?.axe;
    if (now) {
      if (!axe) {
        from = at;
        audio.play(SOUND.JARL_HURL, at);
      }
      if (now.back && !axe?.back && apart(spot(now), from) < REACH) {
        audio.play(SOUND.JARL_CLANG, spot(now));
      }
      const ear = players.find(p => p.id === me);
      const d = ear ? apart(spot(now), [ear.x, ear.y + 1.6, ear.z]) : 8;
      spin ??= audio.loop(SOUND.JARL_AXE);
      spin.set(flightAt(d), FLIGHT[+now.back], spot(now));
      axe = now;
    } else if (axe) {
      if (boss.act !== ACT.BROKEN && boss.act !== ACT.RISE && apart(spot(axe), at) < CAUGHT) {
        audio.play(SOUND.JARL_CATCH, at);
      }
      down();
    }
  };

  /** The red let go since `was`: thrown, or on his feet. */
  const grip = ({ boss, was, players }: Scene) => {
    const held = was?.jarl?.held;
    const red = held && !boss.jarl?.held ? players.find(p => p.id === held.id) : undefined;
    if (red && !red.down) {
      audio.play(red.stun ? SOUND.JARL_FLING : SOUND.JARL_FREE, [red.x, red.y + 1, red.z]);
    }
  };

  /** His axe in a red: his life drops as it goes by him, swung or thrown. */
  const bites = ({ boss, was, him, at, players }: Scene) => {
    const flies = boss.jarl?.axe ?? was?.jarl?.axe;
    if (!was || (boss.act !== ACT.SWEEP && !flies)) {
      return;
    }
    for (const p of players) {
      const now = lifeOf(p);
      const from: Vec3 = [p.x, p.y + 1, p.z];
      const near = flies ? apart(from, spot(flies)) < BITES.thrown : apart(from, at) < BITES.swung;
      if (p.id !== him.id && now < (lives.get(p.id) ?? now) && near) {
        audio.play(SOUND.JARL_HIT, from);
      }
    }
  };
  /** The lives of all at the last snapshot. */
  const lives = new Map<number, number>();

  const claws = ({ boss, was, at }: Scene) => {
    if (was?.act === ACT.FLURRY) {
      const k = cutAt(was.t);
      // The last cut falls as the act ends; a knee or a stun takes it from him.
      const ended = boss.act !== ACT.FLURRY;
      if (ended ? boss.act === ACT.REST : cutAt(boss.t) > k) {
        audio.play(SOUND.JARL_CUT, at, 0, CUTS[k]);
        if (!ended) {
          ready(cutAt(boss.t), at);
        }
      } else if (ended) {
        unsaid?.();
      }
    }
    // The same phase: his next one starts from none.
    if (was && was.phase === boss.phase && (boss.jarl?.fed ?? 0) > (was.jarl?.fed ?? 0)) {
      audio.play(SOUND.JARL_FEED, at);
    }
  };

  return createHearing(audio, { ids: JARL_SOUNDS, samples: jarlSamples }, jarlId, {
    starts: [[ACT.ROAR, ROAR, SOUND.JARL_ROAR]],
    shock: true,
    tell({ boss: { act, t, phase, jarl }, was, at }) {
      if (was!.act === ACT.LEAP && act !== ACT.KNEEL && act !== ACT.BROKEN) {
        audio.play(SOUND.JARL_LAND, at, 0, phase === PHASE.RAGE ? 1.12 : 1);
      }
      if (act === ACT.FLURRY) {
        return ready(0, at);
      }
      if (act === ACT.REST) {
        // The long ones alone: he struck at nobody, and is open.
        return t > REST_AFTER + SLACK ? (audio.play(SOUND.JARL_PANT, at) ?? undefined) : undefined;
      }
      const id = act === ACT.LEAP_WIND && phase === PHASE.RAGE ? SOUND.JARL_POUNCE : SAID[act];
      // The second sweep comes the other way, a little higher.
      const cut = id && audio.play(id, at, 0, jarl?.back ? 1.12 : 1);
      return cut || undefined;
    },
    each(s) {
      const { boss, him, at, players } = s;
      feet = spot(him);
      places = {
        him: at,
        guards: players
          .filter(p => p.id !== him.id && apart(spot(p), feet) < ROUND)
          .map(p => [p.x, p.y + 1.6, p.z]),
      };
      film.see();
      const v = Math.hypot(him.vx ?? 0, him.vz ?? 0);
      steps.see(feet, v, 0, !him.ground || boss.act === ACT.LEAP);
      flight(s);
      grip(s);
      claws(s);
      bites(s);
      players.forEach(p => lives.set(p.id, lifeOf(p)));
    },
    end() {
      down();
      steps.end();
      film.end();
      lives.clear();
    },
  });
};
