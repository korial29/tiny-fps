import { groundOf, hitSquad, landSight, landSquad, squad, vipSquad, zoneSquad } from '../bot';
import type { Bot } from '../bot';
import { coverOf } from '../bot/assault';
import { isBoss, lairOf } from '../boss';
import { isDeathmatch } from '../deathmatch';
import { havensOf } from '../deathmatch/havens';
import { navOf } from '../nav';
import { onWire } from '../protocol/input';
import type { ServerText } from '../protocol/text';
import { rankFrom } from '../rank/ladder';
import { gap2 } from '../rover/seats';
import { homeOf } from '../rover/park';
import { vacant } from '../rover/vacant';
import { SHIP } from '../ship/constants';
import type { Errand } from '../sortie';
import { bunkerErrands } from './bunker';
import { championRank } from './champion';
import { nemesisFor } from './nemesis';
import { catchUp, dismiss, enlistEscort, isEscort, owners, unescorted } from './escort';
import { RIDE } from '../valet';
import { LIFT } from '../bot/lift/data';
import { modeOf } from '../mode';
import { PHASE, STATION, armable, inside, presses } from '../station';
import { HUMANS, XENOS, isSurvival } from '../survival';
import { lairsOf } from '../survival/lairs';
import { campsOf } from '../respawn/camp';
import { isZombie } from '../survival/crawler/kits';
import { crawlerKeys } from '../survival/crawler/latch';
import { tend } from './caves';
import { broodSight, heed } from './caves/aloft';
import { waiting } from './caves/lairs';
import { vipKeys } from './vip';
import { aloof, levy } from './boss';
import { mayTake } from './boss/execute';
import { fallen, garrison, watchSight } from './infiltration';
import { bossKeys, bossLook } from './boss/keys';
import { kitted, served } from './supply';
import { alongOf } from '../vip/route';
import { zombies } from '../survival/crawler/zombie';
import { MODE, NOBODY } from '../types';
import { isZone } from '../zone';
import { zoneOf } from '../zone/place';
import type { Conn, Rover } from '../types';
import { vestsOf } from '../world';
import { SORTIE_AFTER, WATCH, BOT_NAMES, BOT_ROLES, byHand, evenRole, smallerTeam } from './shared';
import type { Player } from './shared';
import type { Room } from '../room';

/** The bots: their thinking, errands and how many fill the room. */
export const thinking = {
  /** Each bot's input of this tick, applied as a client's would be on arrival. */
  think(this: Room, players: Player[]): void {
    // The heroes the tactics drive first, as their page's inputs came before the tick (lot 5).
    for (const p of players) {
      if (p.driven === false) {
        this.steer(p);
      }
    }
    const others = players.map(q => ({
      id: q.info.id,
      team: q.info.team,
      state: q.state,
      // An escort takes none of its team's roles (squad()): it follows its owner.
      ...(q.bot && !isEscort(q) ? { bot: true } : {}),
      ...(byHand(q) ? { byHand: true } : {}),
      ...(this.kit(q).xeno ? { xeno: true } : {}),
      ...(this.kit(q).ninja ? { ninja: true } : {}),
    }));
    const { packs = [], ammo = [], cells = [], furies = [], plates = [] } = this.world.def;
    const vests = vestsOf(this.world);
    const health = packs.filter((_, k) => !this.gone[k]);
    // The power-ups there now, by their place in `gone` (duel.ts heal()): the super armour only to
    // a class that wears armour.
    const first = packs.length + ammo.length + cells.length + vests.length;
    const fury = furies.filter((_, k) => !this.gone[first + k]);
    const plate = plates.filter((_, k) => !this.gone[first + furies.length + k]);
    const errands = this.errands(players.filter(p => !isEscort(p)));
    // Each team's roles, once a tick and before any bot moves: the same for all of them.
    // Nobody has a team in deathmatch.
    const solo = isDeathmatch(this.rules);
    // Escort: who the VIP is, whether he is escorted, the extraction, his route, his progress and
    // where along it he stands (bot/vip/).
    const convoy = this.ctf.vip;
    const walker = convoy && players.find(q => q.info.id === convoy.vip && !q.state.down)?.state;
    const vip = convoy && {
      id: convoy.vip,
      escorted: convoy.escorted,
      extract: convoy.route.extract,
      route: convoy.route,
      best: convoy.best,
      along: walker
        ? alongOf(convoy.route, [walker.x, walker.y, walker.z], convoy.best)
        : convoy.best,
    };
    // Assassination: who the officer is, instead of the flags (bot/assassination/).
    const hit = this.ctf.hit && { officer: this.ctf.hit.officer, downs: this.ctf.hit.downs };
    // King of the hill: the zone and who held it at the last tick, instead of the flags (bot/zone/).
    const zone = this.ctf.zone && { at: zoneOf(this.world), holder: this.ctf.zone.holder };
    // The landing: its places, who attacks, the bunkers, their guns and the shell announced (bot/assault/).
    const land = this.ctf.assault && !this.ctf.over ? landSight(this.ctf.assault) : undefined;
    const squads = (solo ? [] : [0, 1]).map(team =>
      land
        ? landSquad(team, others, land, this.squads[team])
        : vip
          ? vipSquad(team, others, vip, this.squads[team])
          : hit && !this.ctf.sneak
            ? hitSquad(team, others, hit, this.world, this.squads[team])
            : zone
              ? zoneSquad(team, others, zone, this.squads[team])
              : squad(team, others, this.ctf.flags, this.world, this.squads[team]),
    );
    this.squads = squads;
    // Who shot to hit whom last tick: a few of them hit, the others shoot past (bot.ts, TOKENS).
    const hunters = new Map<number, number[]>();
    for (const p of players) {
      if (p.bot && p.bot.hunting >= 0) {
        const ids = hunters.get(p.bot.hunting);
        if (ids) {
          ids.push(p.info.id);
        } else {
          hunters.set(p.bot.hunting, [p.info.id]);
        }
      }
    }
    // Survival's bots hunt the nearest foe (bot/goal.ts).
    const survival = isSurvival(this.rules);
    // The Dictator's fight: its phase, who he is, his places and the map's spots (bot/boss/).
    const throne = this.ctf.boss;
    const lair = throne && lairOf(this.mapName, this.world.def, throne.kind);
    const boss = throne &&
      lair && {
        kind: throne.kind,
        raid: throne.jarl,
        dread: throne.dread,
        kaze: throne.kaze,
        phase: throne.phase,
        act: throne.act,
        t: throne.t,
        aim: throne.aim,
        foe: throne.foe,
        strikes: throne.strikes,
        bursts: throne.shell.flights.map(f => f.burst),
        boss: throne.boss,
        lair,
        ground: groundOf(this.mapName, lair),
        seed: throne.seed,
      };
    for (const [index, p] of players.entries()) {
      // An infiltration's dead guard lies where he fell for good; one of the caves' brood waits in its lair.
      if (fallen(this, p) || waiting(this, p)) {
        continue;
      }
      // A mode's own mind for him (Room.minds: the tactics' drivers and pilots), or he is out of play.
      const mind = this.minds.get(p.info.id)?.();
      if (mind === null) {
        continue;
      }
      if (mind) {
        p.seq = ((p.seq ?? -1) + 1) & 0xffff;
        this.apply(p, onWire({ ...mind, seq: p.seq, view: this.ticks & 0xffff }));
        continue;
      }
      if (p.bot) {
        const escort = isEscort(p);
        if (escort) {
          catchUp(this, p);
        }
        const me = others[index];
        const order = this.orders.get(p.info.id);
        const i = p.bot.think({
          me,
          // The Dictator on his throne is nobody's target (room/boss.ts).
          others: others.filter(o => o !== me && !aloof(this, o.id)),
          flags: this.ctf.flags,
          world: this.world,
          balls: this.balls,
          clouds: this.clouds,
          // An ordered bot runs no errand: its commander's spot first (bot/order.ts).
          errand: order ? undefined : errands.get(p.info.id),
          // An escort drives no car away from its owner, nor does a fighter under orders: his own feet
          // take him the way his commander expects (the user, 2026-12-22).
          car: escort || order ? undefined : this.carOf(p),
          // Seat 1 beside a mate: none for an escort, nor with no team (deathmatch).
          lift: escort || solo || (order && !order.seated) ? undefined : this.liftOf(p),
          kit: kitted(this, p),
          hunters,
          packs: served(this, p) ? health : [],
          boons: !served(this, p) ? [] : this.kit(p).gear ? [...fury, ...plate] : fury,
          squad: squads[p.info.team],
          ...(survival ? { swarm: true } : {}),
          ...(solo ? { solo: true } : {}),
          ...(zone ? { zone } : {}),
          ...(land ? { assault: land } : {}),
          ...(hit ? { hit } : {}),
          ...(vip ? { vip } : {}),
          ...(boss ? { boss: { ...boss, take: mayTake(this, p, boss.boss) } } : {}),
          ...(escort ? { lead: others.find(o => o.id === p.escort) } : {}),
          ...(order ? { order } : {}),
          // An infiltration's guard: his orders, and what he knows of the player in place of the above.
          ...watchSight(this, p, others),
          ...broodSight(this, p, players),
        });
        heed(this, p);
        p.seq = ((p.seq ?? -1) + 1) & 0xffff;
        // Built only for a bot someone watches.
        if (this.ticks % WATCH === 0) {
          const watchers = players.filter(q => q.watch === p.info.id);
          if (watchers.length) {
            const text = JSON.stringify({ t: 'bot', ...p.bot.view() } satisfies ServerText);
            watchers.forEach(q => q.conn.send(text));
          }
        }
        // A crawler in its leap, or stunned after it, steers nothing, and it fights with its leaps
        // alone (survival/crawler/latch.ts); a zombie rising from the body does not even turn.
        // Escort's VIP never fights, and stops unescorted (room/vip.ts).
        // The Dictator plays the keys his act leaves him, his look held by it (room/boss/keys.ts).
        const keys = bossKeys(this, p, vipKeys(this, p, crawlerKeys(this, p, i.keys)), i.yaw);
        const still = p.state.rise ? { yaw: p.state.yaw, pitch: p.state.pitch } : bossLook(this, p);
        this.apply(p, onWire({ ...i, ...still, keys, seq: p.seq, view: this.ticks & 0xffff }));
        this.surely(p, p.bot, !!order);
      }
    }
  },

  /**
   * A tactics hero his squad's bot plays (Player.driven false): the mode's input for him this tick
   * (Room.tactics drive()), numbered as his page's last input: his ack stays that one's, so that
   * once he is played by hand again (Tab) his page's prediction picks up from its own seq.
   */
  steer(this: Room, p: Player): void {
    const i = this.tactics?.drive(p.info.id);
    if (i) {
      this.apply(p, onWire({ ...i, seq: p.ack, view: this.ticks & 0xffff }));
      this.surely(p, this.tactics?.pilot?.(p.info.id), this.orders.has(p.info.id));
    }
  },

  /**
   * After the step of a fighter `bot` plays: under a commander's order his jumps always succeed, his
   * fall bent to the edge (bot/sure/; the user, 2026-12-22). Never one played by hand, whose page
   * replays his steps, nor a bot without an order.
   */
  surely(this: Room, p: Player, bot: Bot | undefined, order: boolean): void {
    if (bot && order) {
      bot.sure.after(p.state, this.world, navOf(this.world, !!this.kit(p).xeno), bot.comesDown());
    } else {
      bot?.sure.clear();
    }
  },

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

  /** The bots' map of the world, built when it loads rather than in the tick of a bot's first plan. */
  guide(this: Room): void {
    if (isSurvival(this.rules)) {
      // The xenos' lairs, with the mesh they are found on.
      lairsOf(this.world);
      navOf(this.world, true);
      return;
    }
    if (isDeathmatch(this.rules)) {
      havensOf(this.world);
    } else if (this.world.camps) {
      campsOf(this.world);
    }
    if (this.rules.bots || this.ctf.sneak) {
      navOf(this.world);
      navOf(this.world, true);
      // The landing's cover spots up each gully (bot/assault/).
      const def = this.ctf.assault?.def;
      def?.gullies.forEach((_, g) => coverOf(this.world, def, g));
    }
  },

  /**
   * The players the bots fill the room up to: none with no human. The escorts owed come on top,
   * their places kept within rules.maxPlayers (room/escort.ts).
   */
  wanted(this: Room): number {
    if (!this.size) {
      return 0;
    }
    const owed = owners(this).length;
    const room = this.rules.maxPlayers - owed;
    if (isSurvival(this.rules)) {
      // The humans' side, allies included, and the wave's xenos (room/waves.ts).
      return Math.min(this.size + this.allies(this.size) + this.horde, room) + owed;
    }
    return Math.min(this.rules.bots ?? 0, room) + owed;
  },

  /**
   * Survival's allied bots beside `humans` people: the menu's `bots` count both teams of capture
   * the flag, so its half is the humans' side, which the bots fill up and leave as people join (the
   * user, 2026-11-29: with bots picked, I was still alone).
   */
  allies(this: Room, humans: number): number {
    return humans ? Math.max(0, ((this.rules.bots ?? 0) >> 1) - humans) : 0;
  },

  /**
   * Survival's bots in and out: the allies beside the people (allies()) and the wave's xenos
   * (horde), within `room` players. Allies go first when the room is short: a person who joins
   * takes an ally's place.
   */
  muster(this: Room, room: number): void {
    dismiss(this);
    const allies = this.allies(this.size);
    // A zombie takes a place of the horde (survival/crawler/zombie.ts): it neither leaves nor counts here.
    const xenos = this.size ? Math.max(0, this.horde - zombies(this)) : 0;
    for (;;) {
      const players = this.players();
      const mine = players.filter(p => p.bot && !isEscort(p) && p.info.team === HUMANS);
      const lead = unescorted(this, players);
      // With no person left, the zombies go with the rest.
      const theirs = players.filter(
        p => p.bot && p.info.team === XENOS && (!this.size || !isZombie(p.info)),
      );
      const full = players.length >= room;
      const out =
        mine.length > allies
          ? mine.at(-1)
          : theirs.length > xenos
            ? theirs.at(-1)
            : players.length > room
              ? (mine.at(-1) ?? theirs.at(-1))
              : undefined;
      if (out) {
        this.peers.delete(out.conn);
        this.ctf.leave(out.info.id);
        this.freed.add(out.info.id);
      } else if (!full && lead) {
        enlistEscort(this, lead);
      } else if (!full && mine.length < allies) {
        this.enlist(players, HUMANS);
      } else if (!full && theirs.length < xenos) {
        this.enlist(players, XENOS);
      } else {
        return;
      }
    }
  },

  /**
   * The class Rules.botRoles fixes for a bot about to join, or undefined to choose as usual: `mates`
   * when a human is on the bot's team (survival and the boss fight: the humans' side), `foes` on a team with none and
   * in deathmatch. The xenos of survival keep their own class. A bot never changes team once
   * in (fill() only adds and removes bots), so its class stays coherent.
   */
  fixedRole(
    this: Room,
    players: Player[],
    side: number | undefined,
    ctf: boolean,
    n: number,
  ): number | undefined {
    const roles = this.rules.botRoles;
    if (!roles || side === XENOS) {
      return undefined;
    }
    const foe = () => (roles.foes?.length ? roles.foes[n % roles.foes.length] : undefined);
    if (!ctf) {
      // Survival's and the Dictator's fight's bots on a side of their own are the humans' mates
      // (the guards are the boss mode's own, room/boss.ts).
      return isSurvival(this.rules) || isBoss(this.rules) ? roles.mates : foe();
    }
    const team = smallerTeam(players);
    return players.some(p => !p.bot && p.info.team === team) ? roles.mates : foe();
  },

  /**
   * The rank Rules.botRankSpread gives a bot about to join, or undefined to take it from its skill:
   * the lead human's rank plus the next offset of the bot's side. The k-th bot of each side takes
   * the k-th offset, so the two teams of capture the flag match rank for rank.
   */
  spreadRank(
    this: Room,
    players: Player[],
    side: number | undefined,
    ctf: boolean,
  ): number | undefined {
    const spread = this.rules.botRankSpread;
    const lead = players.find(p => !p.bot);
    if (!spread?.length || !lead || side === XENOS) {
      return undefined;
    }
    const team = ctf ? smallerTeam(players) : side;
    const k = players.filter(
      p => p.bot && !isEscort(p) && (team === undefined || p.info.team === team),
    ).length;
    return rankFrom((lead.info.rank ?? 1) + spread[k % spread.length]);
  },

  /** One bot in, on survival's `side` or capture the flag's smaller team, named after those here. */
  enlist(this: Room, players: Player[], side?: number): void {
    // What the room sends a bot is of no use: it reads the room itself.
    const conn: Conn = { send: () => undefined };
    this.peers.set(conn, null);
    // The first name no bot here bears.
    const names = players.map(p => p.info.name);
    const n = BOT_NAMES.findIndex(b => !names.includes(`${b} (bot)`));
    const name = side === XENOS ? 'Xeno' : n < 0 ? 'Bot' : `${BOT_NAMES[n]} (bot)`;
    // Capture the flag's bots even out the classes of the team they join; the others take them in
    // turn by their name.
    const ctf = side === undefined && !isDeathmatch(this.rules) && !isSurvival(this.rules);
    const fixed = this.fixedRole(players, side, ctf, Math.max(n, 0));
    const role =
      fixed ??
      (ctf
        ? evenRole(players, smallerTeam(players))
        : BOT_ROLES[Math.max(n, 0) % BOT_ROLES.length]);
    // The capital's champion (room/champion.ts) takes his own rank and the roster's flag.
    const champion = championRank(this.rules, players);
    // The nemesis (room/nemesis.ts) is the first foe bot of his class: his name, his rank.
    const nemesis = nemesisFor(this.rules, players, role, champion !== undefined);
    const rank = champion ?? nemesis?.rank ?? this.spreadRank(players, side, ctf);
    this.join(
      conn,
      nemesis?.name ?? name,
      rank === undefined ? { role } : { role, rank },
      true,
      side,
    );
    const joined = champion === undefined && !nemesis ? undefined : this.peers.get(conn);
    if (joined) {
      if (champion !== undefined) {
        joined.info.champion = true;
      } else {
        joined.info.nemesis = true;
      }
    }
  },

  /**
   * Bots in and out so that there are `want` players, the humans first, the teams even: a bot comes
   * on the smaller team and leaves the larger one. In deathmatch the last bot in leaves. The escorts
   * owed (room/escort.ts) come first and never leave to make room: the others fill what is left.
   */
  fill(this: Room, want: number = this.wanted()): void {
    // The caves' brood comes with its ambushes alone (room/caves.ts).
    if (this.ctf.caves) {
      tend(this);
      return;
    }
    if (isSurvival(this.rules)) {
      this.muster(want);
      return;
    }
    // The Dictator's fight has its own sides: his, and red's bots beside the people (room/boss.ts).
    if (this.ctf.boss) {
      levy(this);
      return;
    }
    // The infiltration's garrison, whatever the rules' bots (room/infiltration.ts).
    if (this.ctf.sneak) {
      garrison(this);
      return;
    }
    dismiss(this);
    const left = want - owners(this).length;
    for (;;) {
      const players = this.players();
      const reds = players.filter(p => p.info.team === 0).length;
      const bots = players.filter(p => p.bot && !isEscort(p));
      const others = players.filter(p => !isEscort(p)).length;
      const lead = unescorted(this, players);
      if (others > left && bots.length) {
        const big = reds > players.length - reds ? 0 : 1;
        const out = bots.reverse().find(p => p.info.team === big) ?? bots[0];
        this.peers.delete(out.conn);
        this.ctf.leave(out.info.id);
        this.freed.add(out.info.id);
      } else if (lead && players.length < this.rules.maxPlayers) {
        enlistEscort(this, lead);
      } else if (others < left) {
        this.enlist(players);
      } else {
        return;
      }
    }
  },
};
