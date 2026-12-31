import {
  AMMO_BACK,
  AMMO_PACK,
  DOWN_TICKS,
  PACK_BACK,
  PACK_HP,
  PACK_R,
  RAIL_CELL,
  RIFLE_CLIP,
} from '../constants/guns';
import {
  ARMOR_BACK,
  ARMOR_MAX,
  BOON_BACK,
  FURY_TICKS,
  SUPER_ARMOR,
  EXEC,
  XENO_FEED,
} from '../constants/health';
import {
  LOCK_HP,
  LOCK_KNOCK,
  LOCK_REST,
  LOCK_WAIT,
  SHOCK_KNOCK,
  SHOCK_TICKS,
} from '../constants/blade';
import { TICK_HZ } from '../constants/core';
import { STUMBLE_TICKS } from '../constants/movement';
import { felled, within } from '../gun';
import { SHURIKEN_MAX } from '../ninja/constants';
import { forward, stumble } from '../physics';
import { FRAG } from '../protocol/text';
import { refill } from '../rank';
import { PHASE, presses, reaches as atPost } from '../station';
import { modeOf } from '../mode';
import { isSurvival } from '../survival';
import { FALL, LIMB, MODE } from '../types';
import { infest } from '../survival/crawler/zombie';
import { platesOf, vestsOf } from '../world';
import { thrownDown } from './boss/execute';
import { FREE } from './shared';
import type { Player } from './shared';
import { served, spares } from './supply';
import type { Room } from '../room';

/** Saber locks, health packs and the use key. */
export const duelling = {
  /**
   * A saber lock of `p`, after his input: held until it has run its LOCK_TICKS, then the one with the
   * most presses wins: the other takes LOCK_HP and the katana's shock, thrown along the winner's
   * look. As many each, both are thrown violently apart. Either way both then rest (LOCK_REST). A
   * lock whose other side is gone, down or no longer locked with him ends at once.
   */
  duel(this: Room, p: Player): void {
    const q = p.state;
    if (!q.lock) {
      return;
    }
    const o = this.players().find(r => r.info.id === q.foe);
    if (!o || o.state.foe !== p.info.id || !o.state.lock || o.state.down || q.down) {
      Object.assign(q, FREE);
      return;
    }
    // A glory kill (feast()): held to its end, whatever the keys, then the head is eaten, cut off
    // on the strike of the execution's last cut, or burst by its last punch (no katana in hand).
    const [x, y] = [p, o].map(r => this.kit(r).xeno);
    const exec = !!q.exec;
    if (x !== y || exec) {
      if (q.lock > 1 && o.state.lock > 1) {
        return;
      }
      const [eater, prey] = (exec ? q.exec === EXEC.KILLER : x) ? [p, o] : [o, p];
      const head = !exec ? LIMB.EATEN : eater.state.wield ? LIMB.HEAD : LIMB.BURST;
      Object.assign(q, FREE);
      Object.assign(o.state, FREE);
      eater.state.hits = (eater.state.hits + 1) & 255;
      // The Dictator before his last bar lives, thrown into his next phase (room/boss/).
      if (thrownDown(this, prey, eater)) {
        return;
      }
      const [dx, dz] = [prey.state.x - eater.state.x, prey.state.z - eater.state.z];
      const d = Math.hypot(dx, dz) || 1;
      this.harm(prey, Infinity, eater, FRAG.GLORY, felled(FALL.STRUCK, dx / d, dz / d));
      prey.state.lost = head;
      // A crawler's latch: his body rises as its zombie (survival/crawler/zombie.ts).
      if (!exec && this.kit(eater).crawler) {
        infest(this, eater, prey);
        return;
      }
      // An executed xeno's acid blood burns its executioner (survival's close kill splashes
      // it already, waves.ts splash()).
      if (exec && !isSurvival(this.rules)) {
        this.acid(prey, eater);
      }
      // The xeno that ate him gets XENO_FEED health back (the user, 2026-11-17).
      if (!exec) {
        eater.state.hp = Math.min(eater.state.hp + XENO_FEED, this.kit(eater).hp);
      }
      return;
    }
    // Both had as many steps to click in, however late the inputs of one come.
    p.waited = q.lock > 1 ? 0 : (p.waited ?? 0) + 1;
    if (q.lock > 1 || (o.state.lock > 1 && p.waited < LOCK_WAIT)) {
      return;
    }
    const lead = (q.pushes ?? 0) - (o.state.pushes ?? 0);
    Object.assign(q, FREE);
    Object.assign(o.state, FREE);
    // Both rest, whoever won: no blow at once, no lock again straight away (LOCK_REST).
    q.rest = o.state.rest = LOCK_REST;
    if (lead) {
      const [w, l] = lead > 0 ? [p, o] : [o, p];
      w.state.hits = (w.state.hits + 1) & 255;
      if (!this.harm(l, LOCK_HP, w, FRAG.BLADE, felled(FALL.STRUCK, ...forward(w.state.yaw)))) {
        const [dx, dz] = forward(w.state.yaw);
        stumble(l.state, dx, dz, SHOCK_TICKS, SHOCK_KNOCK);
        l.state.zap = true;
        l.by = w.info.id;
      }
    } else {
      // A tie: each thrown back from the other.
      const [dx, dz] = [o.state.x - q.x, o.state.z - q.z];
      const d = Math.hypot(dx, dz) || 1;
      stumble(q, -dx / d, -dz / d, STUMBLE_TICKS, LOCK_KNOCK);
      stumble(o.state, dx / d, dz / d, STUMBLE_TICKS, LOCK_KNOCK);
    }
  },

  /**
   * The packs, health ones first, then the ammo ones, then the rail cells, then the armours, then
   * the power-ups (a double damage, a super armour), each back after BOON_BACK s: one
   * that is gone comes back after PACK_BACK s, an ammo pack after AMMO_BACK s, an armour after
   * ARMOR_BACK s. A health pack goes to a hurt player standing at it, an ammo pack to one
   * with the gun short of AMMO_MAX or the laser rifle short of RIFLE_MAX (RIFLE_CLIP more rounds), a rail cell to one with the rail gun and less than
   * RAIL_MAX of lightning, an armour to one short of ARMOR_MAX. In a tactics match to a hero played by
   * hand alone (served()). The Dictator's guards leave the health packs, the vests and the
   * double damages where they are (spares()). All change the state between two inputs, like a hit: the snapshot
   * carries the result and the predictor replays its unacked inputs on it.
   */
  heal(this: Room, players: Player[]): void {
    const { packs = [], ammo = [], cells = [], furies = [] } = this.world.def;
    // A ranked room has no vest: its rank gives the armour (vestsOf()).
    const vests = vestsOf(this.world);
    // A ranked room's super armours too (platesOf()).
    const plates = platesOf(this.world);
    // A double damage runs out.
    for (const { state: q } of players) {
      q.fury = Math.max(0, (q.fury ?? 0) - 1);
    }
    const ends = [packs, ammo, cells, vests, furies].reduce<number[]>(
      (l, list) => [...l, (l[l.length - 1] ?? 0) + list.length],
      [],
    );
    [...packs, ...ammo, ...cells, ...vests, ...furies, ...plates].forEach((at, k) => {
      if (this.gone[k] > 0) {
        this.gone[k]--;
        return;
      }
      // 0 health, 1 ammo, 2 a rail cell, 3 an armour, 4 a double damage, 5 a super armour.
      const kind = ends.reduce((n, end) => n + +(k >= end), 0);
      // Up to what his class carries (kit.ts).
      const wants = (o: Player) => {
        const [q, kit] = [o.state, this.kit(o)];
        // The Hunter's disc (`rifle` 0) takes no rounds and his cannon (`rail`, its countdown)
        // charges itself: an ammo pack fills his harpoon alone, and a rail cell is not his (nor the
        // ninja's, whose kusarigama waits in `rail`).
        // In a ranked room (conquest), any weapon of his rank short (refill(), rank/).
        const own = !!kit.hunter;
        return [
          q.hp < kit.hp,
          kit.rank !== undefined
            ? refill(q, kit, false)
            : (q.ammo >= 0 && q.ammo < kit.ammo) ||
              (!own && (q.rifle ?? -1) >= 0 && q.rifle! < kit.rifle) ||
              (!!kit.ninja && (q.side ?? -1) >= 0 && q.side! < SHURIKEN_MAX),
          !own && !kit.ninja && (q.rail ?? -1) >= 0 && q.rail! < kit.rail,
          kit.gear && (q.armor ?? 0) < ARMOR_MAX,
          true,
          kit.gear && (q.armor ?? 0) < SUPER_ARMOR,
        ][kind];
      };
      const p = players.find(
        o =>
          !o.state.down &&
          served(this, o) &&
          // Nothing gives the Dictator health nor armour.
          o.info.id !== this.ctf.boss?.boss &&
          !((kind == 0 || kind == 3 || kind == 4) && spares(this, o)) &&
          within(o.state, at, PACK_R) &&
          wants(o),
      );
      if (p) {
        const q = p.state;
        const kit = this.kit(p);
        if (kind == 0) {
          q.hp = Math.min(kit.hp, q.hp + PACK_HP);
        } else if (kind == 1 && kit.rank !== undefined) {
          // A ranked room's: every weapon his rank gives, back to what the spawn gives (the user,
          // 2026-12-16).
          refill(q, kit);
        } else if (kind == 1) {
          // It fills the gun and the laser rifle, whichever he has; the ninja's shuriken too (his
          // arrows and bombs are in the gun's and the rifle's fields).
          q.ammo = q.ammo < 0 ? -1 : Math.min(kit.ammo, q.ammo + AMMO_PACK);
          if (kit.ninja && (q.side ?? -1) >= 0) {
            q.side = SHURIKEN_MAX;
          }
          q.rifle =
            (q.rifle ?? -1) < 0
              ? -1
              : kit.hunter
                ? q.rifle
                : Math.min(kit.rifle, q.rifle! + RIFLE_CLIP);
        } else if (kind == 2) {
          q.rail = Math.min(kit.rail, q.rail! + RAIL_CELL);
        } else if (kind == 3) {
          q.armor = ARMOR_MAX;
        } else if (kind == 4) {
          q.fury = FURY_TICKS;
        } else {
          q.armor = SUPER_ARMOR;
        }
        this.gone[k] =
          [PACK_BACK, AMMO_BACK, PACK_BACK, ARMOR_BACK, BOON_BACK, BOON_BACK][kind] * TICK_HZ;
      }
    });
  },

  /**
   * A press of USE on foot at the station's console: it arms the mission for his team, or cancels
   * the other team's. False when he is not there to press it. The button serves once (the user,
   * 2026-12-11, Station.press): each team arms it once a match in capture the flag, anyone once a
   * match in all in deathmatch (each player is a team of his own there, so any other player
   * cancels), the humans once in survival; a xeno never presses it, false for him.
   */
  press(this: Room, p: Player): boolean {
    const def = this.world.def.station;
    const q = p.state;
    if (
      !def ||
      !presses(p.info.team, modeOf(this.rules.mode)) ||
      q.down ||
      q.stun ||
      q.lock ||
      q.mode === MODE.RIDE ||
      !atPost(def, q)
    ) {
      return false;
    }
    if (!this.ctf.over) {
      this.station.press(p.info.team, modeOf(this.rules.mode));
    }
    return true;
  },

  /** The countdown ran out: every player of the other team is disintegrated, one already down too. */
  strike(this: Room, players: Player[]): void {
    for (const p of players) {
      if (p.info.team !== this.station.team) {
        if (!p.state.down) {
          this.harm(p, Infinity);
        }
        this.out.add(p.info.id);
      }
    }
  },

  /** The disintegrated lie until the strike's wait is over: then their own count puts them back. */
  hold(this: Room, players: Player[]): void {
    if (this.station.phase !== PHASE.STRUCK) {
      this.out.clear();
      return;
    }
    for (const p of players) {
      if (this.out.has(p.info.id) && p.state.down) {
        p.state.down = Math.max(p.state.down, Math.min(DOWN_TICKS, this.station.ticks));
      }
    }
  },
};
