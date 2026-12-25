// Who the Dictator is (survival/look.ts bossId(), from the roster) and his fight's phase (from each
// snapshot, play/net.ts): what his model (dictator/) needs to dress him and to seat him on his
// throne. Outside his fight no one is.
import { ACT, PHASE } from '../../shared/boss/data';
import { bornAt, wayOf } from '../../shared/boss/orbs';
import type { Burst } from '../../shared/types';
import { bossId } from '../survival/look';

let phase = 0;
let act: number = ACT.FIGHT;
let left = 0;

/** His fight's phase as the last snapshot told it (PHASE), 0 with none. */
export const setPhase = (n: number): void => {
  phase = n;
};

/** What he is doing as the last snapshot told it (ACT), and the ticks left in it. */
export const setAct = (a: number, t: number): void => {
  [act, left] = [a, t];
};

/** The bolts told on the floor and those that fell, by volleys (boss/storm/): one count each, on through the match. */
const volleys = [0, 0];

/** A volley told and another fallen, or one of the two, as the storm's drawing reads them. */
export const volley = (told: boolean, fell: boolean): void => {
  volleys[0] += +told;
  volleys[1] += +fell;
};

/** How many volleys were told and how many fell so far: he calls one, and jerks as the other leaves him. */
export const volleysOf = (): readonly number[] => volleys;

/** A burst of his shell as he throws it: its name, how many came before it, its kind (BURST), its yaw, the way it curls, and the ticks since it was told, as last read. */
export interface Throw {
  id: number;
  n: number;
  kind: number;
  yaw: number;
  way: number;
  t: number;
}
let throws: Throw[] = [];
let thrown = 0;

/** The bursts the snapshot of `tick` has: each new one he makes a gesture for (acts/throws.ts). */
export const setBursts = (bursts: readonly Burst[], tick: number): void => {
  if (!bursts.length && !throws.length) {
    return;
  }
  throws = bursts.map(b => {
    // Two told at once are of two kinds: a pattern's, and the shove.
    const id = bornAt(tick, b) * 8 + b.kind;
    const n = throws.find(o => o.id === id)?.n ?? thrown++;
    return { id, n, kind: b.kind, yaw: b.yaw, way: wayOf(b), t: b.t };
  });
};

/** The bursts of the last snapshot. */
export const throwsOf = (): readonly Throw[] => throws;

/** His fight's phase, his act and its ticks left, for his poses (the animator's). */
export const actOf = (): { phase: number; act: number; left: number } => ({ phase, act, left });

/** Whether the runner `id` is the Dictator. */
export const isDictator = (id: number): boolean => id === bossId();

/** Whether the runner `id` is the Dictator on his throne (phase 1): seated, laughing. */
export const throned = (id: number): boolean => phase === PHASE.THRONE && isDictator(id);
