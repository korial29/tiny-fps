// Kazehime's fight in the room (docs/KAZEHIME.md): SUMMONING behind her shrines with her crescents and her gusts, the EYE
// of her cyclone with her feathers, her wheel and her dive. One attack at a time, each told, a pause after it.
// The numbers are in boss/kaze/data.ts, the state in boss/kaze/state.ts.
import { lairOf } from '../../../boss';
import { ACT, PHASE } from '../../../boss/data';
import {
  CRESCENTS,
  DIVE,
  FEATHERS,
  GALE,
  GUST,
  HANDS,
  PAUSE,
  PAUSE_EYE,
  ROUNDS,
  SPENT,
  WHEEL,
} from '../../../boss/kaze/data';
import { cm, gale } from '../../../boss/kaze/gales';
import { inside } from '../../../boss/jarl/ground';
import type { Throne } from '../../../boss/match';
import { yawOff, yawOn } from '../../../boss/orbs';
import { toward } from '../../../bot/geometry';
import { hash } from '../../../maths/hash';
import { forward, heightOf } from '../../../physics';
import { ARM } from '../../../protocol/arm';
import { FRAG } from '../../../protocol/text';
import type { Lane, PlayerState } from '../../../types';
import { ray } from '../../../world';
import type { Room } from '../../../room';
import type { Player } from '../../shared';
import { apart, choose, take, throwOff, wound } from '../body';
import { diveTicks } from './flight';
import { tend } from './shrines';
import { cyclone, gales, winds } from './storm';

const bearing = (p: PlayerState, q: PlayerState): number => toward(p.x, p.z, q.x, q.z);

/** Takes her next mark among the reds up, not the last one unless he is alone. */
const next = (throne: Throne, boss: Player, up: readonly Player[]): Player | undefined => {
  const foe = choose(throne, boss, up);
  take(throne, foe?.info.id ?? -1);
  return foe;
};

/** Throws `kind` toward `yaw` from her hands. */
const cast = (throne: Throne, p: PlayerState, kind: number, yaw: number): void => {
  throne.kaze.gales.push(gale(kind, p.x, p.y + HANDS, p.z, yaw));
};

/** An attack is over: she drifts, nobody marked, until the next. */
const done = (throne: Throne): void => {
  const k = throne.kaze;
  k.lane = undefined;
  k.done++;
  k.pause = throne.phase === PHASE.EYE ? PAUSE_EYE : PAUSE;
  take(throne, -1);
  throne.resume();
};

/** The lane of a dive at `q`: it starts back behind her, passes through him and ends past him, short of a wall or a cover; undefined when one is in the way. */
export const laneOf = (
  room: Room,
  throne: Throne,
  p: PlayerState,
  q: PlayerState,
): Lane | undefined => {
  const lair = lairOf(room.mapName, room.world.def, throne.kind);
  const y = lair.arena[1] + 1;
  const yaw = yawOff(yawOn(bearing(p, q)));
  const [fx, fz] = forward(yaw);
  const open = (x: number, z: number, way: number, far: number): number =>
    Math.min(
      ...[-0.6, 0, 0.6].map(o =>
        ray(room.world, [x - fz * o, y, z + fx * o], [fx * way, 0, fz * way], far),
      ),
    );
  let back: number = DIVE.back;
  while (back > 0 && !inside(lair, p.x - fx * (back + 1), p.z - fz * (back + 1))) {
    back -= 0.5;
  }
  back = Math.max(0, back);
  const [x, z] = [cm(p.x - fx * back), cm(p.z - fz * back)];
  const to = Math.min(DIVE.most, Math.max(DIVE.least, back + apart(p, q) + DIVE.past));
  // High over the covers as she sets off, down among them past `drop`.
  const from = Math.min(DIVE.drop / 2, to);
  const run = Math.min(to, from + open(x + fx * from, z + fz * from, 1, to) - 1);
  return run >= Math.min(to, back + apart(p, q) + 0.5) ? { x, z, yaw, run: cm(run) } : undefined;
};

/** Tells `act` for `ticks` at `foe`; his daze goes, so that he can step aside. */
const tell = (throne: Throne, foe: Player, act: number, ticks: number): void => {
  foe.state.daze = 0;
  throne.go(act, ticks);
};

/** Her attacks in SUMMONING: two flights of crescents, then a gust. */
const summoning = (throne: Throne, p: PlayerState, foe: Player): void => {
  if (throne.kaze.done % 3 === 2) {
    throne.kaze.gust = { yaw: yawOff(yawOn(bearing(p, foe.state))), t: GUST.wind + GUST.ticks };
    tell(throne, foe, ACT.GUST, GUST.wind + GUST.ticks);
  } else {
    tell(throne, foe, ACT.CRESCENTS, CRESCENTS.n * CRESCENTS.gap);
  }
};

/** In the eye: her feathers, her dive, her wheel, her dive; no dive at one a cover keeps from her. */
const eye = (room: Room, throne: Throne, p: PlayerState, foe: Player): void => {
  const k = throne.kaze;
  const turn = k.done % 4;
  const lane = turn % 2 ? laneOf(room, throne, p, foe.state) : undefined;
  if (lane) {
    [k.lane, k.from, k.met] = [lane, [p.x, p.y, p.z], false];
    tell(throne, foe, ACT.DIVE_WIND, DIVE.wind);
  } else if (turn === 2) {
    cast(throne, p, GALE.WHEEL, 2 * Math.PI * hash(throne.seed, throne.now, 17));
    tell(throne, foe, ACT.WHEEL, WHEEL.wind + (throne.enraged() ? WHEEL.gap : 0));
  } else {
    tell(throne, foe, ACT.FEATHERS, FEATHERS.volleys * FEATHERS.gap);
  }
};

/** Whoever she crosses in her dive is hurt and thrown off her way. */
const cross = (room: Room, throne: Throne, boss: Player, up: readonly Player[]): void => {
  const p = boss.state;
  for (const foe of up) {
    const q = foe.state;
    if (apart(p, q) <= DIVE.r && q.y < p.y + 2 && q.y + heightOf(q) > p.y) {
      const [fx, fz] = forward(throne.kaze.lane!.yaw);
      if (wound(room, boss, foe, DIVE.hit, FRAG.BLADE, fx, fz, ARM.KATANA)) {
        throwOff(boss, foe, DIVE.stun, DIVE.push);
      }
      throne.kaze.met = true;
    }
  }
};

/** One tick of her fight, `ended` the act that has just run out. */
export const kazehime = (
  room: Room,
  throne: Throne,
  boss: Player,
  reds: readonly Player[],
  ended: number | undefined,
): void => {
  const [k, p] = [throne.kaze, boss.state];
  const up = reds.filter(o => !o.state.down);
  const over = ended === throne.act;
  tend(room, throne);
  gales(room, throne, boss, up);
  winds(throne);
  if (throne.phase === PHASE.EYE && throne.act !== ACT.RISE && throne.act !== ACT.BROKEN) {
    cyclone(room, throne, reds);
  }
  switch (throne.act) {
    case ACT.ORDER:
    case ACT.WATCH:
    case ACT.SUMMON:
    case ACT.BROKEN:
    case ACT.KNEEL:
    case ACT.RISE:
      k.pause = PAUSE;
      return;
    case ACT.CRESCENTS: {
      if ((throne.t + 1) % CRESCENTS.gap === 0) {
        const foe = up.find(o => o.info.id === throne.foe) ?? next(throne, boss, up);
        const kind = hash(throne.seed, throne.now, 5) < 0.5 ? GALE.FLAT : GALE.EDGE;
        if (foe) {
          cast(throne, p, kind, bearing(p, foe.state));
        }
      }
      break;
    }
    case ACT.FEATHERS: {
      if ((throne.t + 1) % FEATHERS.gap === 0) {
        const foe =
          throne.t + 1 < FEATHERS.volleys * FEATHERS.gap
            ? next(throne, boss, up)
            : up.find(o => o.info.id === throne.foe);
        if (foe) {
          cast(throne, p, GALE.FAN, bearing(p, foe.state));
        }
      }
      break;
    }
    case ACT.WHEEL:
      if (throne.enraged() && throne.t === WHEEL.wind && k.gales.length) {
        cast(throne, p, GALE.WHEEL, k.gales.at(-1)!.yaw + WHEEL.twist);
      }
      break;
    case ACT.DIVE_WIND:
      if (over && k.lane) {
        throne.go(ACT.DIVE, diveTicks(k.lane));
        return;
      }
      break;
    case ACT.DIVE:
      cross(room, throne, boss, up);
      if (over && !k.met) {
        k.lane = undefined;
        throne.go(ACT.SPENT, SPENT);
        return;
      }
      break;
    case ACT.FALLEN:
      if (over) {
        k.shrines = [];
        k.turn = k.round < ROUNDS ? 'raise' : undefined;
        done(throne);
      }
      return;
    case ACT.FIGHT: {
      const foe = --k.pause <= 0 && !p.lock && up.length ? next(throne, boss, up) : undefined;
      if (foe && throne.phase === PHASE.EYE) {
        eye(room, throne, p, foe);
      } else if (foe) {
        summoning(throne, p, foe);
      }
      return;
    }
    default:
      break;
  }
  if (over) {
    done(throne);
  }
};
