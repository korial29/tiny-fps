import {
  ARC_KNOCK,
  CUTS,
  FLOOR_TICKS,
  PARRY_SIDE,
  PARRY_WIDE,
  SHIELD_TELL,
} from '../constants/blade';
import {
  HARPOON,
  DISK,
  DISK_RETURN,
  DISK_HP,
  DISK_REACH,
  DISK_SPEED,
  NADE_HP,
  NADE_R,
  PLASMA_HP,
  PLASMA_MAX,
  MISSILE_R,
  GUN_RANGE,
  NADE,
  RIFLE_RANGE,
  RIFLE_HITS,
  BOLT_GRAZE,
  BOLT_HP,
  boltKind,
  HEADSHOT,
} from '../constants/guns';
import { PLAYER_R, TICK_HZ, VEHICLE } from '../constants/core';
import { FLAK_HP, FLAK_PELLET, FLAK_RANGE, FLAK_SHARD, PELLET_RANGE } from '../flak/constants';
import { ricochet } from '../flak/bounce';
import { flakOf } from '../flak/shells';
import { ROCKET_BLAST, ROCKET_HP } from '../rocket/constants';
import { soar } from '../rocket/flight';
import { rocketOf } from '../rocket/shells';
import { CHEST, limbOf, roll } from '../blade';
import { felled } from '../gun';
import { shields } from '../gun/shield';
import { eyeHeight, heightOf, stumble } from '../physics';
import { PLASMA_LAG, fly, launch, loft, radiusOf, stepOf, toss } from '../plasma';
import type { Flying } from '../plasma';
import { FRAG, HEAD_TEXT } from '../protocol/text';
import {
  arrowKind,
  BOMB_HP,
  HOOK,
  HOOKED,
  HOOK_BACK,
  SMOKE_TICKS,
  ninjaKind,
} from '../ninja/constants';
import { burstOf, pieceOf, shred } from '../survival/limbs';
import { headOn } from '../headshot/line';
import { FALL, LIMB, MODE } from '../types';
import { armOfBall } from './arm';
import { maim } from './maim';
import { pierceHp } from './wounds';
import { flyOn, gripHp, reel, turnBack } from './hook';
import type { Player } from './shared';
import { squashed } from './caves/squashed';
import { shrugs, sways, tellFend, turned } from './caves/ward';
import type { Room } from '../room';

/**
 * Whether a hit of the flight `b` is an aimed shot's, which a hit on the head doubles (HEADSHOT): any
 * but an arc, a flak shard or pellet and the kusarigama's chain (whose grip never takes the last
 * point). Blasts never get here: a grenade's or a rocket's burst is boom()'s.
 */
const aimedKind = (b: Flying): boolean => !b.arc && !flakOf(b) && b.power !== HOOK;

/** The plasma balls: firing them, flying them step by step, and the katana's deflection. */
export const shooting = {
  /**
   * A shot of `p` went off at the view tick `view`: its ball (or the arc `b` of an ARC cut) starts
   * where `p` saw it start, flown on by his lag (the view tick to now, at most PLASMA_LAG ticks)
   * against the others as they are now. Past PLASMA_MAX balls in flight, the oldest bursts. A
   * grenade (lob()) is flown on the same way, a tick of its arc at a time, and the rocket launcher's and
   * the ninja's arrows.
   */
  shoot(this: Room, p: Player, view = 0, b?: Flying): void {
    // The Hunter's gun shoots his harpoon, his pistol (`sided`) plasma as the marine's.
    b ??= launch(p.state, p.info.team, this.kit(p).hunter && !p.state.sided);
    // Ticks back, on the u16 circle; a view ahead of now is no lag.
    const lag = (this.ticks - view + 0x10000) % 0x10000;
    this.balls.push(b);
    const ticks = Math.min(lag < 0x8000 ? lag : 0, PLASMA_LAG);
    if (b.power === NADE || rocketOf(b) || arrowKind(b.power)) {
      for (let k = 0; k < ticks && !b.burst; k++) {
        this.fly(b, 0);
      }
    } else {
      this.fly(b, ticks * stepOf(b));
    }
    const live = this.balls.filter(q => !q.burst);
    if (live.length > PLASMA_MAX) {
      live[0].burst = true;
    }
  },

  /**
   * Flies the ball `b` on by `m` metres: one that bursts on an enemy who is up takes its power in hp
   * from him, and counts a hit to its shooter. An arc takes its cut's hp; one it does not put down
   * is floored (FLOOR_TICKS, `zap`), thrown ARC_KNOCK m/s the way it flies, and drops the flag.
   * A grenade flies one tick of its arc whatever `m`, and its burst is a blast (boom()); one hit
   * for the shooter when it hurt an enemy or his vehicle. A ball an enemy vehicle's hull stops
   * (ram()) hurts the hull, not the crew behind it.
   */
  fly(this: Room, b: Flying, m: number): void {
    const peers = this.players();
    const foes = peers.filter(
      q => q.info.team !== b.team && !q.state.down && !(this.slots && q.state.mode === MODE.RIDE),
    );
    const by = peers.find(q => q.info.id === b.by);
    const o: [number, number, number] = [b.x, b.y, b.z];
    // A disc still out when its DISK_LOST ticks ran out is in its owner's hand again (gun.ts): the
    // one in flight is gone.
    if ((b.power === DISK || b.power === DISK_RETURN) && by && !by.state.clip) {
      b.burst = true;
      return;
    }
    if (b.returning || b.power === DISK_RETURN) {
      if (!by) {
        b.burst = true;
        return;
      }
      const target: [number, number, number] = [
        by.state.x,
        by.state.y + eyeHeight(by.state),
        by.state.z,
      ];
      const delta = target.map((v, i) => v - o[i]);
      const distance = Math.hypot(...delta);
      if (distance < 0.65) {
        // Caught: back in his hand, to be thrown again.
        b.burst = true;
        by.state.clip = 0;
        return;
      }
      [b.dx, b.dy, b.dz] = delta.map(v => v / distance) as [number, number, number];
      const travel = Math.min(distance, DISK_SPEED / TICK_HZ);
      [b.x, b.y, b.z] = [o[0] + b.dx * travel, o[1] + b.dy * travel, o[2] + b.dz * travel];
      b.power = DISK_RETURN;
      return;
    }
    // The kusarigama's chain on its way back, or on a wall.
    if (b.tied || b.power === HOOKED || b.power === HOOK_BACK) {
      reel(this, b, by);
      return;
    }
    if (b.power === NADE) {
      toss(
        this.world,
        b,
        foes.map(f => f.state),
      );
      this.ram(b, o);
      const r = b.missile ? MISSILE_R : NADE_R;
      if (b.smoke) {
        // Its burst hurts no one: a cloud, which the clients draw and the bots cannot see through.
        if (b.burst) {
          this.clouds.push({ x: b.x, y: b.y, z: b.z, left: SMOKE_TICKS });
        }
        return;
      }
      const arm = armOfBall(b, by && this.kit(by));
      // A ninja's bomb, not a missile from his seat in a vehicle.
      const most = by && this.kit(by).ninja && !b.missile ? BOMB_HP : NADE_HP;
      if (b.burst && this.boom([b.x, b.y, b.z], b.by, b.team, r, most, FRAG.NADE, arm) && by) {
        by.state.hits = (by.state.hits + 1) & 255;
      }
      return;
    }
    if (rocketOf(b)) {
      // A rocket or a grenade of the launcher: a tick whatever `m`, and its burst a blast too.
      soar(
        this.world,
        b,
        foes.map(f => f.state),
      );
      this.ram(b, o);
      if (
        b.burst &&
        this.boom(
          [b.x, b.y, b.z],
          b.by,
          b.team,
          ROCKET_BLAST,
          ROCKET_HP,
          FRAG.ROCKET,
          armOfBall(b, by && this.kit(by)),
        ) &&
        by
      ) {
        by.state.hits = (by.state.hits + 1) & 255;
      }
      return;
    }
    // A flak shard bounces off the brushes (flak/bounce.ts); the rest burst on the first.
    const bodies = foes.map(f => f.state);
    // An arrow falls as it flies: a tick of its curve whatever `m`.
    const hit = arrowKind(b.power)
      ? loft(this.world, b, bodies)
      : (b.power === FLAK_SHARD ? ricochet : fly)(this.world, b, m, bodies);
    const turnDiskBack = () => {
      if (b.power === DISK && (b.burst || b.left <= 0)) {
        b.returning = true;
        b.power = DISK_RETURN;
        b.burst = false;
        b.left = 1;
      }
      // The kusarigama's: a hull or a parry sends it back empty.
      if (b.power === HOOK && (b.burst || b.left <= 0)) {
        turnBack(this, b);
      }
    };
    const hull = this.ram(b, o);
    if (hull) {
      if (by) {
        by.state.hits = (by.state.hits + 1) & 255;
      }
      if (b.power === 0 || boltKind(b.power)) {
        // Rounds graze a hull: every VEHICLE.GRAZE on it (from anyone) take 1 hp; bolts every BOLT_GRAZE.
        const w = this.wear[this.rovers.indexOf(hull)];
        w.graze = (w.graze + 1) % (boltKind(b.power) ? BOLT_GRAZE : VEHICLE.GRAZE);
        if (!w.graze) {
          this.chip(hull, 1, b.by, b.team);
        }
      } else if (b.power === HARPOON || b.power === DISK) {
        this.chip(hull, this.pierce, b.by, b.team);
      } else if (ninjaKind(b.power)) {
        this.chip(hull, 1, b.by, b.team);
      } else if (flakOf(b)) {
        this.chip(hull, FLAK_HP, b.by, b.team);
      } else {
        this.chip(hull, b.arc ? CUTS[b.arc].hp : (b.power ?? 1) * PLASMA_HP, b.by, b.team);
      }
      turnDiskBack();
      return;
    }
    const foe = hit && foes[bodies.indexOf(hit)];
    if (!foe) {
      if (b.power === HOOK && (b.burst || b.left <= 0)) {
        flyOn(this, b, by);
        return;
      }
      turnDiskBack();
      return;
    }
    // The guards' chief behind his men, any of them shot at from outside their ground: what the blade cannot send aside ends on it (room/caves/ward.ts).
    const solid = b.arc || b.power === HOOK || b.power === DISK;
    if (solid ? turned(this, foe, by) : shrugs(this, foe, by)) {
      if (!solid) {
        this.deflect(foe, b, true);
      }
      turnDiskBack();
      return;
    }
    const dice = () => roll(this.ticks, b.by, b.id, foe.info.id);
    const met = shields(foe.state, b, this.kit(foe), dice);
    if (met) {
      // A katana or a shield knocks the kusarigama's chain away: none flies back.
      if (met === 'parry' && b.power !== HOOK) {
        this.deflect(foe, b);
      } else if (
        met === 'block' &&
        by &&
        this.ticks - (foe.stopped ?? -SHIELD_TELL) >= SHIELD_TELL
      ) {
        foe.stopped = this.ticks;
        tellFend(this, by, foe, false, true);
      }
      turnDiskBack();
      return;
    }
    if (by) {
      by.state.hits = (by.state.hits + 1) & 255;
    }
    // A xeno a shot puts down loses the limb it hit, burst (burstOf()). A Hunter's pistol
    // (`rips`) takes them all and the head (shred(), the user 2026-11-29); his disc does not. An
    // arrow or a harpoon severs the head or the limb it hit, nothing at the torso, on any class
    // (pieceOf(), the user 2026-12-10: the harpoon shredded before).
    const severs = b.power === HARPOON || arrowKind(b.power);
    // The weapon that fired it, whatever its owner holds now (room/arm.ts).
    const arm = armOfBall(b, by && this.kit(by));
    // An aimed shot of his own (no ball sent back) on the head: HEADSHOT, its shooter told first,
    // so that a frag told after it shows the kill's marker (the user, 2026-12-09).
    const reach = PLAYER_R + (b.power === DISK ? DISK_REACH : radiusOf(b));
    const head = !b.back && aimedKind(b) && headOn(foe.state, o, [b.dx, b.dy, b.dz], reach);
    if (head) {
      by?.conn.send(HEAD_TEXT);
    }
    const gun = (hp: number, back = b.back, rips = false, how: number = FRAG.GUN) => {
      // The laser rifle's counts it toward RIFLE_HITS instead.
      hp *= head && b.power !== 0 ? HEADSHOT : 1;
      // A zombie shot in the head goes down at once, the crawler on it with it (the user, 2026-12-12).
      // Rising from the ground, its head is the top of its crouching man's body (tallOf()).
      if (this.kit(foe).zombie && burstOf(foe.state, b.x, b.y, b.z) === LIMB.HEAD) {
        if (this.harm(foe, Infinity, by, how, felled(FALL.SHOT, b.dx, b.dz), arm)) {
          foe.state.lost = LIMB.HEAD;
        }
        return;
      }
      if (!this.shot(foe, hp, by, b.dx, b.dz, how, back, arm)) {
        return;
      }
      if (severs) {
        foe.state.lost = pieceOf(foe.state, b.x, b.y, b.z);
      } else if (rips && by && !back && this.kit(by).hunter) {
        shred(foe.state, false);
      } else if (this.kit(foe).xeno) {
        foe.state.lost = burstOf(foe.state, b.x, b.y, b.z);
      }
    };
    if (boltKind(b.power)) {
      gun(b.hp ?? BOLT_HP, false);
    } else if (ninjaKind(b.power)) {
      // The ninja's (the user, 2026-11-30): each kind its own hit; the kusarigama's hooks him.
      // An arrow's points are the ones it takes, whatever its archer's share (the user, 2026-12-24).
      gun(
        b.power === HOOK
          ? gripHp(foe.state, by?.state, this.kit(foe).frail, foe.halves)
          : pierceHp(b.power!, this.wounds),
        b.back || arrowKind(b.power),
      );
      if (b.power === HOOK) {
        turnBack(this, b, foe);
      }
    } else if (b.power === HARPOON || b.power === DISK) {
      // The harpoon's points are the ones it takes, as an arrow's.
      const bolt = b.power === HARPOON;
      gun(bolt ? pierceHp(HARPOON, this.wounds) : DISK_HP, b.back || bolt);
    } else if (b.power === 0) {
      // The laser rifle's: every RIFLE_HITS on him (from anyone, until he goes down) take 1 hp.
      // A head hit counts HEADSHOT of them, not more than one hp.
      const graze = (foe.graze ?? 0) + (head ? HEADSHOT : 1);
      foe.graze = graze % RIFLE_HITS;
      if (graze >= RIFLE_HITS || squashed(this, foe)) {
        const { hp } = foe.state;
        gun(1);
        maim(this, foe, b, arm, hp);
      }
    } else if (flakOf(b)) {
      // A flak shard or pellet: FLAK_HP of a gun's damage each, its own frag (FRAG.FLAK).
      gun(FLAK_HP, b.back, false, FRAG.FLAK);
    } else if (!b.arc) {
      // The pistol's plasma, plain or charged (PLASMA_HP a shot): some kits' (the Hunter's) hit harder.
      gun((b.power ?? 1) * PLASMA_HP * ((by && this.kit(by).pistol) || 1), b.back, true);
    } else if (
      this.harm(
        foe,
        this.tally(foe, CUTS[b.arc].hp * (by ? this.kit(by).blade : 1)),
        by,
        FRAG.BLADE,
        felled(FALL.STRUCK, b.dx, b.dz),
        arm,
      )
    ) {
      // The limb a blade would take along the arc's line, swung from a metre back on it.
      const from = by && { ...by.state, cut: b.arc, yaw: Math.atan2(-b.dx, -b.dz) };
      foe.state.lost = from
        ? limbOf(
            Object.assign(from, {
              x: b.x - b.dx,
              y: b.y - b.dy - CHEST * heightOf(from),
              z: b.z - b.dz,
              pitch: Math.asin(b.dy),
            }),
            foe.state,
          )
        : LIMB.NONE;
    } else if (sways(this, foe, FLOOR_TICKS)) {
      const n = Math.hypot(b.dx, b.dz) || 1;
      stumble(foe.state, b.dx / n, b.dz / n, FLOOR_TICKS, ARC_KNOCK);
      foe.state.zap = true;
      foe.by = b.by;
      this.ctf.drop(foe.state);
    }
    turnDiskBack();
  },

  /**
   * The katana of `p` met the ball `b`: it ends on the blade (its burst, no hit), and one as strong
   * leaves his eye along his look, or PARRY_WIDE of the time PARRY_SIDE off it to one side, his own
   * and his team's, its range full again. Its id runs on from his `shots` by 64 plus his parries: the
   * sum only grows, so it names no ball of his still in flight. `aside`: to one side whatever comes, never back.
   */
  deflect(this: Room, p: Player, b: Flying, aside = false): void {
    p.parries = ((p.parries ?? 0) + 1) & 255;
    const r = roll(this.ticks, b.by, b.id, p.info.id, p.parries);
    const wide = aside ? 1 : PARRY_WIDE;
    const yaw = p.state.yaw + (r < wide ? (r < wide / 2 ? -PARRY_SIDE : PARRY_SIDE) : 0);
    this.shoot(p, this.ticks, {
      ...launch({ ...p.state, yaw, rifled: false }, p.info.team),
      id: (p.state.shots + 64 + p.parries) & 255,
      power: b.power ?? 1,
      left:
        b.power === 0
          ? RIFLE_RANGE
          : b.power === FLAK_SHARD
            ? FLAK_RANGE
            : b.power === FLAK_PELLET
              ? PELLET_RANGE
              : GUN_RANGE,
      bounces: 0,
      back: true,
    });
  },
};
