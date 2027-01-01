// The sounds of the glory kills (the user, 2026-11-17), cued on the ticks of the lock as the
// killer counts them, so they fall with what is drawn (feast.ts): the xeno landing on its prey,
// his cries, its claws, its hiss, its bite and its chewing; an execution's are its move's own (glory/),
// silent without it. After the kill, a few more on the clock. Sfx.ts's own sounds, at other gains and rates. No DOM.
import { EXEC, GLORY_TICKS } from '../../shared/constants/health';
import type { PlayerState } from '../../shared/types';
import { CUT } from '../../shared/types';
import type { Vec3 } from '../mesh';
import type { Sabre } from './sabre/index';
import { SOUND } from './sounds';

/**
 * A cue: the tick of the lock it plays on, the sound, on the killer (0) or the victim (1), its gain
 * and rate, and, to repeat it, every so many ticks up to a last; a victim's cue `voiced` is said in
 * his own voice (its rate times voiceOf()).
 */
export type Cue = [
  tick: number,
  sound: number,
  on: number,
  gain: number,
  rate: number,
  every?: number,
  last?: number,
  voiced?: boolean,
];

/** The xeno's, over GLORY_TICKS: on him at 18, its head back from 46, the bite home at 114. */
export const FEAST_CUES: Cue[] = [
  [18, SOUND.TACKLE, 1, 0.9, 0.8],
  [19, SOUND.PAIN, 1, 1, 1.2, 0, 0, true],
  [30, SOUND.PAIN, 1, 0.8, 1.25, 21, 100, true],
  [24, SOUND.CLAW, 1, 0.45, 0.8, 16, 100],
  [46, SOUND.XENO_HISS, 0, 0.9, 0.85],
  [100, SOUND.SHRIEK, 0, 0.9, 1.3],
  [106, SOUND.TACKLE, 1, 1, 0.5],
  [108, SOUND.CLAW, 1, 0.6, 0.55, 8, 119],
];

/** After the kill: seconds, then as a cue (on the place each stood). */
export const FEAST_AFTER: [number, number, number, number, number][] = [
  [0.5, SOUND.XENO_LAND, 0, 0.8, 1],
  [0.15, SOUND.CLAW, 1, 0.4, 0.5],
  [0.45, SOUND.CLAW, 1, 0.35, 0.55],
  [1.7, SOUND.XENO_HISS, 0, 0.7, 0.7],
];
/** What the move of an execution sounds like (glory/). */
export interface MoveCues {
  cues: readonly Cue[];
  after: readonly (readonly [number, number, number, number, number])[];
}

export interface GloryFx {
  /** Plays what the glory kills of `players` (the own one among them) cue since the last frame. */
  frame(players: PlayerState[]): void;
}

/** One killer in a glory kill as last seen: its lock, whose, and where the two stood. */
interface Kill {
  lock: number;
  exec: boolean;
  victim: number;
  own?: MoveCues;
  /** The marine's sabre, if it is his blade: it goes in and round with its own sounds. */
  sabre?: Sabre;
  at: [Vec3, Vec3];
}

export const createGloryFx = (
  play: (id: number, at: Vec3, gain: number, rate: number) => void,
  voice: (id: number) => number,
  xeno: (id: number) => boolean,
  later: (f: () => void, ms: number) => void = (f, ms) => setTimeout(f, ms),
  /** The move `by` executes `foe` with. */
  moveOf: (by: PlayerState, foe: PlayerState) => MoveCues | undefined = () => undefined,
  /** The sounds of the marine's sabre, if that is a player's blade (gladius/heard.ts). */
  sabre: (p: PlayerState) => Sabre | undefined = () => undefined,
): GloryFx => {
  const kills = new Map<number, Kill>();
  const sound = (k: Kill, [, s, on, gain, rate, , , voiced]: Cue | number[]) => {
    if (k.sabre && s === SOUND.ZAP) {
      k.sabre.flesh(true, k.at[on]);
    } else if (k.sabre && s === SOUND.SHING) {
      k.sabre.cut(CUT.SLASH, false, k.at[on]);
    } else {
      play(s, k.at[on], gain, rate * (voiced ? voice(k.victim) : 1));
    }
  };
  return {
    frame(players) {
      for (const p of players) {
        const foe = players.find(q => q.id === p.foe);
        const was = kills.get(p.id);
        const exec = p.exec === EXEC.KILLER;
        // The killer: the swordsman, or the xeno on one who is not.
        if (p.lock && foe && (exec || (!p.exec && xeno(p.id) && !xeno(foe.id)))) {
          const k: Kill = {
            lock: p.lock,
            exec,
            sabre: exec && p.wield ? sabre(p) : undefined,
            victim: foe.id,
            own: was ? was.own : exec ? moveOf(p, foe) : undefined,
            at: [p, foe].map(q => [q.x, q.y + 1.3, q.z] as Vec3) as [Vec3, Vec3],
          };
          const all = exec ? EXEC.TICKS : GLORY_TICKS;
          // From the tick last seen (none when first seen: what has gone is not played late).
          const [e0, e1] = [all - (was?.lock ?? p.lock), all - p.lock];
          for (const cue of k.own?.cues ?? (exec ? [] : FEAST_CUES)) {
            const [tick, , , , , every, last] = cue;
            for (let t = tick; t <= (every ? last! : tick); t += every || 1) {
              if (e0 < t && t <= e1) {
                sound(k, cue);
              }
            }
          }
          kills.set(p.id, k);
        } else if (was) {
          // The kill (or the lock let go): what follows plays on the clock, where they stood.
          kills.delete(p.id);
          if (was.lock <= 2) {
            for (const [s, ...cue] of was.own?.after ?? (was.exec ? [] : FEAST_AFTER)) {
              later(() => sound(was, [0, ...cue]), s * 1000);
            }
          }
        }
      }
    },
  };
};
