import {
  HEAVY,
  LOCK_GAP,
  LOCK_TICKS,
  SHOCK_KNOCK,
  SHOCK_TICKS,
  DAZE_TICKS,
  GUARD_PUSH,
  OPEN_KNOCK,
  OPEN_TICKS,
} from '../constants/blade';
import { STUMBLE_KNOCK, STUMBLE_TICKS } from '../constants/movement';
import { PLAYER_R, TICK_HZ } from '../constants/core';
import { HEADSHOT } from '../constants/guns';
import {
  GLORY_DASH,
  PUNCHES,
  TAILS,
  PUNCH_HITS,
  PUNCH_MEMORY,
  PUNCH_STUN,
} from '../constants/health';
import { FAN, SHELL_R } from '../boss/acts';
import { warded } from '../boss/ward';
import { crossing, knock, limbOf, sting, strike, swingOf } from '../blade';
import { felled } from '../gun';
import { parries, wards } from '../gun/guard';
import { forward, stumble } from '../physics';
import { wave } from '../plasma';
import { FRAG, HEAD_TEXT } from '../protocol/text';
import type { ServerText } from '../protocol/text';
import { beam } from '../rail';
import { LINK_HULL, drain, hold } from '../tesla/link';
import { slashed, struck } from '../rover/hits';
import { CUT, FALL } from '../types';
import { ray } from '../world';
import { SEATS, FREE, pick } from './shared';
import { reap } from './sickle';
import { bared, opens, sways, turned } from './caves/ward';
import { headOn } from '../headshot/line';
import type { Player } from './shared';
import type { Room } from '../room';

/** How far under his feet a player drawn into a saber lock must find a floor, metres. */
const SOLE = 0.6;

/**
 * The two of a saber lock close in on each other to LOCK_GAP, each half the way, over the lock's first
 * GLORY_DASH ticks (act() in gun.ts), so that they are where they are drawn. One with no floor there (a
 * gap between two roofs) stays where he is.
 */
const close = (room: Room, a: Player, b: Player): void => {
  const [dx, dz] = [b.state.x - a.state.x, b.state.z - a.state.z];
  const d = Math.hypot(dx, dz);
  const size = ((room.kit(a).size ?? 1) + (room.kit(b).size ?? 1)) / 2;
  const by = (d - LOCK_GAP * size) / 2;
  if (d < 1e-6 || by <= 0) {
    return;
  }
  for (const [{ state: q }, way] of [
    [a, by / d],
    [b, -by / d],
  ] as const) {
    const [x, z] = [dx * way, dz * way];
    if (ray(room.world, [q.x + x, q.y + 0.1, q.z + z], [0, -1, 0], SOLE) < SOLE) {
      const v = TICK_HZ / GLORY_DASH;
      [q.vx, q.vz] = [Math.fround(x * v), Math.fround(z * v)];
    }
  }
};

/**
 * Whether the katana's guard of `foe` stops the cut of `p` (the user, 2026-12-26; gun/guard.ts): a
 * charged cut goes through. Fresh, it parries: the cut ends and `p` stumbles back, open; else `foe`
 * is pushed back a little. A boss's cut is stopped, but he never stumbles for it. All are told, to
 * see and hear it.
 */
const fend = (room: Room, p: Player, foe: Player): boolean => {
  if (turned(room, foe, p)) {
    return true;
  }
  if (p.state.heavy || !wards(foe.state, p.state)) {
    return false;
  }
  const [dx, dz] = [foe.state.x - p.state.x, foe.state.z - p.state.z];
  const d = Math.hypot(dx, dz) || 1;
  const parry = parries(foe.state);
  if (parry && room.ctf.boss?.boss !== p.info.id) {
    [p.state.swing, p.state.charge, p.state.chain] = [0, 0, false];
    stumble(p.state, -dx / d, -dz / d, OPEN_TICKS, OPEN_KNOCK);
    opens(room, p, OPEN_TICKS);
    [p.state.zap, p.by] = [true, foe.info.id];
  } else if (!parry) {
    foe.state.vx = Math.fround((dx / d) * GUARD_PUSH);
    foe.state.vz = Math.fround((dz / d) * GUARD_PUSH);
  }
  const text = JSON.stringify({
    t: 'fend',
    by: p.info.id,
    who: foe.info.id,
    ...(parry && { parry }),
  } satisfies ServerText);
  room.players().forEach(q => q.conn.send(text));
  return true;
};

/** The close and the rail weapons: blade cuts, punches and the rail gun's bolt. */
export const striking = {
  /**
   * A cut of `p` struck at the view tick `view`: every enemy it reaches as `p` drew him is hit
   * (`strike`), and the `hits` count goes up once. Each takes the cut's hp; one it does not put
   * down is shocked: a stumble of SHOCK_TICKS thrown SHOCK_KNOCK m/s the way the blade throws him, with
   * `zap`, and `by` the attacker. A shock drops no flag. One it puts down loses the limb the blade
   * crosses where `p` drew him (`limbOf`). An enemy vehicle's hull the cut meets (slashed(), where
   * `p` drew it) takes the cut's hp, and its crew none of it.
   */
  cut(this: Room, p: Player, view: number | undefined): void {
    if (p.state.railed) {
      reap(this, p, view);
      return;
    }
    if (!p.state.wield && (!p.state.blade || p.state.fists)) {
      this.punch(p, view);
      return;
    }
    if (p.state.cut === CUT.ARC_L || p.state.cut === CUT.ARC_R) {
      // The Dictator's go in a fan of three under half his bar (boss/acts.ts FAN).
      const boss = this.ctf.boss;
      const fan = boss?.boss === p.info.id && boss.enraged() ? [0, 1, -1] : [0];
      fan.forEach((k, n) => {
        const arc = wave({ ...p.state, yaw: p.state.yaw + k * FAN }, p.info.team);
        this.shoot(p, view, { ...arc, id: (arc.id + n) & 255 });
      });
      return;
    }
    // The hulls it meets take the cut; their crews are behind them.
    const cars = this.hulls(p.info.team, view).filter(([r]) =>
      slashed(this.world, r, p.state, swingOf(p.state)),
    );
    const crew = cars.flatMap(([, k]) => SEATS.map(s => this.rovers[k][s]));
    const seen = strike(this.world, p.state, this.enemies(p, view)).filter(
      s => !crew.includes(s.id),
    );
    let foes = this.players().filter(q => seen.some(s => s.id === q.info.id));
    // A foe whose own cut meets this one locks blades with him instead (crossing()), unless
    // either still rests from a lock (LOCK_REST): no two locks in a row.
    const locked = foes.find(
      q =>
        !p.state.rest &&
        !q.state.rest &&
        crossing(p.state, { ...q.state, ...pick(seen.find(s => s.id === q.info.id)!) }),
    );
    if (locked) {
      for (const [a, b] of [
        [p, locked],
        [locked, p],
      ]) {
        Object.assign(a.state, { ...FREE, lock: LOCK_TICKS, foe: b.info.id, pressed: true });
        Object.assign(a.state, { swing: 0, charge: 0, stun: 0, zap: false, vx: 0, vz: 0 });
      }
      close(this, p, locked);
      foes = foes.filter(q => q !== locked);
    }
    foes = foes.filter(foe => !fend(this, p, foe));
    if (!foes.length && !cars.length) {
      return;
    }
    p.state.hits = (p.state.hits + 1) & 255;
    for (const [, k] of cars) {
      this.hurt(this.rovers[k], swingOf(p.state).hp, p.info.id, p.info.team);
    }
    for (const foe of foes) {
      this.acid(foe, p);
      const drawn = seen.find(s => s.id === foe.info.id)!;
      const hp = this.tally(foe, swingOf(p.state).hp * this.kit(p).blade * bared(this, foe));
      if (this.harm(foe, hp, p, FRAG.BLADE, felled(FALL.STRUCK, ...knock(p.state)))) {
        foe.state.lost = limbOf(p.state, drawn);
      } else if (sways(this, foe, SHOCK_TICKS)) {
        const [dx, dz] = knock(p.state);
        stumble(foe.state, dx, dz, SHOCK_TICKS, SHOCK_KNOCK * (p.state.heavy ? HEAVY : 1));
        foe.state.daze = Math.max(foe.state.daze ?? 0, DAZE_TICKS);
        foe.state.zap = true;
        foe.by = p.info.id;
      }
    }
  },

  /**
   * A punch of `p` struck at the view tick `view`: every enemy its blow (PUNCHES by `cut`) reaches
   * as `p` drew him (the strike test, with the blow's reach and arc) is hit; the `hits` count goes
   * up once. A jab or a cross takes half a point, 1 hp every PUNCH_HITS of them; a hook or a lunge a
   * whole one. The PUNCH_STUN-th blow he takes with no more than PUNCH_MEMORY ticks between two, or
   * a blow with a `knock`, stuns him as a tackle does: a stumble thrown the way `p` faces (`knock`
   * times as hard), the flag dropped, `by` the puncher. The xeno's swings (TAILS) take their
   * whole `hp` and never stun: its claws XENO_CLAW, its tail as hard as it charged (sting()).
   */
  punch(this: Room, p: Player, view: number | undefined): void {
    // The xeno's claws and tail: their own table and frag, and they never stun.
    const xeno = this.kit(p).xeno;
    const blow = xeno
      ? { ...swingOf(p.state, TAILS), hp: sting(p.state), knock: 0 }
      : (PUNCHES[p.state.cut ?? 0] ?? PUNCHES[0]);
    const seen = strike(this.world, p.state, this.enemies(p, view), blow);
    const { boss } = this.ctf;
    if (!xeno && boss && warded(boss) && !seen.some(s => s.id === boss.boss)) {
      // Fists stop at the Dictator's shell: a blow on its stones is one on him. The blades and the
      // claws reach him over them.
      const him = this.enemies(p, view).filter(s => s.id === boss.boss);
      const reach = blow.reach + SHELL_R - PLAYER_R;
      seen.push(...strike(this.world, p.state, him, { reach, arc: blow.arc }));
    }
    const foes = this.players().filter(
      q => seen.some(s => s.id === q.info.id) && !turned(this, q, p),
    );
    if (!foes.length) {
      return;
    }
    p.state.hits = (p.state.hits + 1) & 255;
    for (const foe of foes) {
      this.acid(foe, p);
      const fresh = this.ticks - (foe.punched ?? -Infinity) <= PUNCH_MEMORY;
      foe.blows = xeno ? 0 : (fresh ? (foe.blows ?? 0) : 0) + 1;
      foe.punched = this.ticks;
      if (!blow.hp) {
        foe.bruise = ((foe.bruise ?? 0) + 1) % PUNCH_HITS;
      }
      const fell = felled(FALL.STRUCK, ...forward(p.state.yaw));
      if (
        (blow.hp || !foe.bruise) &&
        this.harm(foe, blow.hp || 1, p, xeno ? FRAG.CLAW : FRAG.FIST, fell)
      ) {
        continue;
      }
      const throws = !xeno && (blow.knock || foe.blows >= PUNCH_STUN);
      if (throws && !sways(this, foe, STUMBLE_TICKS)) {
        continue;
      }
      foe.state.daze = Math.max(foe.state.daze ?? 0, DAZE_TICKS);
      if (throws) {
        foe.blows = 0;
        this.drop(foe.info.id);
        const [dx, dz] = forward(p.state.yaw);
        stumble(foe.state, dx, dz, STUMBLE_TICKS, STUMBLE_KNOCK * (blow.knock || 1));
        foe.state.zap = false;
        foe.by = p.info.id;
      }
    }
  },

  /**
   * The rail gun's bolt of `p` at the view tick `view`: the first enemy it enters as `p` drew him is
   * hurt the faster the longer it holds him (tesla/link.ts), a hit counted for each hp. It neither
   * slows nor shocks: the ring does. An enemy vehicle's hull is held the same way, takes LINK_HULL of
   * it, and shields who is behind it.
   */
  rail(this: Room, p: Player, view: number | undefined): void {
    if (this.kit(p).hunter) {
      this.shoulder(p, view);
      return;
    }
    const { o, d, t, hit } = beam(this.world, p.state, this.enemies(p, view));
    // An enemy hull before the body or the wall takes the bolt.
    const [s, k] = this.hulls(p.info.team, view).reduce(
      (best, [r, n]) => {
        const u = struck(r, o, d, best[0]);
        return u < best[0] ? [u, n] : best;
      },
      [t, -1],
    );
    if (s < t) {
      // Hulls are held as -1, -2…: no player's id.
      p.link = hold(p.link, -1 - k, this.ticks);
      const hp = drain(p.link, LINK_HULL);
      if (hp) {
        p.state.hits = (p.state.hits + 1) & 255;
        this.hurt(this.rovers[k], hp, p.info.id, p.info.team);
      }
      return;
    }
    const foe = this.players().find(q => q.info.id === hit?.id);
    if (foe && hit && !turned(this, foe, p)) {
      p.link = hold(p.link, foe.info.id, this.ticks);
      // Held on his head (as `p` drew him), it drains HEADSHOT times as fast (the user, 2026-12-09).
      const head = headOn(hit, o, d, PLAYER_R);
      const hp = drain(p.link, head ? HEADSHOT : 1);
      if (hp) {
        p.state.hits = (p.state.hits + 1) & 255;
        if (head) {
          p.conn.send(HEAD_TEXT);
        }
        this.fry(foe, p, hp);
      }
    }
  },
};
