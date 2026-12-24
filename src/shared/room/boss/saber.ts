// The Dictator's duel with the saber in the room (docs/BOSS.md "Escaping him"): one mark at a time,
// lost out of sight; his bot's two light cuts, then the heavy blow told ahead; the charge; a rest
// after each. The numbers are in boss/acts.ts, the hunt's rules in boss/hunt.ts.
import {
  CHARGE_FEEL,
  CHARGE_FROM,
  CHARGE_GAP,
  CHARGE_HIT,
  CHARGE_KNEE,
  CHARGE_PACE,
  CHARGE_PAST,
  CHARGE_R,
  CHARGE_TO,
  CHARGE_WIND,
  HEAVY,
  HEAVY_ARC,
  HEAVY_AT,
  HEAVY_HIT,
  HEAVY_REACH,
  HEAVY_WIND,
  HUNT_REST,
  LOOK,
  MISS_POSTURE,
  REST_HIT,
  REST_MISS,
  STRING,
  STRING_OUT,
} from '../../boss/acts';
import { ACT } from '../../boss/data';
import { follow, puller } from '../../boss/hunt';
import type { Throne } from '../../boss/match';
import { toward, turn } from '../../bot/geometry';
import { SHOCK_KNOCK, SHOCK_TICKS } from '../../constants/blade';
import { PLAYER_R, TICK_HZ } from '../../constants/core';
import { STUMBLE_TICKS } from '../../constants/movement';
import { forward, stumble } from '../../physics';
import { FRAG } from '../../protocol/text';
import { CUT } from '../../types';
import { ray } from '../../world';
import type { Room } from '../../room';
import type { Player } from '../shared';
import { apart, choose, sees, take, wound } from './body';

/** Metres over or under his feet his blows still meet a body. */
const LEVEL = 1.5;

/** `next` told `ticks` ahead, his aim fixed on `foe` now; the mark's daze goes, so that he can step aside. */
const wind = (throne: Throne, boss: Player, foe: Player, next: number, ticks: number): void => {
  const [p, q] = [boss.state, foe.state];
  throne.aim = toward(p.x, p.z, q.x, q.z);
  throne.next = next;
  throne.hunt.cuts = 0;
  q.daze = 0;
  throne.go(ACT.WINDUP, ticks);
};

/** The heavy blow falls: whoever is before him within its reach and its narrow arc. */
const heavy = (room: Room, throne: Throne, boss: Player, up: readonly Player[]): boolean => {
  const p = boss.state;
  const [fx, fz] = forward(throne.aim);
  const met = up.filter(({ state: q }) => {
    const d = apart(p, q);
    return (
      d <= HEAVY_REACH &&
      Math.abs(q.y - p.y) < LEVEL &&
      (d < PLAYER_R || Math.abs(turn(throne.aim, toward(p.x, p.z, q.x, q.z))) <= HEAVY_ARC) &&
      sees(room, p, q)
    );
  });
  for (const foe of met) {
    if (wound(room, boss, foe, HEAVY_HIT, FRAG.BLADE, fx, fz)) {
      stumble(foe.state, fx, fz, SHOCK_TICKS, SHOCK_KNOCK * 2);
      foe.state.zap = true;
    }
  }
  return met.length > 0;
};

/** Whether something stands CHARGE_FEEL ahead of him, over a step's height: its middle or either shoulder. */
export const walled = (room: Room, boss: Player, yaw: number): boolean => {
  const { x, y, z } = boss.state;
  const [fx, fz] = forward(yaw);
  return [-PLAYER_R, 0, PLAYER_R].some(
    s =>
      ray(room.world, [x - fz * s, y + CHARGE_KNEE, z + fx * s], [fx, 0, fz], CHARGE_FEEL) <
      CHARGE_FEEL,
  );
};

/** A tick of his charge: on his knee at a wall, stopped by whoever he meets, over at its length. */
const charge = (
  room: Room,
  throne: Throne,
  boss: Player,
  up: readonly Player[],
  over: boolean,
): void => {
  const p = boss.state;
  const [x, z, run] = throne.hunt.from;
  if (walled(room, boss, throne.aim)) {
    throne.kneel();
    return;
  }
  const [fx, fz] = forward(throne.aim);
  const met = up.filter(
    ({ state: q }) =>
      apart(p, q) <= CHARGE_R &&
      Math.abs(q.y - p.y) < LEVEL &&
      (q.x - p.x) * fx + (q.z - p.z) * fz > -PLAYER_R,
  );
  for (const foe of met) {
    if (wound(room, boss, foe, CHARGE_HIT, FRAG.BLADE, fx, fz)) {
      stumble(foe.state, fx, fz, STUMBLE_TICKS);
      foe.state.zap = false;
    }
  }
  if (met.length || over || Math.hypot(p.x - x, p.z - z) >= run) {
    throne.go(ACT.REST, REST_HIT);
  }
};

/** His string: the light cuts his bot has made, forgotten after STRING_OUT without one. */
const count = (throne: Throne, boss: Player): void => {
  const [h, { swing = 0, cut = CUT.THRUST }] = [throne.hunt, boss.state];
  if (swing > h.swing && cut !== CUT.ARC_L && cut !== CUT.ARC_R) {
    [h.cuts, h.idle] = [h.cuts + 1, 0];
  } else if (++h.idle > STRING_OUT) {
    h.cuts = 0;
  }
  h.swing = swing;
};

/** Out of breath, nobody hunted: he looks round, longer before a lone player. */
const letGo = (throne: Throne, alone: boolean): void => {
  take(throne, -1);
  throne.hunt.cuts = 0;
  throne.go(ACT.REST, alone ? HUNT_REST : LOOK);
};

/** One tick of the duel, `ended` the act that has just run out. */
export const saber = (
  room: Room,
  throne: Throne,
  boss: Player,
  reds: readonly Player[],
  ended: number | undefined,
): void => {
  const [h, p] = [throne.hunt, boss.state];
  const up = reds.filter(r => !r.state.down);
  const foe = up.find(r => r.info.id === throne.foe);
  const step = foe && follow(h, apart(p, foe.state), sees(room, p, foe.state));
  count(throne, boss);
  switch (throne.act) {
    case ACT.WINDUP:
      if (ended === ACT.WINDUP && throne.next === ACT.CHARGE) {
        const run = (foe ? apart(p, foe.state) : CHARGE_TO) + CHARGE_PAST;
        [h.charged, h.from] = [throne.now, [p.x, p.z, run]];
        throne.go(ACT.CHARGE, Math.ceil((run / CHARGE_PACE) * TICK_HZ) + TICK_HZ / 2);
      } else if (ended === ACT.WINDUP) {
        h.hit = false;
        throne.go(ACT.HEAVY, HEAVY);
      }
      return;
    case ACT.HEAVY:
      if (throne.t === HEAVY - HEAVY_AT) {
        h.hit = heavy(room, throne, boss, up);
      }
      if (ended === ACT.HEAVY) {
        throne.go(ACT.REST, h.hit ? REST_HIT : REST_MISS);
        throne.strain(h.hit ? 0 : MISS_POSTURE);
      }
      return;
    case ACT.CHARGE:
      charge(room, throne, boss, up, ended === ACT.CHARGE);
      return;
    case ACT.REST:
      if (ended === ACT.REST) {
        throne.resume();
      }
      return;
    case ACT.FIGHT:
      break;
    default:
      return;
  }
  // A saber lock with one of them is its own duel (room/duel.ts).
  if (p.lock || !up.length) {
    return;
  }
  const pulled = up.find(r => r.info.id === puller(h, throne.foe, throne.now));
  const alone = up.length === 1;
  if (pulled && foe) {
    h.hits = [];
    take(throne, pulled.info.id);
  } else if (!foe) {
    take(throne, choose(throne, boss, up)?.info.id ?? -1);
  } else if (step === 'lost') {
    letGo(throne, alone);
  } else if (h.cuts >= STRING + +throne.enraged()) {
    if (!p.swing) {
      wind(throne, boss, foe, ACT.HEAVY, HEAVY_WIND);
    }
  } else if (step === 'over' && !h.cuts) {
    if (alone) {
      letGo(throne, true);
    } else {
      take(throne, choose(throne, boss, up)?.info.id ?? -1);
    }
  } else {
    const d = apart(p, foe.state);
    if (
      d >= CHARGE_FROM &&
      d <= CHARGE_TO &&
      !h.unseen &&
      !p.swing &&
      p.ground &&
      Math.abs(foe.state.y - p.y) < LEVEL &&
      throne.now - h.charged >= CHARGE_GAP
    ) {
      wind(throne, boss, foe, ACT.CHARGE, CHARGE_WIND);
    }
  }
};
