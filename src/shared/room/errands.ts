// The vehicles the room's bots go for: the errands at the orbital station, and the car one may drive or ride in.
// Room's methods, as room/bots.ts.
import { isDeathmatch } from '../deathmatch';
import { gap2 } from '../rover/seats';
import { homeOf } from '../rover/park';
import { vacant } from '../rover/vacant';
import { SHIP } from '../ship/constants';
import type { Errand } from '../sortie';
import { bunkerErrands } from './bunker';
import { RIDE } from '../valet';
import { LIFT } from '../bot/lift/data';
import { modeOf } from '../mode';
import { PHASE, STATION, armable, inside, presses } from '../station';
import { MODE, NOBODY } from '../types';
import { isZone } from '../zone';
import type { Rover } from '../types';
import { SORTIE_AFTER } from './shared';
import type { Player } from './shared';
import type { Room } from '../room';

export const errant = {
  /**
   * A ship left empty in the station once nobody is in it any more goes home after STATION.RECALL
   * ticks, parked afresh on its pad: its team can fly the mission again.
   */
  recall(this: Room, players: Player[]): void {
    const def = this.world.def.station;
    if (!def) {
      return;
    }
    const manned = players.some(p => inside(def, p.state.x, p.state.y, p.state.z));
    this.rovers.forEach((r, k) => {
      const left = r.driver === NOBODY && !manned && inside(def, r.x, r.y, r.z);
      this.idle[k] = left ? (this.idle[k] ?? 0) + 1 : 0;
      if (this.idle[k] > STATION.RECALL) {
        this.renew(k);
        this.idle[k] = 0;
      }
    });
  },

  /**
   * The bots' errands at the orbital station (sortie.ts): at most one pilot a team, sent while the
   * mission waits or the other team's strike counts down, the nearest to its team's ship of its bots
   * that are up and carry no flag, when that ship stands free on its pad; one in the station keeps
   * guard while its own team's strike counts down. A bot in its ship or in the station with no
   * errand goes home. Landfall's bunker is walked to (room/bunker.ts). No errand in deathmatch nor
   * in king of the hill, where the zone is all a bot goes for (bot/zone/), nor in assassination, escort or the Dictator's fight.
   * None to arm a button its team has used, none for a xeno (the user, 2026-12-11: armable()).
   */
  errands(this: Room, players: Player[]): Map<number, Errand> {
    const def =
      isDeathmatch(this.rules) ||
      isZone(this.rules) ||
      this.ctf.hit ||
      this.ctf.vip ||
      this.ctf.boss
        ? undefined
        : this.world.def.station;
    if (def?.kind === 'bunker') {
      return bunkerErrands(this, players, def);
    }
    const out = new Map<number, Errand>();
    const { phase, team: armed } = this.station;
    const mode = modeOf(this.rules.mode);
    const cars = this.world.def.rovers?.length ?? 0;
    for (const team of def ? [0, 1] : []) {
      const k = this.rovers.findIndex((r, i) => r.ship && homeOf(this.world, i) === team);
      const [ship, home] = [this.rovers[k], this.world.def.ships?.[k - cars]];
      if (!ship || !home || !def) {
        continue;
      }
      const over = this.ctf.over;
      const want =
        !over &&
        this.ctf.elapsed() > SORTIE_AFTER &&
        ((phase === PHASE.READY && armable(this.station.used, team, mode)) ||
          (phase === PHASE.ARMED && armed !== team && presses(team, mode)));
      const guard = !over && phase === PHASE.ARMED && armed === team;
      const able = (p: Player) =>
        !!p.bot && p.info.team === team && !p.state.down && this.ctf.carrying(p.info.id) < 0;
      let pilot = players.find(p => p.info.id === this.pilots[team] && able(p));
      const parked =
        ship.driver === NOBODY &&
        !ship.wreck &&
        gap2(ship, { x: home[0], z: home[2] }) < 100 &&
        Math.abs(ship.y - SHIP.DROP - home[1]) < 3;
      if (!pilot && want && parked) {
        pilot = players.filter(able).sort((a, b) => gap2(ship, a.state) - gap2(ship, b.state))[0];
      }
      const there = pilot && inside(def, pilot.state.x, pilot.state.y, pilot.state.z);
      if (!want && !(guard && there)) {
        pilot = undefined;
      }
      this.pilots[team] = pilot ? pilot.info.id : -1;
      for (const p of players) {
        const { x, y, z } = p.state;
        if (
          p.bot &&
          p.info.team === team &&
          (p === pilot || ship.driver === p.info.id || inside(def, x, y, z))
        ) {
          out.set(p.info.id, {
            def,
            team,
            ship,
            home,
            go: p === pilot ? (want ? 'press' : 'guard') : undefined,
          });
        }
      }
    }
    return out;
  },

  /**
   * The rover a bot may drive: the one at whose wheel it sits, or the nearest empty one within its
   * walk (valet.ts), never a ship (the station's errand flies those).
   */
  carOf(this: Room, p: Player): Rover | undefined {
    const [mine] = this.seatOf(p);
    if (mine) {
      return mine.ship ? undefined : mine;
    }
    return this.rovers
      .filter(
        r =>
          !r.ship &&
          !r.wreck &&
          !vacant(r) &&
          r.driver === NOBODY &&
          r.rider === NOBODY &&
          Math.abs(r.y - p.state.y) < 3 &&
          gap2(r, p.state) < RIDE.NEAR ** 2,
      )
      .sort((a, b) => gap2(a, p.state) - gap2(b, p.state))[0];
  },

  /**
   * The ground car a bot may ride beside a mate (bot/lift/): the one in whose seat 1 it sits, or the
   * nearest within LIFT.NEAR whose wheel a teammate holds, with seat 1 free; never a ship, nor a
   * car for the xeno, who never gets in (enter()).
   */
  liftOf(this: Room, p: Player): Rover | undefined {
    const [mine, s] = this.seatOf(p);
    if (mine) {
      return s === 1 && !mine.ship ? mine : undefined;
    }
    if (this.kit(p).xeno) {
      return undefined;
    }
    const mates = new Set(
      this.players()
        .filter(q => q !== p && q.info.team === p.info.team && q.state.mode === MODE.RIDE)
        .map(q => q.info.id),
    );
    return this.rovers
      .filter(
        r =>
          !r.ship &&
          !r.wreck &&
          mates.has(r.driver) &&
          r.rider === NOBODY &&
          Math.abs(r.y - p.state.y) < 3 &&
          gap2(r, p.state) < LIFT.NEAR ** 2,
      )
      .sort((a, b) => gap2(a, p.state) - gap2(b, p.state))[0];
  },
};
