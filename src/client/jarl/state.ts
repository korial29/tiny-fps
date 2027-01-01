// Who the Jarl is and how he is seen (docs/JARL.md): what the fight tells his model. Unset, nobody.
import { ACT } from '../../shared/boss/data';
import type { BossState, JarlState } from '../../shared/types';
import type { Vec3 } from '../mesh';
import type { Quat } from '../rig';

/** How he is armed: his axe in hand, his hands bare while it flies, his two claws once it broke. */
export const ARMS = { AXE: 0, BARE: 1, CLAWS: 2 } as const;

/** A hand of his: closed round the haft (or a throat), open to grab, a fist in its gauntlet. */
export const HANDS = { HAFT: 0, OPEN: 1, CLAW: 2 } as const;

/** His look: how he is armed (ARMS), and whether the war mask is on; off, his face. */
export interface JarlLook {
  arms: number;
  mask: boolean;
  /** Each hand (HANDS), right then left, when not both as `arms` has them. */
  hands?: readonly [number, number];
}

/** His three states in the fight's order: the hunt, the hunt with the axe out, the rage. */
export const LOOKS: readonly JarlLook[] = [
  { arms: ARMS.AXE, mask: true },
  { arms: ARMS.BARE, mask: true },
  { arms: ARMS.CLAWS, mask: false },
];

/**
 * Him as last drawn (draw.ts), for what glows round him (boss/jarl/), written over each frame: his axe
 * in flight (flight.ts), its middle and its turn, the head up its own y; his chest; whether his feet are down.
 */
export const aloft = {
  on: false,
  /** On its way back. */
  back: false,
  at: [0, 0, 0] as Vec3,
  q: [0, 0, 0, 1] as Quat,
  chest: [0, 0, 0] as Vec3,
  ground: true,
};

let who: number | undefined;
let look: JarlLook = LOOKS[0];

/** The runner `id` is the Jarl, seen as `l`; nobody is with none. */
export const setJarl = (id: number | undefined, l: JarlLook = LOOKS[0]): void => {
  [who, look, fight, stood] = [id, l, undefined, undefined];
  aloft.on = false;
};
/** The Jarl's look when the runner `id` is he. */
export const jarlOf = (id: number): JarlLook | undefined => (id === who ? look : undefined);

/** His fight as a snapshot tells it: his PHASE, his ACT, the ticks left in it (0: no end told), and his own state. */
export interface Told extends Partial<JarlState> {
  phase: number;
  act: number;
  left: number;
}
let fight: Told | undefined;

/** The snapshot's word on him, the runner `id`: he plays his acts from it (acts/); nobody is with none. */
export const tellJarl = (
  id: number | undefined,
  boss: Pick<BossState, 'phase' | 'act' | 't' | 'jarl'> | undefined,
): void => {
  if (id === undefined || !boss) {
    if (fight) {
      setJarl(undefined);
    }
    return;
  }
  who = id;
  fight = { ...boss.jarl, phase: boss.phase, act: boss.act, left: boss.t };
};
/** His fight as last told, when he is in one (his model's own pictures have none). */
export const toldOf = (): Told | undefined => fight;

/** His cinematic as last drawn: where he stands, the way he faces red, seconds since his order (below 0 before it). */
export interface Filmed {
  at: Vec3;
  yaw: number;
  sent: number;
}
let filmed: Filmed | undefined;
export const filming = (f: Filmed | undefined): void => {
  filmed = f;
};
export const filmOf = (): Filmed | undefined => (fight?.act === ACT.INTRO ? filmed : undefined);

/** The hand that holds a red up, in the world as last drawn: where its fist is, its arm's wrist and elbow, the way he faces, seconds since he shut it. */
export interface Stood {
  grip: Vec3;
  wrist: Vec3;
  elbow: Vec3;
  yaw: number;
  t: number;
}
let stood: Stood | undefined;
export const holds = (by: Stood | undefined): void => {
  stood = by;
};
/** The fist that holds the runner `id` up by the throat, or undefined. */
export const holderOf = (id: number): Stood | undefined =>
  fight?.act === ACT.HOLD && fight.held?.id === id ? stood : undefined;
