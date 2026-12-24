// The landing's points to take, told as the control mode's zone is: which ones are at stake now, who
// is in each and how much of its hold is done, and the player's own objective in a line. Read from
// the snapshot alone: the zones and the hold are the host's (shared/assault/match.ts). Pure, no DOM.
import { SUMMIT_SIGN } from './data';
import { inHold } from '../../../shared/assault';
import { HOLD as SUMMIT_HOLD, TAKE } from '../../../shared/assault/data';
import type { AssaultDef, HoldZone } from '../../../shared/assault/types';
import { TICK_HZ } from '../../../shared/constants/core';
import type { PlayerState, Snapshot } from '../../../shared/types';
import { HOLD } from '../../../shared/zone/data';

/** A point at stake: a standing bunker while the summit is locked, then the summit alone. */
export interface Point {
  name: string;
  /** What its badge says: the bunker's number, a star for the summit. */
  sign: string;
  zone: HoldZone;
  /** Its zone is ringed on the ground: the summit's. A bunker's runs in its walls and the wire, where only scraps of a ring showed. */
  ringed: boolean;
  /** Whose it is to see: the attackers alone in it, both teams in it (HOLD.CONTESTED), else the defenders. */
  holder: number;
  /** An attacker is in it. */
  pressed: boolean;
  /** The share of its hold done, 0 to 1, and the whole seconds left of it. */
  share: number;
  left: number;
}

/** The player's objective: its line, whether it is urgent, and the share of the hold it tells, 0 to 1. */
export interface Order {
  text: string;
  hot: boolean;
  share: number;
}

/** The points at stake at the snapshot `s`, `team` each player's team. None once the match is over. */
export const pointsOf = (
  def: AssaultDef | undefined,
  s: Pick<Snapshot, 'assault' | 'players' | 'over'> | undefined,
  team: (id: number) => number | undefined,
): Point[] => {
  const a = s?.assault;
  if (!def || !a || s.over) {
    return [];
  }
  const point = (name: string, sign: string, zone: HoldZone, held: number, hold: number): Point => {
    let [att, dfd] = [false, false];
    for (const p of s.players) {
      if (!p.down && inHold(zone, p)) {
        [att, dfd] = team(p.id) === a.attack ? [true, dfd] : [att, true];
      }
    }
    const whole = hold * TICK_HZ;
    return {
      name,
      sign,
      zone,
      ringed: zone === def.summit,
      holder: !att ? 1 - a.attack : dfd ? HOLD.CONTESTED : a.attack,
      pressed: att,
      share: Math.min(1, held / whole),
      left: Math.ceil(Math.max(0, whole - held) / TICK_HZ),
    };
  };
  return a.locked
    ? def.bunkers.flatMap((b, k) =>
        a.bunkers[k] ? [point(`Bunker ${k + 1}`, `${k + 1}`, b.zone, a.bunkers[k].held, TAKE)] : [],
      )
    : [point('Summit', SUMMIT_SIGN, def.summit, a.summit, SUMMIT_HOLD)];
};

/** The objective of `me`, one of the team that `lands` or not, for the points at stake. */
export const orderOf = (
  points: readonly Point[],
  lands: boolean,
  me: PlayerState | undefined,
): Order | undefined => {
  if (!points.length) {
    return undefined;
  }
  const [first] = points;
  const last = first.name === 'Summit';
  const inside = me && !me.down ? points.find(p => inHold(p.zone, me)) : undefined;
  if (lands) {
    if (!inside) {
      return {
        text: last
          ? `Objective · take the summit: stay ${first.left} s in its zone`
          : `Objective · take a bunker: stay ${TAKE} s in its zone`,
        hot: false,
        share: last ? first.share : 0,
      };
    }
    const { name, holder, left, share } = inside;
    return holder === HOLD.CONTESTED
      ? { text: `${name} contested · clear the defenders`, hot: true, share }
      : { text: `Taking ${name} · stay in the zone · ${left} s`, hot: false, share };
  }
  // The one nearest to fall of those with an attacker in the ring.
  const lost = points.filter(p => p.pressed).sort((a, b) => b.share - a.share)[0];
  return lost
    ? lost.holder === HOLD.CONTESTED
      ? { text: `${lost.name} contested · clear the attackers`, hot: true, share: lost.share }
      : {
          text: `${lost.name} falls in ${lost.left} s · get in its zone`,
          hot: true,
          share: lost.share,
        }
    : {
        text: last ? 'Objective · defend the summit' : 'Objective · defend the bunkers',
        hot: false,
        share: last ? first.share : 0,
      };
};
