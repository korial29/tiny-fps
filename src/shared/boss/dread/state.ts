// What the host keeps of the Dreadnought beside its act (boss/match.ts Throne.dread): its heat, the line
// of its gun, its charge or its laser, its rings on the floor, and the last hit on its armour. Pure:
// room/boss/dread/ moves it.
import type { DreadState, Ring, Struck } from '../../types';

/** A ring running out, and the reds it has met. */
export interface Wave extends Ring {
  met: Set<number>;
}

export interface Dread {
  /** Attacks since it last vented (HEAT_MAX brings it), and the last of them (its ACT told). */
  heat: number;
  last: number;
  /** Ticks before its next attack. */
  pause: number;
  /** The way of its gun, its charge or its laser now, radians; the radians it still turns by, and a tick. */
  line: number;
  arc: number;
  turn: number;
  /** Two beams, one each way. */
  twin: boolean;
  rings: Wave[];
  hit?: Struck;
  /** How long each red has stood by it, ticks, by id. */
  dwell: Map<number, number>;
  /** Its charge: where from, and the metres it runs. */
  from: [x: number, z: number, run: number];
}

export const dread = (): Dread => ({
  ...{ heat: 0, last: -1, pause: 0, line: 0, arc: 0, turn: 0, twin: false },
  ...{ rings: [], dwell: new Map(), from: [0, 0, 0] },
});

/** Its act cut short (a knee, a stun): its rings die out, its line stops. */
export const halt = (d: Dread): void => {
  [d.rings, d.arc, d.turn, d.twin] = [[], 0, 0, false];
  d.dwell.clear();
};

/** The state as Snapshot.boss tells it. */
export const dreadWire = (d: Dread): DreadState => ({
  heat: d.heat,
  line: d.line,
  arc: d.arc,
  twin: d.twin,
  rings: d.rings.map(({ x, y, z, t }) => ({ x, y, z, t })),
  ...(d.hit ? { hit: { ...d.hit } } : {}),
});
