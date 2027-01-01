// The Dreadnought's fight heard, from the snapshots (docs/DREADNOUGHT.md "Heard"; ../blows/hearing.ts): each
// act once, where it stands; its steps; its missiles at their marks; its beam, whose pitch says how near it is
// to coming round; each hit it takes, by the plate it fell on. In its chunk (../dread-fight.ts), handed each snapshot by cue.ts.
import { ACT, PHASE } from '../../../../shared/boss/data';
import { MISSILES, TURN, WAKE } from '../../../../shared/boss/dread/data';
import { ORDER } from '../../../../shared/boss/wave';
import { toward } from '../../../../shared/bot/geometry';
import { TICK_HZ } from '../../../../shared/constants/core';
import { EXEC } from '../../../../shared/constants/health';
import type { Strike } from '../../../../shared/types';
import { BLOWS } from '../../../boss/beats';
import { hearShell } from '../../../boss/shell/ear';
import { hearStorm } from '../../../boss/storm/ear';
import { LAUNCH, LIMP, ROUND, STRIDES } from '../../../dread/data/pace';
import type { Vec3 } from '../../../mesh';
import { dreadId } from '../../../survival/look';
import type { Audio, Loop } from '../../audio';
import { SOUND } from '../../sounds';
import { createHearing, SLACK } from '../blows/hearing';
import type { Fight, Scene } from '../blows/hearing';
import { createSteps, strideAt } from '../blows/steps';
import { APART, FALLS, HITS, HULL, OTHERS, TURNS, humAt } from './data';
import { DREAD_SOUNDS, dreadSamples } from './render';

/** The sound that tells each act, or is it. */
const SAID: Readonly<Record<number, number>> = {
  [ACT.SPIN]: SOUND.DREAD_SPIN,
  [ACT.SPRAY]: SOUND.DREAD_SPRAY,
  [ACT.MISSILES]: SOUND.DREAD_RACKS,
  [ACT.STOMP_WIND]: SOUND.DREAD_STOMP_WIND,
  [ACT.STOMP]: SOUND.DREAD_STOMP,
  [ACT.VENT]: SOUND.DREAD_VENT,
  [ACT.RAM_WIND]: SOUND.DREAD_HORN,
  [ACT.RAM]: SOUND.DREAD_RAM,
  [ACT.SLAM_WIND]: SOUND.DREAD_RATCHET,
  [ACT.BEAM_WIND]: SOUND.DREAD_CHARGE,
  [ACT.RISE]: SOUND.DREAD_RISE,
};
/** The ticks left in MISSILES as the first leaves its tube. */
const AWAY = MISSILES.ticks - LAUNCH.from * TICK_HZ;
/** The ticks a mark has left as its whistle starts. */
const FALL = FALLS * TICK_HZ;
const ROUND_TURN = 2 * Math.PI;
/** Its acts that keep its feet where they are. */
const HELD: ReadonlySet<number> = new Set([ACT.BEAM, ACT.KNEEL, ACT.BROKEN, ACT.RISE]);

/** How near the beam at `line`, turning the way of `arc`, is to coming to the bearing `to`: 1 there, 0 just past it; two beams, opposite. */
export const nearing = (line: number, arc: number, twin: boolean, to: number): number => {
  const lap = twin ? Math.PI : ROUND_TURN;
  const ahead = (((to - line) * (arc < 0 ? -1 : 1)) % lap) + lap;
  return 1 - (ahead % lap) / lap;
};

export const createFight = (
  audio: Pick<Audio, 'play' | 'bank' | 'loop'>,
  random = Math.random,
  clock = () => performance.now() / 1000,
): Fight => {
  // No other boss's ears are left from a match before.
  hearShell(undefined);
  hearStorm(undefined);
  /** Where its feet are. */
  let feet: Vec3 = [0, 0, 0];
  let core = false;
  let hum: Loop | undefined;
  let humming = false;
  /** Cuts the charge's run short: a wall, or its end, comes before its sound's. */
  let halt: (() => void) | undefined;
  let struck = -Infinity;
  let torn = false;
  let dead = false;

  const steps = createSteps(
    // CORE: a long step onto the good foot, a short one onto the bad.
    (v, foot) => strideAt(STRIDES, v) * (core ? (foot ? 2 - LIMP.long : LIMP.long) : 1),
    foot =>
      audio.play(core && foot ? SOUND.DREAD_LIMP : SOUND.DREAD_STEP, feet, 0, foot ? 0.95 : 1.03),
    TURN * TICK_HZ * ROUND,
  );

  /** The marks: a whistle as each is about to be struck, a blast where one was. */
  const missiles = ({ boss, was }: Scene) => {
    if (!was) {
      return;
    }
    if (boss.act === ACT.MISSILES && was.act === boss.act && was.t > AWAY && boss.t <= AWAY) {
      audio.play(SOUND.DREAD_LAUNCH, [feet[0], feet[1] + HULL + 1, feet[2]]);
    }
    const now = new Map<string, Strike>(boss.strikes.map(s => [`${s.x},${s.z}`, s]));
    for (const s of was.strikes) {
      const left = now.get(`${s.x},${s.z}`)?.t;
      if (left === undefined) {
        // One that goes with time left was called off, not struck.
        if (s.t < FALL / 2) {
          audio.play(SOUND.DREAD_BLAST, [s.x, s.y + 0.5, s.z], 0, 0.94 + 0.12 * random());
        }
      } else if (s.t > FALL && left <= FALL) {
        audio.play(SOUND.DREAD_WHISTLE, [s.x, s.y + 2, s.z], 0, 0.96 + 0.08 * random());
      }
    }
  };

  const beam = ({ boss, players, me, at }: Scene) => {
    const d = boss.dread;
    if (boss.act === ACT.BEAM && d) {
      const ear = players.find(p => p.id === me);
      const far = ear ? Math.hypot(ear.x - at[0], ear.z - at[2]) : 8;
      const near = ear ? nearing(d.line, d.arc, d.twin, toward(at[0], at[2], ear.x, ear.z)) : 0.5;
      hum ??= audio.loop(SOUND.DREAD_HUM);
      hum.set(humAt(far), TURNS[0] + (TURNS[1] - TURNS[0]) * near, at);
      humming = true;
    } else if (humming) {
      hum!.set(0, TURNS[0], at);
      humming = false;
    }
  };

  /** Its fist's ring leaves: the youngest is younger than it was. */
  const rings = ({ boss, was }: Scene) => {
    const age = (b: Scene['was']) => Math.min(...(b?.dread?.rings ?? []).map(r => r.t));
    if (was && age(boss) < age(was)) {
      audio.play(SOUND.DREAD_SLAM, feet);
    }
  };

  const hits = ({ boss, was, me, at }: Scene) => {
    const hit = boss.dread?.hit;
    const now = clock();
    if (hit && was && hit.n !== was.dread?.hit?.n && now - struck >= APART) {
      struck = now;
      const [id, rate] = HITS[hit.plate] ?? HITS[0];
      audio.play(id, at, hit.by === me ? 0 : OTHERS, rate * (0.96 + 0.08 * random()));
    }
  };

  /** Its front torn off, by the execution's last cut or by its rise's shock; its end. */
  const wrecks = ({ boss, was, him, at }: Scene) => {
    const cut = him.exec === EXEC.VICTIM && !!him.lock && EXEC.TICKS - him.lock >= BLOWS.LAST;
    const shaken = boss.act === ACT.RISE && boss.t <= TICK_HZ / 2 + SLACK;
    if (was && !torn && (shaken || (cut && boss.phase === PHASE.FORTRESS))) {
      audio.play(SOUND.DREAD_TEAR, at);
      torn = true;
    }
    torn ||= boss.phase === PHASE.CORE && boss.act !== ACT.RISE;
    if (was && him.down && !dead) {
      audio.play(SOUND.DREAD_DEATH, at);
    }
    dead = !!him.down;
  };

  return createHearing(audio, { ids: DREAD_SOUNDS, samples: dreadSamples }, dreadId, {
    chest: HULL,
    starts: [
      [ACT.ORDER, ORDER, SOUND.DREAD_ORDER],
      [ACT.WAKE, WAKE, SOUND.DREAD_WAKE],
    ],
    shock: true,
    // Against a wall it crashes, and falls in the same noise.
    knee: ({ was }) => (was!.act === ACT.RAM ? SOUND.DREAD_CRASH : SOUND.DREAD_KNEE),
    tell({ boss: { act }, at }) {
      halt?.();
      halt = undefined;
      const id = SAID[act];
      const cut = (id && audio.play(id, at)) || undefined;
      halt = act === ACT.RAM ? cut : undefined;
      return cut;
    },
    each(s) {
      const { boss, him } = s;
      feet = [him.x, him.y, him.z];
      core = boss.phase === PHASE.CORE;
      const v = Math.hypot(him.vx ?? 0, him.vz ?? 0);
      const held = !him.ground || !!him.down || HELD.has(boss.act);
      steps.see(feet, v, him.yaw, held);
      missiles(s);
      beam(s);
      rings(s);
      hits(s);
      wrecks(s);
    },
    end() {
      hum?.set(0, 1, feet);
      halt?.();
      steps.end();
      [humming, halt, torn, dead] = [false, undefined, false, false];
    },
  });
};
