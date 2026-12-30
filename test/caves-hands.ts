// Test helper: the hands of the machine that plays the caves (caves-run.ts), a middling newcomer's. The bots' feet
// find the way and make the leaps; what he hears, sees and aims at is here, slower and less true than theirs.
import { Bot } from '../src/shared/bot';
import { armsOf, calm } from '../src/shared/bot/arsenal';
import type { Arm } from '../src/shared/bot/arsenal';
import { BLADE, GUARD } from '../src/shared/bot/constants';
import { flat, keysFor, toward, turn } from '../src/shared/bot/geometry';
import type { Intent, Seen, Sight } from '../src/shared/bot/types';
import { PLAYER_R, TICK_HZ } from '../src/shared/constants/core';
import { CEILING } from '../src/shared/constants/health';
import { since } from '../src/shared/halberd';
import type { Duel } from '../src/shared/caves/chief/state';
import { ATTACKS } from '../src/shared/halberd/data';
import { overhead } from '../src/shared/physics/state';
import { eyeHeight, floorAt, forward, norm } from '../src/shared/physics';
import { aimedAt, tallOf } from '../src/shared/survival/crawler/body';
import { KEY } from '../src/shared/types';
import type { PlayerState } from '../src/shared/types';
import { hidden } from '../src/shared/world';
import { Dodges } from './caves-dodge';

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
/**
 * A halberd's blow at him (2026-12-30; before, he took each where he stood, and a guard was beaten by cutting him first): the share
 * of them he sees coming, the ticks he takes to, and metres past its reach he makes for, with a dash. With a katana, the share of
 * those he waits for with his guard instead, up so many ticks before it strikes.
 */
const DUCK = { share: 0.7, react: 15, clear: 0.7, parry: 0.4, early: 5 };
/** Metres off the guards' chief at which he bides his time with a blade in hand, until that one has struck or is open. */
const BIDE = 4;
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
  /** The tick he starts out of the blow that comes at him, Infinity when he does not see it, and who struck when. */
  private ducks = Infinity;
  private struck = -1;
  private guards = false;
  /** Which way round a man with a halberd he goes. */
  private circle = 1;
  /** The guards' chief's special attacks, as they are on the screen: caves-run.ts tells. */
  public duel?: Duel;
  private readonly dodges: Dodges;
  /** Whether he goes on by his way in a fight, shooting as he goes: for a pack he needs, or onto the ground of the fight. */
  public errand = false;

  public constructor(seed: number) {
    this.feet = new Feet(1000 + seed, 3);
    this.rnd = rolls(seed * 7919);
    this.dodges = new Dodges(this.rnd);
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
    // The best he has found: the marine's rifle or the Hunter's wrist laser, before the pistol.
    const { hunter, ninja } = s.kit ?? {};
    const ammo = guns.filter(a => a.has(p, d));
    const rifle = hunter || ninja ? undefined : ammo.find(a => a.keys === RIFLE);
    // The laser comes first of the Hunter's guns (bot/arsenal.ts).
    const gun = rifle ?? ammo.find(a => a.keys !== RIFLE);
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
    const dir = this.errand ? wayOf(walk) : undefined;
    return this.fight(
      s,
      q,
      d,
      arm,
      yaw,
      pitch,
      dir === undefined ? undefined : norm(way.yaw + dir),
    );
  }

  private toward(yaw: number, to: number, free = false): number {
    const off = turn(yaw, to);
    return free || Math.abs(off) <= TURN ? to : norm(yaw + Math.sign(off) * TURN);
  }

  private fight(
    s: Sight,
    q: PlayerState,
    d: number,
    arm: Arm,
    yaw: number,
    pitch: number,
    on?: number,
  ): Intent {
    const p = s.me.state;
    const blade = arm.keys === BLADE || arm.far < REACH;
    const since = this.ticks - this.since - REACT;
    if (since % AIM.wander === 0) {
      this.err(since < AIM.settles ? AIM.off : AIM.settled);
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
    const chief = q.halberd && this.duel;
    const out =
      (chief &&
        this.dodges.keys(s, chief, q, look, dir =>
          dir === undefined ? this.round(s, look, 0) : this.step(s, look, dir),
        )) ||
      this.duck(s, q, d, look);
    if (out) {
      return { keys: keys | out, yaw: look, pitch: tilt };
    }
    if (on !== undefined) {
      const near = !blade || d < REACH;
      const pulls = near && ready && (arm.taps ? this.ticks % 12 < 6 : !blade || this.ticks & 1);
      return { keys: keys | this.step(s, look, on) | (pulls ? FIRE : 0), yaw: look, pitch: tilt };
    }
    if (blade) {
      const wait = chief && this.dodges.waits(chief, q) && d < BIDE + 1;
      if (wait) {
        return {
          keys: keys | (d < BIDE ? this.round(s, look, 0) : 0),
          yaw: look,
          pitch: tilt,
        };
      }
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
    keys |= q.halberd
      ? d < PRESSED + 1
        ? this.round(s, look, d)
        : this.step(s, look, aside)
      : d < PRESSED
        ? this.step(s, look, back) || this.step(s, look, away) || this.step(s, look, aside)
        : this.step(s, look, aside);
    return { keys, yaw: look, pitch: tilt };
  }

  /**
   * The keys that keep him off a man with a halberd, `d` metres off (2026-12-30): round him rather than back and back, into the
   * dead end that is behind him sooner or later; the way with the most ground before him, the one he is on when they are alike.
   */
  private round(s: Sight, look: number, d: number): number {
    const { x, z, y } = s.me.state;
    const free = (dir: number) => {
      const [dx, dz] = forward(dir);
      let r = 1;
      while (r <= 6 && Math.abs(floorAt(s.world, x + dx * r, z + dz * r, y + 0.6) - y) < 0.7) {
        r++;
      }
      return r;
    };
    const turns = d < 4 ? [2.2, 2.7, 3.14] : [1.4, 1.9, 2.4];
    let [best, most] = [0, -Infinity];
    for (const way of [1, -1]) {
      for (const a of turns) {
        const dir = norm(look + way * a);
        const worth = free(dir) + (way === this.circle ? 1.5 : 0);
        if (worth > most) {
          [best, most] = [dir, worth];
        }
      }
    }
    this.circle = turn(look, best) > 0 ? 1 : -1;
    return this.step(s, look, best);
  }

  /** The keys out of the reach of a halberd that comes down at him, 0 for none. */
  private duck(s: Sight, q: PlayerState, d: number, look: number): number {
    const past = q.halberd ? since(q) : -1;
    if (past < 0) {
      this.struck = -1;
      return 0;
    }
    // A new blow: he sees it coming or not.
    if (this.struck < 0 || past < this.struck) {
      this.ducks = this.rnd() < DUCK.share ? this.ticks + DUCK.react : Infinity;
      this.guards = !!s.kit?.ninja && !!s.me.state.wield && this.rnd() < DUCK.parry;
    }
    this.struck = past;
    const { strike, reach } = ATTACKS[q.cut ?? 0];
    if (this.ticks < this.ducks || past > strike || d > reach + PLAYER_R + DUCK.clear) {
      return 0;
    }
    const { state: p } = s.me;
    // His own cut must be over by then, and no other asked for.
    const up = strike - DUCK.early;
    this.guards &&= !p.chain && (p.swing ?? 0) <= Math.max(0, up - past);
    if (this.guards && d < reach + PLAYER_R) {
      return past >= up ? GUARD : BLADE;
    }
    const away = toward(q.x, q.z, p.x, p.z);
    const side = norm(away + (this.side * Math.PI) / 3);
    const way = this.step(s, look, away) || this.step(s, look, side);
    return way && way | (this.ticks - this.ducks < 2 ? DASH : 0);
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
