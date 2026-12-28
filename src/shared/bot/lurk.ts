// The xeno bot's ambush (the user, 2026-12-02: climbing for its goal, and for tactics too).
// An enemy comes its way: it makes for a wall near by that its mesh climbs (nav.ts's climbs), goes
// up it PERCH metres and waits there, still, watching him. When he passes within LEAP under it, it
// leaps off the wall at him and, in the air, dashes into him: a pounce (tackle.ts), its claws
// after. Hurt on the wall, it leaps if he is near enough, else lets go and fights.
//
// Low on health with a gun on it in the open, it flees up instead: up the nearest wall that is not
// toward him and over its top, then back from the edge out of his sight, and it stays there HIDE
// seconds, unless he comes near: then about its goal again.
import { PLAYER_H, STEP_H } from '../constants/core';
import { XENO_HP } from '../constants/health';
import { navOf } from '../nav';
import type { Vec3 } from '../nav';
import { unseen } from '../ninja/clouds';
import { eyeHeight, floorAt, forward, norm } from '../physics';
import { KEY, MODE } from '../types';
import type { PlayerState } from '../types';
import type { World } from '../world';
import { flat, toward } from './geometry';
import type { Intent, Seen, Sight } from './types';

const { FORWARD, SPRINT, JUMP, DASH, CROUCH } = KEY;

/** Metres off an enemy it may lie in wait for, the farthest and the nearest (nearer, it hunts him). */
const FAR = 30;
const NEAR = 10;
/** The metres a second he must close on it at. */
const CLOSING = 1.5;
/** Its chance to lie in wait for an enemy who comes so, weighed once per CALM ticks. */
const CHANCE = 0.5;
const CALM = 6 * 60;
/** Metres to the foot of a wall it waits on, at most, and how high on it its feet go. */
const REACH = 8;
const PERCH = 2.5;
/** A wall it waits on rises this far over its feet: its top is out of the way. */
const OVER = PLAYER_H + 0.5;
/** Ticks to get to the foot, up the wall, and on it waiting, at most. */
const TO_FOOT = 4 * 60;
const UP = 3 * 60;
const WAIT = 12 * 60;
/** Flat metres off him it leaps at, and in the air the metres and the height off him it dashes at. */
const LEAP = 7;
const DASH_AT = 4;
const DASH_Y = 1.2;
/** The look's pitch of the leap: up off the wall, its floor, so it kicks out more than it drops. */
const LEAP_PITCH = 1.2;
/**
 * It flees up at this share of its health or under, from a gun farther than CLAWS metres (nearer,
 * its claws answer), by a wall within FLEE metres, and has FLEE_UP ticks to get over its top.
 */
const WEAK = 1 / 3;
const CLAWS = 4;
const FLEE = 10;
const FLEE_UP = 6 * 60;
/** Ticks it hides on the top, at most, and the metres it walks ahead of itself looking for floor. */
const HIDE = 5 * 60;
const AHEAD = 1.5;

/** A wall its mesh climbs: where its foot is, the yaw that faces it, and how high it rises. */
interface Perch {
  foot: Vec3;
  yaw: number;
  top: number;
}

const walled = new WeakMap<World, Perch[]>();
const perched = new WeakMap<World, Perch[]>();

/** The walls of a world it climbs: its mesh's climbs. */
export const wallsOf = (w: World): Perch[] => {
  let list = walled.get(w);
  if (!list) {
    list = navOf(w, true)
      .out.flat()
      .flatMap(e => {
        const l = e.legs?.[0];
        return l?.k === 'climb'
          ? [{ foot: e.from!, yaw: toward(l.at[0], l.at[1], ...l.to), top: e.end![1] }]
          : [];
      });
    walled.set(w, list);
  }
  return list;
};

/** The walls of a world it may wait on: high enough for its perch with the top out of the way. */
export const perchesOf = (w: World): Perch[] => {
  let list = perched.get(w);
  if (!list) {
    list = wallsOf(w).filter(({ foot, top }) => top - foot[1] >= PERCH + OVER);
    perched.set(w, list);
  }
  return list;
};

type Phase = 'idle' | 'foot' | 'up' | 'wait' | 'leap' | 'hide';

export class Lurk {
  phase: Phase = 'idle';
  /** The tick the phase began, the enemy it waits for and the wall. */
  since = 0;
  prey = -1;
  perch: Perch | undefined;
  /** The tick it last weighed an ambush, to weigh one once per CALM. */
  weighed = -CALM;
  dashed = false;
  /** Its health as it began to wait: hurt on the wall, it does not stay there. */
  hp = 0;
  /** Whether it flees up the wall and over its top, rather than waits on it; the tick it last did. */
  over = false;
  fled = -CALM;
  /** Whether it has let go of a wall and is not down yet. */
  private dropping = false;

  /**
   * Its input this tick while it lies in wait, or undefined when it does not (it goes about its
   * goal). `rnd` is the bot's own sequence.
   */
  think(s: Sight, t: number, rnd: () => number): Intent | undefined {
    const p = s.me.state;
    const prey = s.others.find(o => o.id === this.prey && !o.state.down);
    if (this.phase !== 'idle' && !prey) {
      return this.end(p);
    }
    switch (this.phase) {
      case 'idle':
        return this.flee(s, t) ?? this.weigh(s, t, rnd);
      case 'foot':
        return this.toFoot(p, t);
      case 'up':
        return this.climb(p, t);
      case 'wait':
        return this.wait(s, prey!, t);
      case 'leap':
        return this.pounce(p, prey!.state);
      case 'hide':
        return this.hide(s, prey!.state, t);
    }
  }

  /** Whether to lie in wait for an enemy who comes its way unseeing, by the nearest wall to wait on. */
  private weigh(s: Sight, t: number, rnd: () => number): Intent | undefined {
    const { me, others, world } = s;
    const p = me.state;
    if (!p.ground || t - this.weighed < CALM) {
      return undefined;
    }
    const eye: Vec3 = [p.x, p.y + eyeHeight(p), p.z];
    const prey = others.find(o => o.team !== me.team && this.comes(s, eye, p, o));
    if (!prey) {
      return undefined;
    }
    this.weighed = t;
    const q = prey.state;
    const d = flat(p.x, p.z, q.x, q.z);
    let best: Perch | undefined;
    let nearest = REACH;
    for (const w of perchesOf(world)) {
      const [x, y, z] = w.foot;
      const r = flat(p.x, p.z, x, z);
      // On its floor, and not farther from him than it is: it waits on his way, not behind.
      if (r < nearest && Math.abs(y - p.y) < 0.6 && flat(x, z, q.x, q.z) < d + 2) {
        [best, nearest] = [w, r];
      }
    }
    if (!best || rnd() >= CHANCE) {
      return undefined;
    }
    [this.phase, this.since, this.prey, this.perch] = ['foot', t, prey.id, best];
    [this.dashed, this.over] = [false, false];
    return this.toFoot(p, t);
  }

  /**
   * Whether to flee up a wall: weak, with an enemy's gun on it from beyond its claws, in the open.
   * The wall is the nearest within FLEE on its floor whose foot is not nearer him.
   */
  private flee(s: Sight, t: number): Intent | undefined {
    const { me, others, world } = s;
    const p = me.state;
    if (!p.ground || t - this.fled < CALM || p.hp > (s.kit?.hp ?? XENO_HP) * WEAK) {
      return undefined;
    }
    const eye: Vec3 = [p.x, p.y + eyeHeight(p), p.z];
    const gun = others.find(({ team, state: q }) => {
      const d = flat(p.x, p.z, q.x, q.z);
      const armed = (q.ammo > 0 && (q.mag ?? 0) > 0) || (q.rail ?? 0) > 0 || (q.rifle ?? 0) > 0;
      return (
        team !== me.team &&
        !q.down &&
        armed &&
        d > CLAWS &&
        d < FAR &&
        !unseen(s, eye, [q.x, q.y + 1.2, q.z])
      );
    });
    if (!gun) {
      return undefined;
    }
    const q = gun.state;
    const d = flat(p.x, p.z, q.x, q.z);
    let best: Perch | undefined;
    let nearest = FLEE;
    for (const w of wallsOf(world)) {
      const [x, y, z] = w.foot;
      const r = flat(p.x, p.z, x, z);
      if (r < nearest && Math.abs(y - p.y) < 0.6 && flat(x, z, q.x, q.z) >= d - 2) {
        [best, nearest] = [w, r];
      }
    }
    if (!best) {
      return undefined;
    }
    [this.phase, this.since, this.prey, this.perch] = ['foot', t, gun.id, best];
    [this.dashed, this.over, this.fled] = [false, true, t];
    return this.toFoot(p, t);
  }

  /** An enemy up, in sight, between NEAR and FAR, closing on it. */
  private comes(s: Sight, eye: Vec3, p: PlayerState, o: Seen): boolean {
    const q = o.state;
    const d = flat(p.x, p.z, q.x, q.z);
    if (q.down || d >= FAR || d <= NEAR) {
      return false;
    }
    const [ux, uz] = [(p.x - q.x) / d, (p.z - q.z) / d];
    return q.vx * ux + q.vz * uz > CLOSING && !unseen(s, eye, [q.x, q.y + 1.2, q.z]);
  }

  private toFoot(p: PlayerState, t: number): Intent | undefined {
    const { foot, yaw } = this.perch!;
    if (t - this.since > TO_FOOT || !p.ground) {
      return this.end(p);
    }
    if (flat(p.x, p.z, foot[0], foot[2]) < 0.3) {
      [this.phase, this.since] = ['up', t];
      return { keys: FORWARD | SPRINT, yaw, pitch: 0 };
    }
    return { keys: FORWARD | SPRINT, yaw: toward(p.x, p.z, foot[0], foot[2]), pitch: 0 };
  }

  /**
   * Into the wall and up it to PERCH, where it lets go of the keys and hangs still; fleeing, on up
   * and over the top (MODE.CLIMB pulls it up on its own).
   */
  private climb(p: PlayerState, t: number): Intent | undefined {
    const { foot, yaw } = this.perch!;
    if (this.over && p.mode === MODE.CLIMB) {
      [this.phase, this.since] = ['hide', t];
      return { keys: 0, yaw, pitch: 0 };
    }
    if (t - this.since > (this.over ? FLEE_UP : UP) || p.mode === MODE.CLIMB) {
      return this.end(p);
    }
    if (p.mode === MODE.CLING && !this.over && p.y >= foot[1] + PERCH) {
      [this.phase, this.since, this.hp] = ['wait', t, p.hp];
      return { keys: 0, yaw, pitch: 0 };
    }
    return { keys: FORWARD | SPRINT, yaw, pitch: 0 };
  }

  /** Still on the wall, watching him: it leaps when he is near and not over it. */
  private wait(s: Sight, prey: Seen, t: number): Intent | undefined {
    const p = s.me.state;
    const q = prey.state;
    if (p.mode !== MODE.CLING) {
      return this.end(p);
    }
    const d = flat(p.x, p.z, q.x, q.z);
    const yaw = toward(p.x, p.z, q.x, q.z);
    const hurt = p.hp < this.hp;
    // The caves' brood comes down on him one at a time (Sight.brood).
    const may = s.brood?.leaps !== false;
    if (may && (d < LEAP || (hurt && d < 2 * LEAP)) && q.y < p.y + 0.5) {
      [this.phase, this.since] = ['leap', t];
      // Its look's heading away from the wall, the pitch up off it: out at him, and down.
      return { keys: JUMP, yaw, pitch: LEAP_PITCH };
    }
    if (t - this.since > WAIT || hurt) {
      return this.end(p);
    }
    return { keys: 0, yaw, pitch: Math.atan2(q.y + 1.1 - p.y - eyeHeight(p), Math.max(d, 0.1)) };
  }

  /**
   * On the top it fled to: in his sight, it walks on away from him where there is floor ahead;
   * out of it, it stands. Over after HIDE, or once he comes within NEAR.
   */
  private hide(s: Sight, q: PlayerState, t: number): Intent | undefined {
    const p = s.me.state;
    const d = flat(p.x, p.z, q.x, q.z);
    if (t - this.since > HIDE || d < NEAR) {
      return this.end(p);
    }
    if (!p.ground) {
      return { keys: 0, yaw: p.yaw, pitch: 0 };
    }
    const away = toward(q.x, q.z, p.x, p.z);
    const [fx, fz] = forward(away);
    const seen = !unseen(s, [q.x, q.y + eyeHeight(q), q.z], [p.x, p.y + 1.1, p.z]);
    const floor = floorAt(s.world, p.x + fx * AHEAD, p.z + fz * AHEAD, p.y + STEP_H);
    const go = seen && floor > p.y - STEP_H;
    return { keys: go ? FORWARD : 0, yaw: go ? away : norm(away + Math.PI), pitch: 0 };
  }

  /** In the air at him: forward, and the dash into him once he is within its burst. */
  private pounce(p: PlayerState, q: PlayerState): Intent | undefined {
    if (p.ground || p.mode === MODE.CLING) {
      return this.end(p);
    }
    const d = flat(p.x, p.z, q.x, q.z);
    const yaw = toward(p.x, p.z, q.x, q.z);
    const dash = !this.dashed && d < DASH_AT && Math.abs(p.y - q.y) < DASH_Y;
    this.dashed ||= dash;
    return { keys: FORWARD | (dash ? DASH : 0), yaw, pitch: 0 };
  }

  /** Over: off the wall if it is on one, back to its goal next tick. */
  end(p: PlayerState): Intent | undefined {
    this.phase = 'idle';
    this.prey = -1;
    this.perch = undefined;
    this.dropping = p.mode === MODE.CLING;
    return this.dropping ? { keys: CROUCH, yaw: p.yaw, pitch: 0 } : undefined;
  }

  /** Whether it comes down off a wall it let go of, a floor under it: steered for its goal, it would miss it. */
  drops(w: World, p: PlayerState): boolean {
    this.dropping &&= !p.ground;
    return this.dropping && p.mode === MODE.AIR && floorAt(w, p.x, p.z, p.y) > w.def.floor;
  }

  /** On the wall it holds to already, waiting for `prey`: a lair's of the caves (caves/stalk.ts). */
  watch(p: PlayerState, prey: number, t: number): void {
    [this.phase, this.since, this.prey, this.hp] = ['wait', t, prey, p.hp];
    [this.dashed, this.over] = [false, false];
  }

  /** Whether it leapt off its wall this tick. */
  leaps(t: number): boolean {
    return this.phase === 'leap' && this.since === t;
  }

  /** Whether it is about an ambush or a flight up a wall: the goal and the way wait. */
  get busy(): boolean {
    return this.phase !== 'idle';
  }
}
