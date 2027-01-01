import { RAIL_DRAIN } from '../constants/guns';
import { shoreWorld } from '../assault/barge';
import { STRIKE, step } from '../gun';
import { bruise, respawn } from '../physics';
import { crowd } from '../physics/crowd';
import type { Body } from '../physics';
import { disk, lob } from '../plasma';
import { pellets, shards } from '../flak/shells';
import { bouncers, rockets } from '../rocket/shells';
import { hulls } from '../rover/geometry';
import { leave, ride } from '../rover/seats';
import { vacant } from '../rover/vacant';
import { EV, KEY, MODE } from '../types';
import type { Input, PlayerState, Rover } from '../types';
import { lairOf } from '../boss';
import { tread } from '../boss/dread/ground';
import { leash } from '../boss/jarl/ground';
import { blow } from '../boss/kaze/wind';
import { ward, warded } from '../boss/ward';
import { rejoin } from './escort';
import { isLong, lyingTicks } from '../respawn';
import { comeBack } from './haven';
import { settle } from './vip';
import { reseat } from './boss';
import { aloft } from './boss/flight';
import { watches } from './boss/intro';
import { drown } from './breath';
import { gripped } from './boss/jarl/grab';
import { buffet } from '../caves/land';
import { gatesOf } from '../caves/state';
import { aboard, reland } from './assault';
import { manned, mount } from './gun';
import { bolt, clatter, repost } from './infiltration';
import { rejoinRevolt, stir } from './uprising';
import { bash } from './weak';
import { spot } from './shared';
import type { Player } from './shared';
import { kitted } from './supply';
import type { Room } from '../room';

/** One input applied to its player, and what he walks into, with the rewound views of the others. */
export const stepping = {
  /** One input of a player, moved at once. An input beyond the bank is dropped, and not acked. */
  apply(this: Room, p: Player, input: Input): void {
    if (p.bank > 0) {
      p.bank--;
      // A cinematic of the caves or the Jarl's plays: nobody moves (room/caves.ts, room/boss/intro.ts).
      if (this.den?.watching(this, p, input) || watches(this, p, input)) {
        p.ack = input.seq;
        return;
      }
      // A barge carries him: his step is on its deck (room/assault.ts).
      if (aboard(this, p, input)) {
        p.ack = input.seq;
        return;
      }
      // At a bunker's gun: his look aims it, FIRE fires it, USE gets him off (room/gun.ts).
      if (manned(this, p, input)) {
        p.ack = input.seq;
        return;
      }
      // The Dictator off the floor: his act moves him, no physics (room/boss/flight.ts).
      if (aloft(this, p)) {
        p.ack = input.seq;
        return;
      }
      // Held up by the Jarl: he hangs there (room/boss/jarl/grab.ts).
      if (gripped(this, p, input)) {
        p.ack = input.seq;
        return;
      }
      const slow = p.state.slow ?? 0;
      const use = (input.keys & KEY.USE) !== 0 && (p.state.held & KEY.USE) === 0;
      const [r, s] = this.seatOf(p);
      if (r && !s) {
        // At the wheel: his input is the rover's clock, and nothing else moves it.
        const fell = ride(p.state, r, input, this.world, p.info.team, this.rovers, j =>
          this.crash(r, j),
        );
        this.ctf.moved(p.state);
        if (p.state.down && p.state.mode !== MODE.RIDE) {
          // Capture the flag's: under the kill floor before the rover's own centre (sink()).
          this.plunge(p);
        }
        if (fell) {
          this.sink(r);
        } else {
          this.carry(r);
          if (r.ship) {
            this.launch(p, r, input);
          } else {
            this.splat(p, r, input.view);
          }
          this.lase(p, r, input);
        }
      } else {
        const lying = p.state.down > 0;
        const { x, y, z } = p.state;
        const struck = step(
          p.state,
          input,
          // The landing's grounded barges are part of it (assault/barge.ts).
          shoreWorld(this.world, this.ctf.assault?.lanes, this.ctf.assault?.t),
          p.info.team,
          !this.ctf.over,
          // The vehicles, and the other players as they stand now (soft: crowd.ts).
          [
            ...this.solids(p.state),
            // What bars the caves' way (caves/state.ts).
            ...gatesOf(this.world.caves),
            ...crowd(
              this.players().map(q => q.state),
              p.state,
              // A boss fights by his own acts: no step in for him.
              id =>
                this.ctf.boss?.boss !== p.info.id &&
                this.players().some(q => q.info.id === id && q.info.team !== p.info.team),
            ),
          ],
          kitted(this, p),
        );
        // The wind of the ship that comes for him, as his page predicts it (client/play/predict.ts).
        buffet(p.state, this.world.caves, x, z);
        const { boss } = this.ctf;
        if (boss && boss.boss !== p.info.id && warded(boss)) {
          // The Dictator's shell of stones keeps him out.
          ward(p.state, lairOf(this.mapName, this.world.def).arena, x, z);
        }
        if (boss?.kind === 'jarl' && boss.boss === p.info.id) {
          // The Jarl stays on his floor, in his arena.
          leash(this.world, lairOf(this.mapName, this.world.def, boss.kind), p.state, x, y, z);
        }
        if (boss?.kind === 'dreadnought' && boss.boss === p.info.id) {
          // As wide as its hull against the walls, on the floor of its arena.
          tread(this.world, lairOf(this.mapName, this.world.def, boss.kind), p.state, x, y, z);
        }
        if (boss?.kind === 'kazehime' && boss.boss !== p.info.id && !this.ctf.over) {
          // Her gusts and her updrafts, as his page predicts them (client/play/predict.ts).
          blow(this.world, lairOf(this.mapName, this.world.def, boss.kind), p.state, boss.kaze);
        }
        if (lying && p.state.down === 1 && isLong(this.rules, this.world.def)) {
          // His count sits at 1 until his wait is over (respawn/).
          if (this.ticks - (p.felled ?? -Infinity) >= lyingTicks(this.kit(p))) {
            comeBack(this, p);
          }
        } else if (lying && p.state.down === 1 && this.world.def.assault) {
          // The landing's: reland() below gives him his seat of the rear.
          respawn(p.state, this.world, p.info.team, this.kit(p));
        }
        if (lying && p.state.ev & EV.RESPAWN && p.escort !== undefined) {
          // An escort comes back beside its owner (room/escort.ts).
          rejoin(this, p);
        }
        if (p.state.ev & EV.RESPAWN) {
          // Escort's VIP comes back on his route, not at a spawn (room/vip.ts).
          settle(this, p);
          // The Dictator goes back where his phase wants him (room/boss.ts).
          reseat(this, p);
          // The landing's defenders come back at the rear, its attackers with a wave (room/assault.ts).
          reland(this, p);
          // An infiltration's guard fell off the map: back on his round (room/infiltration.ts).
          repost(this, p);
          // An uprising's rebel comes back in his quarter (room/uprising.ts).
          rejoinRevolt(this, p);
        }
        // What the player does aloud, the infiltration's guards hear.
        clatter(this, p, struck, lying);
        stir(this, p, struck, lying);
        this.ctf.moved(p.state);
        // Capture the flag's: he fell under the kill floor, and lies his time (respawn/).
        if (!lying && p.state.down) {
          this.plunge(p);
        }
        // Up and put back at a spawn: he fell under the kill floor, a death that counts as the
        // officer's down in assassination (the main session, 2026-12-19); lying, he was counted.
        if (!lying && p.state.ev & EV.RESPAWN) {
          this.ctf.downed(p.info.id);
        }
        // A hard landing hurts, and counts as nobody's hit; one that puts him down drops his flag.
        const fall = p.state.ev & EV.LAND && !lying && !this.ctf.over ? bruise(p.state.fall) : 0;
        // Not one of the caves' brood: it drops off the highest ceiling unhurt.
        if (fall && !this.kit(p).ceiling) {
          this.harm(p, fall);
        }
        this.tackle(p, input.view);
        // A rider's strike starts from the seat he was drawn in at his view tick, not where the
        // rover has got to since.
        const here = spot(p.state);
        const seen = r && struck ? this.past(input.view).find(q => q.id === p.info.id) : undefined;
        Object.assign(p.state, seen && spot(seen));
        if (struck === STRIKE.SHOT) {
          this.shoot(p, input.view);
        } else if (struck === STRIKE.CUT) {
          this.cut(p, input.view);
          // After it: a swing that opens a weak spot reaches nobody behind it.
          if (!lying) {
            bash(this, p);
            this.den?.gash(this, p);
          }
        } else if (struck === STRIKE.RAIL) {
          this.rail(p, input.view);
          bolt(this, p);
        } else if (struck === STRIKE.PULSE) {
          this.pulse(p, input.view);
        } else if (struck === STRIKE.LASER) {
          this.shoot(p, input.view);
        } else if (struck === STRIKE.NADE) {
          this.shoot(p, input.view, lob(p.state, p.info.team));
        } else if (struck === STRIKE.RING) {
          this.ring(p, input.view);
        } else if (struck === STRIKE.DISK) {
          this.shoot(p, input.view, disk(p.state, p.info.team));
        } else if (struck === STRIKE.FLAK || struck === STRIKE.BUCK) {
          const balls = struck === STRIKE.FLAK ? shards : pellets;
          balls(p.state, p.info.team).forEach(b => this.shoot(p, input.view, b));
        } else if (struck === STRIKE.ROCKETS || struck === STRIKE.BOUNCERS) {
          const balls = struck === STRIKE.ROCKETS ? rockets : bouncers;
          balls(p.state, p.info.team).forEach(b => this.shoot(p, input.view, b));
        }
        Object.assign(p.state, here);
        if (use && r && p.state.mode === MODE.RIDE) {
          leave(p.state, r, 1, this.world);
        } else if (use && !this.feast(p, input.view) && !this.press(p) && !mount(this, p)) {
          this.enter(p);
        }
      }
      // The ring's shock drains him: 1 hp each RAIL_DRAIN ticks after its first.
      // The Jarl's howl slows him without it.
      p.howled = !!slow && p.howled;
      p.burn = slow && !p.howled ? (p.burn ?? 0) + 1 : 0;
      if (p.burn && !(p.burn % RAIL_DRAIN)) {
        this.fry(p);
      }
      drown(this, p);
      this.scorch(p);
      this.duel(p);
      p.ack = input.seq;
      this.seats();
    }
  },

  /** Vehicle solids for a step; a driven vehicle can move between two players' inputs. */
  solids(this: Room, p: PlayerState): Body[] {
    const out: Body[] = [];
    for (const r of this.rovers) {
      if ((p.down && r.wreck) || vacant(r)) {
        continue;
      }
      let saved = this.vehicleBodies.get(r);
      if (
        !saved ||
        saved.ship !== r.ship ||
        saved.pose[0] !== r.x ||
        saved.pose[1] !== r.y ||
        saved.pose[2] !== r.z ||
        saved.pose[3] !== r.yaw ||
        saved.pose[4] !== r.pitch ||
        saved.pose[5] !== r.roll
      ) {
        saved = { pose: [r.x, r.y, r.z, r.yaw, r.pitch, r.roll], ship: r.ship, bodies: hulls(r) };
        this.vehicleBodies.set(r, saved);
      }
      out.push(...saved.bodies);
    }
    return out;
  },

  /** Every player as the snapshots around the view tick `view` showed him: rewind(), the asker included. */
  past(this: Room, view = 0): PlayerState[] {
    const now = this.players().map(p => p.state);
    const at = this.around(view);
    if (!at) {
      return now;
    }
    const [a, b, l] = at;
    return now.map(p => {
      const pa = a.players.find(q => q.id === p.id);
      const pb = b.players.find(q => q.id === p.id);
      return pa && pb
        ? { ...pb, x: l(pa.x, pb.x), y: l(pa.y, pb.y), z: l(pa.z, pb.z) }
        : (pb ?? pa ?? p);
    });
  },

  /** The two kept snapshots around the view tick `view`, and the mix between them; nothing with no history. */
  around(this: Room, view: number) {
    const [first, last] = [this.history[0], this.history.at(-1)];
    if (!first || !last) {
      return undefined;
    }
    // Ticks back, on the u16 circle: in [-0x8000, 0x8000).
    const back = ((((this.ticks - view + 0x8000) % 0x10000) + 0x10000) % 0x10000) - 0x8000;
    const t = Math.min(Math.max(this.ticks - back, first.tick), last.tick);
    let k = 0;
    while (k + 1 < this.history.length && this.history[k + 1].tick <= t) {
      k++;
    }
    const [a, b] = [this.history[k], this.history[k + 1] ?? this.history[k]];
    const u = b.tick > a.tick ? (t - a.tick) / (b.tick - a.tick) : 0;
    return [a, b, (m: number, n: number): number => m + (n - m) * u] as const;
  },

  /**
   * The vehicles a shooter of `team` may hurt, each with its index, as he drew them at the view
   * tick `view` (the place interpolated like a player's, the angles the later snapshot's); as
   * they are now with no `view`. For the katana and the rail gun, which strike where he saw.
   */
  hulls(this: Room, team: number, view?: number): [seen: Rover, k: number][] {
    const at = view === undefined ? undefined : this.around(view);
    return this.targets(team).map(r => {
      const k = this.rovers.indexOf(r);
      const [ra, rb] = [at?.[0].rovers[k], at?.[1].rovers[k]];
      // One parked afresh since then is not where it was drawn.
      if (!at || !ra || !rb || ra.wreck || rb.wreck) {
        return [r, k];
      }
      const l = at[2];
      return [{ ...r, ...rb, x: l(ra.x, rb.x), y: l(ra.y, rb.y), z: l(ra.z, rb.z) }, k];
    });
  },
};
