// The Jarl's claws (docs/JARL.md "RAGE"): the flurry of four cuts, each told by the arm that goes up,
// which feeds his bar when it lands and leaves him out of breath when none does; and the howl.
import { ACT } from '../../../boss/data';
import {
  FEED,
  FEED_MAX,
  FLURRY,
  FLURRY_POSTURE,
  FLURRY_REST,
  HOWL,
  LEVEL,
  REST_AFTER,
} from '../../../boss/jarl/data';
import { barOf } from '../../../boss';
import type { Throne } from '../../../boss/match';
import { toward, turn } from '../../../bot/geometry';
import { forward, norm } from '../../../physics';
import { FRAG } from '../../../protocol/text';
import type { PlayerState } from '../../../types';
import type { Room } from '../../../room';
import type { Player } from '../../shared';
import { apart, meets, sees, wound } from '../body';

/** A cut that landed feeds his bar, FEED_MAX points in the phase at most. */
const feed = (throne: Throne): void => {
  const n = Math.min(FEED, FEED_MAX - throne.jarl.fed, barOf(throne.phase) - throne.hp);
  if (n > 0) {
    throne.jarl.fed += n;
    throne.hp += n;
  }
};

/** A tick of the flurry, `over` its last: his look follows his mark but just before a cut, then the cut falls. */
export const flurry = (
  room: Room,
  throne: Throne,
  boss: Player,
  up: readonly Player[],
  over: boolean,
): void => {
  const [r, p] = [throne.jarl, boss.state];
  /** Ticks before the next cut, 0 as it falls. */
  const left = throne.t % FLURRY.every;
  const foe = up.find(o => o.info.id === throne.foe)?.state;
  if (left > FLURRY.fixed && foe) {
    const off = turn(throne.aim, toward(p.x, p.z, foe.x, foe.z));
    throne.aim = norm(throne.aim + Math.max(-FLURRY.turn, Math.min(FLURRY.turn, off)));
  }
  if (!left) {
    const [fx, fz] = forward(throne.aim);
    for (const o of up) {
      if (
        meets(room, p, o.state, throne.aim, FLURRY.reach, FLURRY.arc, LEVEL) &&
        lands(room, boss, o, fx, fz)
      ) {
        r.hit = true;
        feed(throne);
      }
    }
  }
  if (over) {
    throne.go(ACT.REST, r.hit ? REST_AFTER : FLURRY_REST);
    throne.strain(r.hit ? 0 : FLURRY_POSTURE);
  }
};

/** A cut on `o`: true when it took of his health, whether or not it put him down. */
const lands = (room: Room, boss: Player, o: Player, fx: number, fz: number): boolean =>
  wound(room, boss, o, FLURRY.hit, FRAG.BLADE, fx, fz) || o.state.down > 0;

/** The howl is heard: whoever is near and in sight of him is slowed, unhurt (Player.howled). */
export const howl = (room: Room, p: PlayerState, up: readonly Player[]): void => {
  for (const o of up) {
    if (apart(p, o.state) <= HOWL.r && sees(room, p, o.state)) {
      o.state.slow = Math.max(o.state.slow ?? 0, HOWL.slow);
      o.howled = true;
    }
  }
};
