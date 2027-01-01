// The Dreadnought's fight in the room (docs/DREADNOUGHT.md): FORTRESS with its gun, its missiles and its
// foot, CORE with its charge, its fist and its laser. One red at a time (body.ts stalk()), each act told; after
// HEAT_MAX attacks it overheats and vents. The numbers are in boss/dread/data.ts, the state in boss/dread/state.ts.
import { FAR } from '../../../boss/acts';
import { ACT, PHASE } from '../../../boss/data';
import {
  BEAM,
  FACING,
  GUN,
  HEAT_MAX,
  LEVEL,
  MISSILES,
  PAUSE,
  RAM,
  SLAM,
  STOMP,
  TURN,
  VENT,
  VENT_CORE,
} from '../../../boss/dread/data';
import { follow } from '../../../boss/hunt';
import type { Throne } from '../../../boss/match';
import { turn } from '../../../bot/geometry';
import { norm } from '../../../physics/maths';
import type { Room } from '../../../room';
import type { Player } from '../../shared';
import { apart, sees, stalk } from '../body';
import { bearing, crowded, pound, ram, run, rush, salvo, stomp } from './blows';
import { beamTicks, charge, faces, lase, spin, spray } from './lines';

/** Tells `act` for `ticks` at `foe`; the mark's daze goes, so that he can step aside. */
const tell = (throne: Throne, foe: Player, act: number, ticks: number): void => {
  throne.dread.last = act;
  foe.state.daze = 0;
  throne.go(act, ticks);
};

/** An attack is over: hotter, it walks again; too hot, it vents. */
const done = (throne: Throne): void => {
  const d = throne.dread;
  [d.arc, d.turn, d.twin, d.pause] = [0, 0, false, PAUSE];
  d.heat = Math.min(HEAT_MAX, d.heat + 1);
  if (d.heat >= HEAT_MAX) {
    throne.go(ACT.VENT, throne.phase === PHASE.CORE ? VENT_CORE : VENT);
  } else {
    throne.go(ACT.FIGHT);
  }
};

/** Its look turns to `to`, no faster than TURN. */
const veer = (throne: Throne, to: number): void => {
  const off = turn(throne.aim, to);
  throne.aim = norm(throne.aim + Math.max(-TURN, Math.min(TURN, off)));
};

/** FORTRESS: its gun and its missiles in turn, at `foe`, `d` metres off, `seen` or not. */
const fortress = (
  room: Room,
  throne: Throne,
  boss: Player,
  foe: Player,
  up: readonly Player[],
  fresh: (act: number) => boolean,
): void => {
  const [p, q] = [boss.state, foe.state];
  if (
    fresh(ACT.SPIN) &&
    apart(p, q) <= GUN.range &&
    faces(throne, FACING, bearing(p, q)) &&
    !throne.hunt.unseen
  ) {
    spin(throne, p, q);
    tell(throne, foe, ACT.SPIN, GUN.wind);
  } else if (fresh(ACT.MISSILES) && apart(p, q) <= GUN.range) {
    salvo(room, throne, foe, up);
    tell(throne, foe, ACT.MISSILES, MISSILES.ticks);
  }
};

/** CORE: its charge and its fist in turn, then its laser, which overheats it. */
const core = (throne: Throne, boss: Player, foe: Player, fresh: (act: number) => boolean): void => {
  const [p, q] = [boss.state, foe.state];
  const [d, level] = [apart(p, q), Math.abs(q.y - p.y) < LEVEL];
  if (throne.dread.heat >= HEAT_MAX - 1) {
    if (d <= BEAM.range && level) {
      charge(throne, p, q);
      tell(throne, foe, ACT.BEAM_WIND, BEAM.wind);
    }
  } else if (
    fresh(ACT.RAM_WIND) &&
    level &&
    d >= RAM.from &&
    d <= RAM.to &&
    faces(throne, FACING, bearing(p, q)) &&
    !throne.hunt.unseen
  ) {
    throne.dread.line = bearing(p, q);
    tell(throne, foe, ACT.RAM_WIND, RAM.wind);
  } else if (fresh(ACT.SLAM_WIND) && level && d <= SLAM.from) {
    tell(throne, foe, ACT.SLAM_WIND, SLAM.wind);
  }
};

/** One tick of its fight, `ended` the act that has just run out. */
export const dreadnought = (
  room: Room,
  throne: Throne,
  boss: Player,
  reds: readonly Player[],
  ended: number | undefined,
): void => {
  const [d, p] = [throne.dread, boss.state];
  const up = reds.filter(o => !o.state.down);
  const foe = up.find(o => o.info.id === throne.foe);
  // Its weapons carry over the whole arena: nobody gets away from it by his distance alone.
  const step =
    foe && follow(throne.hunt, Math.min(FAR, apart(p, foe.state)), sees(room, p, foe.state));
  run(room, throne, boss, up);
  const over = ended === throne.act;
  switch (throne.act) {
    case ACT.ORDER:
    case ACT.WATCH:
    case ACT.WAKE:
    case ACT.BROKEN:
    case ACT.RISE:
      [throne.aim, d.pause] = [p.yaw, PAUSE];
      return;
    case ACT.SPIN:
      veer(throne, d.line);
      if (over) {
        throne.go(ACT.SPRAY, GUN.ticks);
      }
      return;
    case ACT.SPRAY:
      spray(room, throne, boss, up);
      break;
    case ACT.STOMP_WIND:
      if (over) {
        stomp(room, boss, up);
        throne.go(ACT.STOMP, STOMP.ticks);
      }
      return;
    case ACT.RAM_WIND:
      veer(throne, d.line);
      if (over) {
        throne.aim = d.line;
        throne.go(ACT.RAM, rush(throne, p, foe?.state));
      }
      return;
    case ACT.RAM: {
      const met = ram(room, throne, boss, up);
      if (met === 'on' && !over) {
        return;
      }
      done(throne);
      if (met === 'wall') {
        // Stunned; still too hot, it vents once up.
        throne.kneel();
      }
      return;
    }
    case ACT.SLAM_WIND:
      if (over) {
        pound(throne, p);
        throne.go(ACT.SLAM, SLAM.ticks + (throne.enraged() ? SLAM.gap : 0));
        d.twin = throne.enraged();
      }
      return;
    case ACT.SLAM:
      if (d.twin && throne.t === SLAM.ticks) {
        pound(throne, p);
      }
      break;
    case ACT.BEAM_WIND:
      if (over) {
        throne.go(ACT.BEAM, beamTicks(throne));
      }
      return;
    case ACT.BEAM:
      lase(room, throne, boss, up);
      break;
    case ACT.VENT:
      if (over) {
        d.heat = 0;
        throne.resume();
      }
      return;
    case ACT.REST:
      if (over) {
        throne.resume();
      }
      return;
    case ACT.FIGHT:
      fight(room, throne, boss, up, foe, step);
      return;
    default:
      break;
  }
  if (over) {
    done(throne);
  }
};

/** Between two attacks: it turns to its mark, stamps on who stays at its feet, and picks its next attack. */
function fight(
  room: Room,
  throne: Throne,
  boss: Player,
  up: readonly Player[],
  foe: Player | undefined,
  step: ReturnType<typeof follow> | undefined,
): void {
  const [d, p] = [throne.dread, boss.state];
  if (foe) {
    veer(throne, bearing(p, foe.state));
  }
  if (d.heat >= HEAT_MAX) {
    // A knee cut the vent of its last attack short.
    throne.go(ACT.VENT, throne.phase === PHASE.CORE ? VENT_CORE : VENT);
    return;
  }
  const trodden = throne.phase === PHASE.FORTRESS && crowded(throne, p, up);
  d.pause--;
  if (p.lock || !up.length) {
    return;
  }
  if (trodden) {
    d.dwell.clear();
    // Its gun and its missiles keep their turns.
    const { last } = d;
    tell(throne, up[0], ACT.STOMP_WIND, STOMP.wind);
    d.last = last;
    return;
  }
  if (!stalk(throne, boss, up, foe, step, false) || !foe || d.pause > 0) {
    return;
  }
  // Never the same twice running, unless the other cannot be done for a while.
  const fresh = (act: number) => d.last !== act || d.pause < -1.5 * PAUSE;
  if (throne.phase === PHASE.FORTRESS) {
    fortress(room, throne, boss, foe, up, fresh);
  } else {
    core(throne, boss, foe, fresh);
  }
}
