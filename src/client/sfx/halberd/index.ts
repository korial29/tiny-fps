// The guards' halberds heard (data.ts), in the caves' chunk (sfx/caves/): one hum for all those near him, each attack told by a
// cue of its own as it starts, its discharge as it strikes, the blow on him who plays, the halberd going out and falling as a guard dies. Everything goes by the
// attack's own ticks (shared/halberd/), never by fixed seconds. The guards are only ever the snapshots', never predicted,
// so nothing is replayed. A blow stopped or beaten aside is combat/fend.ts's; one on another, melee/index.ts's.
import { ATTACK, since } from '../../../shared/halberd';
import { ATTACKS } from '../../../shared/halberd/data';
import type { PlayerState } from '../../../shared/types';
import { life } from '../../combat/events';
import { poled } from '../../guards/attack';
import { hearDrops } from '../../guards/drop';
import type { Vec3 } from '../../mesh';
import { GRUNTS_SPRITE } from '../../voice/guard/grunts';
import type { Audio, Loop } from '../audio';
import { SOUND } from '../sounds';
import { createChief } from './chief';
import { CHIEF_SOUNDS, chiefSamples } from './chief/render';
import { BLAMED, DB, DROPPED, LATE, LEAD, NEAR, SPAN, STRAY, TALL } from './data';
import { HALBERD_SOUNDS, halberdSamples } from './render';

/** What is remembered of a guard's attack: its ticks left, which, whether its air was heard, what cuts its sounds short. */
interface Heard {
  swing: number;
  cut: number;
  struck: boolean;
  stops: (() => void)[];
}

export interface Halberds {
  /** What is made as the match loads, a piece a step. */
  ahead(): (() => void)[];
  /** Each frame: the own player and the others as drawn, from `eye`; `quiet` while a scene plays, where they are not to be heard. */
  frame(
    me: PlayerState | undefined,
    others: readonly PlayerState[],
    eye: Vec3,
    quiet?: boolean,
  ): void;
}

export const createHalberds = (
  audio: Pick<Audio, 'bank' | 'play' | 'loop' | 'line' | 'load'>,
  random: () => number = Math.random,
): Halberds => {
  const guards = new Map<number, Heard>();
  /** The own player's id and life at the last frame. */
  let own: [id: number, life: number] | undefined;
  let takes = 0;
  const chief = createChief(audio, random);
  /** The guards whose halberd was alight at the last frame, and the hum they share. */
  const lit = new Set<number>();
  let hum: Loop | undefined;
  /** The blows that have wounded him and are still to be seen: by which attack of whom. */
  const landing = new Map<number, number>();
  const stray = () => 1 + STRAY * (2 * random() - 1);
  /** One of the two takes of `a`, never the last one's. */
  const take = (a: number) => a + (takes++ % 2);
  const chestOf = (p: PlayerState): Vec3 => [p.x, p.y + TALL, p.z];

  hearDrops((at, end, speed, nth) => {
    if (speed < DROPPED.least || nth >= DROPPED.knocks) {
      return;
    }
    const db = 20 * Math.log10(Math.min(1, speed / DROPPED.whole));
    audio.play(end ? SOUND.HALBERD_FALL : SOUND.HALBERD_BUTT, at, db, stray());
  });

  const hear = (p: PlayerState) => {
    const was = guards.get(p.id);
    const cut = p.cut ?? 0;
    if (!poled(p) || !p.swing) {
      // Broken off, by a parry or his death, it is heard no further.
      if (was && was.swing > ATTACKS[was.cut].ticks - ATTACKS[was.cut].strike) {
        was.stops.forEach(stop => stop());
      }
      guards.delete(p.id);
      return;
    }
    const at = chestOf(p);
    const { strike } = ATTACKS[cut];
    const t = since(p);
    const thrust = cut === ATTACK.THRUST;
    let now = was;
    const say = (id: number, from = at, rate = stray()) => {
      const stop = audio.play(id, from, 0, rate);
      if (stop) {
        now!.stops.push(stop);
      }
    };
    if (!now || p.swing > now.swing || cut !== now.cut) {
      now = { swing: p.swing, cut, struck: t > strike, stops: [] };
      guards.set(p.id, now);
      if (t < LATE * strike) {
        say(take(thrust ? SOUND.HALBERD_WIND_THRUST_A : SOUND.HALBERD_WIND_SWING_A));
      }
    }
    now.swing = p.swing;
    if (!now.struck && t >= strike - (thrust ? LEAD.thrust : LEAD.swing)) {
      now.struck = true;
      if (thrust) {
        say(take(SOUND.HALBERD_THRUST_A));
        return;
      }
      // From his right to his left, as its blade goes: the two halves of one sweep.
      const [x, z] = [SPAN * Math.cos(p.yaw), -SPAN * Math.sin(p.yaw)];
      const rate = stray();
      say(SOUND.HALBERD_SWING_A, [at[0] + x, at[1], at[2] + z], rate);
      say(SOUND.HALBERD_SWING_B, [at[0] - x, at[1], at[2] - z], rate);
    }
  };

  /** How far from its strike as drawn the attack of `p` is if it can be what has just wounded `me`, ticks; else nothing. */
  const blame = (p: PlayerState, me: PlayerState): number | undefined => {
    if (!poled(p) || !p.swing || landing.has(p.id)) {
      return undefined;
    }
    const { strike, reach } = ATTACKS[p.cut ?? 0];
    const late = since(p) - strike;
    return late >= -BLAMED.before &&
      late <= BLAMED.after &&
      Math.hypot(p.x - me.x, p.z - me.z) < reach + BLAMED.slack
      ? Math.abs(late)
      : undefined;
  };

  /** The blows on him, each as its blade is seen to come home, or at once when it never will. */
  const land = (armed: readonly PlayerState[]) => {
    for (const [id, cut] of landing) {
      const p = armed.find(o => o.id === id);
      if (!p || !poled(p) || !p.swing || p.cut !== cut || since(p) >= ATTACKS[cut].strike) {
        landing.delete(id);
        // Centred, as his cry is (combat/frame/own.ts).
        audio.play(take(SOUND.HALBERD_HIT_A), undefined, DB.own, stray());
      }
    }
  };

  /** One hum for all, from between those near him. */
  const hums = (armed: readonly PlayerState[], eye: Vec3) => {
    let [sum, most] = [0, 0];
    const at: Vec3 = [0, 0, 0];
    for (const p of armed) {
      const from = chestOf(p);
      const d = Math.hypot(from[0] - eye[0], from[1] - eye[1], from[2] - eye[2]);
      const near = Math.min(1, (NEAR.far - d) / (NEAR.far - NEAR.near));
      if (near > 0 && poled(p)) {
        // The nearest hides the others, and none jumps from side to side as another comes nearer.
        const share = near * near;
        sum += share;
        most = Math.max(most, near);
        from.forEach((v, i) => (at[i] += v * share));
      }
    }
    if (sum) {
      hum ??= audio.loop(SOUND.HALBERD_HUM);
      hum.set(NEAR.level * most, 1, [at[0] / sum, at[1] / sum, at[2] / sum]);
    } else {
      hum?.set(0, 1);
    }
  };

  /** Each halberd that goes out as its guard falls. */
  const goesOut = (p: PlayerState, quiet: boolean) => {
    if (poled(p)) {
      lit.add(p.id);
    } else if (p.down && lit.delete(p.id) && !quiet) {
      audio.play(SOUND.HALBERD_OFF, chestOf(p), 0, stray());
    }
  };

  return {
    ahead: () => [
      () => void audio.load(GRUNTS_SPRITE),
      ...HALBERD_SOUNDS.map(id => () => audio.bank(id, halberdSamples(id))),
      ...CHIEF_SOUNDS.map(id => () => audio.bank(id, chiefSamples(id))),
    ],
    frame(me, others, eye, quiet = false) {
      const armed = others.filter(p => p.halberd);
      armed.forEach(p => goesOut(p, quiet));
      hums(quiet ? [] : armed, eye);
      if (!quiet) {
        armed.forEach(hear);
      }
      chief({ me, others: armed, eye, quiet });
      if (me) {
        const now = life(me);
        if (own?.[0] === me.id && now < own[1]) {
          const [by] = armed
            .flatMap(p => {
              const off = blame(p, me);
              return off === undefined ? [] : [{ p, off }];
            })
            .sort((a, b) => a.off - b.off);
          if (by) {
            landing.set(by.p.id, by.p.cut ?? 0);
          }
        }
        own = [me.id, now];
      }
      land(armed);
    },
  };
};
