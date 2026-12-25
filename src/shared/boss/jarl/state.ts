// What the host keeps of the Jarl beside his act (boss/match.ts Throne.jarl): his axe out, his leap, the
// red he holds, and when he last did each thing. Pure: room/boss/jarl/ moves the bodies by it.
import type { Axe, Held, JarlState, Strike } from '../../types';
import { ACT } from '../data';

/** The axe thrown: how it goes down its way, the metres done, and the reds it met on this way. */
export interface Thrown extends Axe {
  pitch: number;
  run: number;
  met: Set<number>;
}

export interface Raid {
  axe?: Thrown;
  /** Where the leap lands, and where it left from. */
  mark?: Strike;
  from: [x: number, y: number, z: number];
  held?: Held;
  /** The damage the others did him since he grabbed. */
  pried: number;
  back: boolean;
  fed: number;
  /** The blows of this string, and whether one landed. */
  blows: number;
  hit: boolean;
  /** Whom he grabbed last, -1 for none. */
  grabbed: number;
  /** The tick of the last of each act, by its wind-up (ACT): ready() asks it. */
  did: Map<number, number>;
  /** The slope of the throw told, radians. */
  pitch: number;
}

export const raid = (): Raid => ({
  from: [0, 0, 0],
  pried: 0,
  back: false,
  fed: 0,
  blows: 0,
  hit: false,
  grabbed: -1,
  did: new Map(),
  pitch: 0,
});

/** Whether the act told by `wind` may start again at the tick `now`, `gap` after the last. */
export const ready = (r: Raid, wind: number, gap: number, now: number): boolean =>
  now - (r.did.get(wind) ?? -Infinity) >= gap;

/** His act cut short (a knee, a stun): the leap's mark goes, the red held falls; an axe out flies on. */
export const drop = (r: Raid): void => {
  [r.mark, r.held, r.blows, r.pried] = [undefined, undefined, 0, 0];
};

/** Whether his hands are empty: his axe is out. */
export const bare = (act: number): boolean => act === ACT.BARE;

/** The state as Snapshot.boss tells it. */
export const jarlWire = (r: Raid): JarlState => ({
  ...(r.axe
    ? { axe: { x: r.axe.x, y: r.axe.y, z: r.axe.z, yaw: r.axe.yaw, back: r.axe.back } }
    : {}),
  ...(r.mark ? { mark: { ...r.mark } } : {}),
  ...(r.held ? { held: { ...r.held } } : {}),
  back: r.back,
  fed: r.fed,
});
