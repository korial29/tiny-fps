// The Jarl's fight in the room (docs/JARL.md): HUNT with the great axe (sweep, throw, leap, grab),
// RAGE with the claws (flurry, pounce, howl). One red at a time (body.ts stalk()), each act told, a rest
// after each string. The numbers are in boss/jarl/data.ts, the state in boss/jarl/state.ts.
import { MISS_POSTURE, REST_MISS } from '../../../boss/acts';
import { ACT, PHASE } from '../../../boss/data';
import { follow } from '../../../boss/hunt';
import {
  BARE,
  FLURRY,
  GRAB,
  HOWL,
  LEVEL,
  REST_AFTER,
  REST_LEAP,
  SWEEP,
  THROW,
} from '../../../boss/jarl/data';
import { ready } from '../../../boss/jarl/state';
import type { Throne } from '../../../boss/match';
import { toward } from '../../../bot/geometry';
import { forward } from '../../../physics';
import { FRAG } from '../../../protocol/text';
import type { Room } from '../../../room';
import type { Player } from '../../shared';
import { apart, meets, sees, stalk, wound } from '../body';
import { fling, hurl, slope } from './axe';
import { flurry, howl } from './claws';
import { seize, squeeze } from './grab';
import { crash, crouch, leapOf, spring } from './leap';

/** Tells `act` for `ticks` at `foe`, his aim fixed on him now; the mark's daze goes, so that he can step aside. */
const tell = (throne: Throne, boss: Player, foe: Player, act: number, ticks: number): void => {
  const [p, q] = [boss.state, foe.state];
  throne.aim = toward(p.x, p.z, q.x, q.z);
  throne.jarl.did.set(act, throne.now);
  q.daze = 0;
  throne.go(act, ticks);
};

/** Out of breath after a string: longer, and posture gone, when it met nobody. */
const rest = (throne: Throne, hit: boolean, missed: number = REST_MISS): void => {
  throne.jarl.blows = 0;
  throne.go(ACT.REST, hit ? REST_AFTER : missed);
  throne.strain(hit ? 0 : MISS_POSTURE);
};

/** The sweep falls: whoever is before him within its reach and its wide arc. */
const sweep = (room: Room, throne: Throne, boss: Player, up: readonly Player[]): void => {
  const [fx, fz] = forward(throne.aim);
  for (const foe of up) {
    if (meets(room, boss.state, foe.state, throne.aim, SWEEP.reach, SWEEP.arc, LEVEL)) {
      throne.jarl.hit = true;
      wound(room, boss, foe, SWEEP.hit, FRAG.BLADE, fx, fz);
    }
  }
};

/** What he does to `foe`, `d` metres off and in sight: the act told, or none, and he walks at him. */
const choose = (
  room: Room,
  throne: Throne,
  boss: Player,
  foe: Player,
  up: readonly Player[],
): void => {
  const [r, p, q] = [throne.jarl, boss.state, foe.state];
  const d = apart(p, q);
  if (!p.ground || Math.abs(q.y - p.y) >= LEVEL) {
    return;
  }
  const may = (act: number, gap: number) => ready(r, act, gap, throne.now);
  const l = leapOf(throne.phase);
  const leaps = d >= l.from && d <= l.to && may(ACT.LEAP_WIND, l.gap);
  [r.blows, r.hit, r.back] = [0, false, false];
  if (throne.phase === PHASE.RAGE) {
    if (d <= HOWL.r && may(ACT.HOWL_WIND, HOWL.gap)) {
      tell(throne, boss, foe, ACT.HOWL_WIND, HOWL.wind);
    } else if (d <= FLURRY.from) {
      tell(throne, boss, foe, ACT.FLURRY, FLURRY.cuts * FLURRY.every);
    } else if (leaps) {
      pounce(room, throne, boss, foe);
    }
    return;
  }
  const throws = d >= THROW.from && d <= THROW.to && may(ACT.THROW_WIND, THROW.gap);
  // Both within reach: the one he did the longest ago.
  const first = !throws || (r.did.get(ACT.LEAP_WIND) ?? -1) <= (r.did.get(ACT.THROW_WIND) ?? -1);
  if (
    d <= GRAB.reach &&
    may(ACT.GRAB_WIND, GRAB.gap) &&
    (up.length === 1 || foe.info.id !== r.grabbed)
  ) {
    tell(throne, boss, foe, ACT.GRAB_WIND, GRAB.wind);
  } else if (d <= SWEEP.from) {
    tell(throne, boss, foe, ACT.SWEEP_WIND, SWEEP.wind);
  } else if (leaps && first && pounce(room, throne, boss, foe)) {
    return;
  } else if (throws) {
    r.pitch = slope(p, q);
    tell(throne, boss, foe, ACT.THROW_WIND, THROW.wind);
  }
};

/** Tells a leap at `foe` when he can land there. */
function pounce(room: Room, throne: Throne, boss: Player, foe: Player): boolean {
  if (!crouch(room, throne, boss.state, foe.state)) {
    return false;
  }
  tell(throne, boss, foe, throne.act, throne.t);
  return true;
}

/** One tick of his fight, `ended` the act that has just run out. */
export const jarl = (
  room: Room,
  throne: Throne,
  boss: Player,
  reds: readonly Player[],
  ended: number | undefined,
): void => {
  const [r, p] = [throne.jarl, boss.state];
  const up = reds.filter(o => !o.state.down);
  const foe = up.find(o => o.info.id === throne.foe);
  const step = foe && follow(throne.hunt, apart(p, foe.state), sees(room, p, foe.state));
  if (r.mark) {
    r.mark.t = Math.max(0, r.mark.t - 1);
  }
  if (throne.act === ACT.BROKEN || throne.act === ACT.RISE) {
    r.axe = undefined;
    return;
  }
  const home = fling(room, r, boss, up);
  const over = ended === throne.act;
  switch (throne.act) {
    case ACT.SWEEP_WIND:
      if (over) {
        r.blows++;
        throne.go(ACT.SWEEP, SWEEP.ticks);
      }
      return;
    case ACT.SWEEP:
      if (throne.t === SWEEP.ticks - SWEEP.at) {
        sweep(room, throne, boss, up);
      }
      if (over) {
        // Under half his bar, a second the other way at whoever is still there.
        if (throne.enraged() && r.blows < 2 && foe && apart(p, foe.state) <= SWEEP.reach + 1) {
          r.back = true;
          tell(throne, boss, foe, ACT.SWEEP_WIND, SWEEP.wind);
        } else {
          rest(throne, r.hit);
        }
      }
      return;
    case ACT.THROW_WIND:
      if (over) {
        hurl(throne, p);
        throne.go(ACT.BARE, BARE);
      }
      return;
    case ACT.BARE:
      if (home || over) {
        r.axe = undefined;
        throne.go(ACT.REST, REST_AFTER);
      }
      return;
    case ACT.LEAP_WIND:
      if (over) {
        spring(throne, p);
      }
      return;
    case ACT.LEAP:
      if (over) {
        // His body is on the mark: flight.ts put it there at the last step.
        r.blows++;
        r.hit = crash(room, throne, boss, up) || r.hit;
        const again =
          throne.phase === PHASE.RAGE && throne.enraged() && r.blows < 2 && foe !== undefined;
        const l = leapOf(throne.phase);
        const d = foe ? apart(p, foe.state) : 0;
        if (!(again && d >= l.from / 2 && d <= l.to && pounce(room, throne, boss, foe))) {
          rest(throne, r.hit, REST_LEAP);
        }
      }
      return;
    case ACT.GRAB_WIND:
      if (over && !seize(room, throne, boss, up)) {
        rest(throne, false);
      }
      return;
    case ACT.HOLD:
      squeeze(room, throne, boss, up, over);
      return;
    case ACT.FLURRY:
      flurry(room, throne, boss, up, over);
      return;
    case ACT.HOWL_WIND:
      if (over) {
        howl(room, p, up);
        throne.go(ACT.HOWL, HOWL.ticks);
      }
      return;
    case ACT.HOWL:
      // No rest: it opens his string. A rest would outlast HOWL.slow, and nobody be struck slowed.
      if (over) {
        throne.resume();
      }
      return;
    case ACT.REST:
      if (over) {
        throne.resume();
      }
      return;
    case ACT.FIGHT:
      break;
    default:
      return;
  }
  if (p.lock || !up.length || !stalk(throne, boss, up, foe, step, false) || !foe) {
    return;
  }
  // Never with his axe out: a knee can leave it behind (the axe flies on).
  if (!throne.hunt.unseen && !r.axe) {
    choose(room, throne, boss, foe, up);
  }
};
