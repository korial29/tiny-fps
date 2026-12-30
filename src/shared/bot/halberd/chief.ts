// The chief of the guards with his halberd (docs/CAVES.md "The chief"; the user, 2026-12-30: he sends his men, then is the
// boss to beat last, at the centre of the plain). His two attacks are his men's, their warnings as long: he chains them by cutting
// short what comes after the strike (Kit.flow). Pure but for his own plan. No DOM, no Node API.
import { ATTACK, since } from '../../halberd';
import { ATTACKS } from '../../halberd/data';
import type { PlayerState } from '../../types';
import { BACK, FIRE, FORWARD, HUNT_Y, RIGHT } from '../constants';
import type { Seen } from '../types';
import { pick, taken } from '.';
import { BOSS, HALT, ROOM, THRUSTS } from './data';

export class Captain {
  /** The ticks his rest and his step back end. */
  private rests = 0;
  private backs = 0;
  /** An attack of his ran at the last tick; the swings he means to follow it with; whether he has feinted before the next. */
  private swung = false;
  private left = 0;
  private feinted = false;
  private closes = false;

  /** Whether he rests at tick `t`. */
  public rested(t: number): boolean {
    return t < this.rests;
  }

  /**
   * His keys at tick `t`, as Halberdier's: pressed alone, undefined to go on by his path: to his place while he rests. `held`: he
   * hangs back there, and only strikes who comes within his reach. `home`: he is on his way back to it, and does no more. `low`: he has lost half his health. `flow`: Kit.flow.
   */
  public keys(
    me: Seen,
    foe: PlayerState,
    others: readonly Seen[],
    { d, off, t, ready }: { d: number; off: number; t: number; ready: boolean },
    clear: (back: boolean) => boolean,
    rnd: () => number,
    { held, home, low, flow }: { held: boolean; home: boolean; low: boolean; flow: number },
  ): number | undefined {
    const p = me.state;
    if (p.stun) {
      [this.left, this.backs, this.swung, this.rests] = [0, 0, false, t + BOSS.reels];
      return 0;
    }
    if (p.swing) {
      this.swung = true;
      return this.follow(p, foe, d, held, flow, clear);
    }
    if (this.swung) {
      const [least, spread] = held ? BOSS.rest.held : low ? BOSS.rest.low : BOSS.rest.full;
      // Longer before a man with a blade in hand, who can only hurt him from within his reach.
      const more = foe.wield && !held ? BOSS.blade : 1;
      this.rests = t + Math.floor(more * (least + rnd() * spread));
      [this.swung, this.left, this.feinted, this.closes] = [false, 0, false, rnd() < BOSS.closes];
    }
    if (Math.abs(foe.y - p.y) > HUNT_Y) {
      return undefined;
    }
    if (t < this.backs && !held && clear(true)) {
      return BACK;
    }
    const resting = t < this.rests;
    const barred = resting || !ready || foe.stun || taken(me, others);
    const attack = barred ? undefined : pick(d, off, this.closes && !held);
    if (attack !== undefined) {
      const share = low ? BOSS.low : BOSS.full;
      if (!held && !this.feinted && rnd() < share.feint && clear(true)) {
        // In, and out of it again: the blow comes as he is back.
        [this.feinted, this.closes, this.backs] = [true, false, t + BOSS.steps];
        return BACK;
      }
      this.left = held || rnd() >= share.chain ? 0 : low && rnd() < BOSS.third ? 2 : 1;
      return attack === ATTACK.SWING ? FIRE | RIGHT : FIRE;
    }
    if (held || home || resting) {
      return undefined;
    }
    const stop = this.closes ? THRUSTS.near - HALT.swing : THRUSTS.far - HALT.thrust;
    if (d < stop) {
      return 0;
    }
    return clear(false) ? FORWARD : undefined;
  }

  /** In an attack his feet are planted, till it has struck: then he steps after his man and swings again, unless that one stumbles or is away. */
  private follow(
    p: PlayerState,
    foe: PlayerState,
    d: number,
    held: boolean,
    flow: number,
    clear: (back: boolean) => boolean,
  ): number {
    const past = since(p) - ATTACKS[p.cut ?? 0].strike;
    if (held || !this.left || past < 0) {
      return 0;
    }
    if (foe.stun || foe.down || d > BOSS.follows) {
      this.left = 0;
      return 0;
    }
    if (past < flow) {
      return d > ROOM && clear(false) ? FORWARD : 0;
    }
    this.left--;
    return FIRE | RIGHT;
  }
}
