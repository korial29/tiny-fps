// Test helper: the hands of the machine that plays the caves (caves-run.ts), a middling newcomer's. The bots' feet
// find the way and make the leaps; what he hears, sees and aims at is here, slower and less true than theirs.
import { Bot } from '../src/shared/bot';
import { armsOf, calm } from '../src/shared/bot/arsenal';
import type { Arm } from '../src/shared/bot/arsenal';
import { BLADE } from '../src/shared/bot/constants';
import { flat, keysFor, toward, turn } from '../src/shared/bot/geometry';
import type { Intent, Seen, Sight } from '../src/shared/bot/types';
import { TICK_HZ } from '../src/shared/constants/core';
import { CEILING } from '../src/shared/constants/health';
import { overhead } from '../src/shared/physics/state';
import { eyeHeight, floorAt, forward, norm } from '../src/shared/physics';
import { aimedAt, tallOf } from '../src/shared/survival/crawler/body';
import { KEY } from '../src/shared/types';
import type { PlayerState } from '../src/shared/types';
import { hidden } from '../src/shared/world';

/** Ticks before he answers a foe he has just noticed, and radians he turns a tick at most (180 degrees a second). */
const [REACT, TURN] = [Math.round(0.35 * TICK_HZ), Math.PI / TICK_HZ];
/** He sees that far, that wide of his look (half the screen), and hears one that moves within HEAR all round, metres: over the roof too. */
const [SEE, WIDE, HEAR] = [24, 0.8, 20];
/** His aim: ticks it is late on a foe, radians it is off by at first and once settled, and ticks between two wanders. */
const AIM = { late: 7, off: 0.13, settled: 0.05, settles: 45, wander: 22 };
/** Metres of a foe within which he backs away with a gun in hand, and a blade reaches. */
const [PRESSED, REACH] = [6, 2.3];
/** Metres within which he takes the blade against a foe though he has something to shoot or throw, once it is out and else. */
const [CUT_OUT, CUT_IN] = [2.6, 1.5];
/** Metres past which the Hunter takes the harpoon, slow and deadly, before the pistol. */
const THROW = 6;
/** Ticks he strafes one way, at least. */
const STRAFE = 40;

/** From this id on, an egg of the wall (caves-run.ts), and how near he shoots at one from, metres. */
export const EGG = 200;
const UP_TO = 2.5;

const { FORWARD, BACK, LEFT, RIGHT, SPRINT, DASH, FIRE, FISTS, RIFLE } = KEY;
const WAYS = FORWARD | BACK | LEFT | RIGHT;

/** The way `keys` move from the look, a turn off it. */
const wayOf = (keys: number): number | undefined => {
  const [f, l] = [+!!(keys & FORWARD) - +!!(keys & BACK), +!!(keys & LEFT) - +!!(keys & RIGHT)];
  return f || l ? Math.atan2(l, f) : undefined;
};

/** The height over its feet he aims at: the middle of a body that hangs under a ceiling, else the chest. */
const middle = (q: PlayerState): number => (overhead(q) ? CEILING.H / 2 : aimedAt(q, 1.1));

/** Mulberry32: a run's own draws, the same for the same seed. */
const rolls = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
};

/** The bots' feet, their leg told: on one, the run-up and the leap are theirs. */
class Feet extends Bot {
  public get leg(): boolean {
    return !!this.steps[this.step]?.leg;
  }
}

export class Hands {
  /** The foe he fights, an id, -1 for none; since when, in ticks. */
  public foe = -1;
  private since = 0;
  private lost = 0;
  private ticks = 0;
  private readonly feet: Feet;
  private readonly rnd: () => number;
  /** Where the foe was, tick by tick, AIM.late of them. */
  private trail: [number, number, number][] = [];
  private off: [number, number] = [0, 0];
  private side = 1;
  private turned = 0;

  public constructor(seed: number) {
    this.feet = new Feet(1000 + seed, 3);
    this.rnd = rolls(seed * 7919);
  }

  /** The foes he makes out from where he stands, looking along `yaw`. */
  private notices(s: Sight, yaw: number, foes: readonly Seen[]): Seen[] {
    const p = s.me.state;
    const eye = [p.x, p.y + eyeHeight(p), p.z] as const;
    return foes.filter(({ id, state: q }) => {
      const d = flat(p.x, p.z, q.x, q.z);
      const ahead = Math.abs(turn(yaw, toward(p.x, p.z, q.x, q.z))) < WIDE;
      return (
        d < SEE &&
        (id === this.foe || ahead || Math.hypot(d, q.y - p.y) < HEAR) &&
        !hidden(s.world, [...eye], [q.x, q.y + middle(q), q.z])
      );
    });
  }

  private pick(s: Sight, yaw: number, foes: readonly Seen[]): PlayerState | undefined {
    const p = s.me.state;
    const far = (o: Seen) => Math.hypot(o.state.x - p.x, o.state.y - p.y, o.state.z - p.z);
    const seen = this.notices(s, yaw, foes).sort((a, b) => far(a) - far(b));
    const [near] = seen;
    const his = seen.find(o => o.id === this.foe);
    this.lost = his ? 0 : this.lost + 1;
    // He leaves the one he fights for another much nearer only.
    if (near && (!his || (near !== his && far(near) < far(his) / 2))) {
      // One more of a fight he is in is answered sooner.
      this.since = this.ticks - (this.foe >= 0 ? REACT / 2 : 0);
      [this.foe, this.trail, this.lost] = [near.id, [], 0];
      this.err(AIM.off);
      return near.state;
    }
    if (!his && this.lost > TICK_HZ / 2) {
      this.foe = -1;
    }
    return his?.state;
  }

  private err(by: number): void {
    this.off = [(this.rnd() * 2 - 1) * by, (this.rnd() * 2 - 1) * by * 0.6];
  }

  /** The weapon he takes in hand against one `d` metres off. */
  private arm(s: Sight, d: number, was: number): Arm {
    const p = s.me.state;
    const arms = armsOf(s.kit);
    const [blade, ...guns] = arms;
    if (blade.has(p, 0) && d < (was & BLADE ? CUT_OUT : CUT_IN)) {
      return blade;
    }
    // The best he has found: the rifle, or the harpoon from afar, before the pistol.
    const { hunter, ninja } = s.kit ?? {};
    const ammo = guns.filter(a => a.has(p, d));
    const rifle = hunter || ninja ? undefined : ammo.find(a => a.keys === RIFLE);
    const harpoon = hunter && d > THROW ? ammo.find(a => a.keys === 0) : undefined;
    const gun = rifle ?? harpoon ?? ammo.find(a => a.keys !== RIFLE);
    return gun ?? (blade.has(p, 0) ? blade : calm(s.kit, p));
  }
  private keys = 0;

  /** His input: on his way while nobody is seen, else he turns to the nearest and fights him where he stands. */
  public press(s: Sight, yaw: number, pitch: number, foes: readonly Seen[]): Intent {
    this.ticks++;
    const p = s.me.state;
    const way = this.feet.think({ ...s, others: [s.me] });
    const leg = this.feet.leg || !p.ground;
    const q = this.pick(s, yaw, foes);
    const walk = way.keys & ~(DASH | FIRE | KEY.SPECIAL | BLADE | FISTS | RIFLE | KEY.RAIL);
    const d = q ? flat(p.x, p.z, q.x, q.z) : Infinity;
    const arm = this.arm(s, d, this.keys);
    this.keys = arm.keys;
    if (!q || this.ticks - this.since < REACT || (leg && !p.ground)) {
      // He does not know the way: he walks it, but for what a leap asks.
      const yawed = this.toward(yaw, way.yaw, leg);
      const dir = wayOf(walk);
      const turning = Math.abs(turn(yawed, way.yaw)) > 0.1;
      const keys = leg
        ? turning && p.ground
          ? 0
          : walk
        : (walk & ~(WAYS | SPRINT)) | (dir === undefined ? 0 : keysFor(yawed, norm(way.yaw + dir)));
      return { keys: keys | arm.keys, yaw: yawed, pitch: 0 };
    }
    return this.fight(s, q, d, arm, yaw, pitch);
  }

  private toward(yaw: number, to: number, free = false): number {
    const off = turn(yaw, to);
    return free || Math.abs(off) <= TURN ? to : norm(yaw + Math.sign(off) * TURN);
  }

  private fight(s: Sight, q: PlayerState, d: number, arm: Arm, yaw: number, pitch: number): Intent {
    const p = s.me.state;
    const blade = arm.keys === BLADE || arm.far < REACH;
    const on = this.ticks - this.since - REACT;
    if (on % AIM.wander === 0) {
      this.err(on < AIM.settles ? AIM.off : AIM.settled);
    }
    this.trail.push([q.x, q.y + middle(q), q.z]);
    if (this.trail.length > AIM.late) {
      this.trail.shift();
    }
    // Where he was, on his way as far as he makes it out.
    const [x, y, z] = this.trail[0];
    const t = arm.speed ? (0.6 * d) / arm.speed : 0;
    const [tx, ty, tz] = [x + q.vx * t, y + q.vy * t, z + q.vz * t];
    const flatTo = Math.max(0.3, flat(p.x, p.z, tx, tz));
    const look = this.toward(yaw, norm(toward(p.x, p.z, tx, tz) + this.off[0]));
    const up = Math.atan2(ty - p.y - eyeHeight(p), flatTo) + this.off[1];
    const tilt = pitch + Math.max(-TURN, Math.min(TURN, up - pitch));
    const half = Math.atan2(0.45, flatTo);
    const ready =
      Math.abs(turn(look, toward(p.x, p.z, tx, tz))) < half + 0.06 &&
      Math.abs(tilt - up) < Math.atan2(tallOf(q) / 2, flatTo) + 0.06;
    let keys = arm.keys;
    if (blade) {
      const near = Math.hypot(d, q.y - p.y) < (arm.keys === BLADE ? REACH : arm.far);
      keys |=
        near && Math.abs(turn(look, toward(p.x, p.z, q.x, q.z))) < 0.7 && this.ticks & 1 ? FIRE : 0;
      const at = toward(p.x, p.z, q.x, q.z);
      // In to cut, and back out while the blade comes round.
      keys |=
        d > REACH * 0.7
          ? this.step(s, look, at)
          : p.swing
            ? this.step(s, look, norm(at + Math.PI))
            : 0;
      return { keys, yaw: look, pitch: tilt };
    }
    // A pistol's trigger is let go between two shots, the others' held.
    keys |= ready && (!arm.taps || this.ticks % 12 < 6) ? FIRE : 0;
    if (this.foe >= EGG) {
      // It does not hit back: he walks up to it.
      return {
        keys: keys | (d > UP_TO ? this.step(s, look, toward(p.x, p.z, q.x, q.z)) : 0),
        yaw: look,
        pitch: tilt,
      };
    }
    const back = norm(look + Math.PI);
    if (this.ticks > this.turned) {
      [this.side, this.turned] = [-this.side, this.ticks + STRAFE * (1 + this.rnd())];
    }
    const aside = norm(look + (this.side * Math.PI) / 2);
    const away = norm(back - (this.side * Math.PI) / 4);
    keys |=
      d < PRESSED
        ? this.step(s, look, back) || this.step(s, look, away) || this.step(s, look, aside)
        : this.step(s, look, aside);
    return { keys, yaw: look, pitch: tilt };
  }

  /** The keys of a step along `dir`, none where the floor ends. */
  private step({ world, me: { state: p } }: Sight, look: number, dir: number): number {
    const [x, z] = forward(dir);
    const lands = [0.8, 1.6].every(r => {
      const y = floorAt(world, p.x + x * r, p.z + z * r, p.y + 0.6);
      return Math.abs(y - p.y) < 0.7;
    });
    return lands ? keysFor(look, dir) : 0;
  }
}
