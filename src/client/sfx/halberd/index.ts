// The guards' halberds heard (data.ts), in the caves' chunk (sfx/caves/): each attack told by a cue of its own as it starts,
// its air as it strikes, the blow on him who plays, the halberd fallen from a dead guard's hands. Everything goes by the
// attack's own ticks (shared/halberd/), never by fixed seconds. The guards are only ever the snapshots', never predicted,
// so nothing is replayed. A blow stopped or beaten aside is combat/fend.ts's; one on another, melee/index.ts's.
import { ATTACK, since } from '../../../shared/halberd';
import { ATTACKS } from '../../../shared/halberd/data';
import type { PlayerState } from '../../../shared/types';
import { life } from '../../combat/events';
import { poled } from '../../guards/attack';
import { hearDrops } from '../../guards/drop';
import type { Vec3 } from '../../mesh';
import type { Audio } from '../audio';
import { SOUND } from '../sounds';
import { BLAMED, DB, DROPPED, LATE, LEAD, STRAY, TALL } from './data';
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
  /** Each frame: the own player and the others as drawn. */
  frame(me: PlayerState | undefined, others: readonly PlayerState[]): void;
}

export const createHalberds = (
  audio: Pick<Audio, 'bank' | 'play'>,
  random: () => number = Math.random,
): Halberds => {
  const guards = new Map<number, Heard>();
  /** The own player's id and life at the last frame. */
  let own: [id: number, life: number] | undefined;
  let takes = 0;
  const stray = () => 1 + STRAY * (2 * random() - 1);
  /** One of the two takes of `a`, never the last one's. */
  const take = (a: number) => a + (takes++ % 2);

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
    const at: Vec3 = [p.x, p.y + TALL, p.z];
    const { strike } = ATTACKS[cut];
    const t = since(p);
    const thrust = cut === ATTACK.THRUST;
    let now = was;
    const say = (id: number) => {
      const stop = audio.play(take(id), at, 0, stray());
      if (stop) {
        now!.stops.push(stop);
      }
    };
    if (!now || p.swing > now.swing || cut !== now.cut) {
      now = { swing: p.swing, cut, struck: t > strike, stops: [] };
      guards.set(p.id, now);
      if (t < LATE * strike) {
        say(thrust ? SOUND.HALBERD_WIND_THRUST_A : SOUND.HALBERD_WIND_SWING_A);
      }
    }
    now.swing = p.swing;
    if (!now.struck && t >= strike - (thrust ? LEAD.thrust : LEAD.swing)) {
      now.struck = true;
      say(thrust ? SOUND.HALBERD_THRUST_A : SOUND.HALBERD_SWING_A);
    }
  };

  /** Whether the blow of `p` is what has just wounded `me`. */
  const wounds = (p: PlayerState, me: PlayerState) => {
    if (!poled(p) || !p.swing) {
      return false;
    }
    const { strike, reach } = ATTACKS[p.cut ?? 0];
    const late = since(p) - strike;
    return (
      late >= -BLAMED.before &&
      late <= BLAMED.after &&
      Math.hypot(p.x - me.x, p.z - me.z) < reach + BLAMED.slack
    );
  };

  return {
    ahead: () => HALBERD_SOUNDS.map(id => () => audio.bank(id, halberdSamples(id))),
    frame(me, others) {
      const armed = others.filter(p => p.halberd);
      armed.forEach(hear);
      if (me) {
        const now = life(me);
        if (own?.[0] === me.id && now < own[1] && armed.some(p => wounds(p, me))) {
          // Centred, with his cry (combat/frame/own.ts).
          audio.play(take(SOUND.HALBERD_HIT_A), undefined, DB.own, stray());
        }
        own = [me.id, now];
      }
    },
  };
};
