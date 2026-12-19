import { rankFrom } from './rank/ladder';
import { INPUT_BURST, MAX_REWIND, RULES, SNAP_EVERY, TICK_HZ } from './constants/core';
import { Ctf } from './ctf';
import { DEATHMATCH_TIME, FRAG_LIMIT, isDeathmatch, sidearm } from './deathmatch';
import { isZone } from './zone';
import { ZONE_SCORE, ZONE_TIME } from './zone/data';
import { isAssassination } from './assassination';
import { ASSASSINATION_TIME, OFFICER_DOWNS } from './assassination/data';
import { appoint } from './room/officer';
import { swing } from './doors';
import { MAPS, mapKey, mapOf } from './maps';
import { modeOf } from './mode';
import { navOf } from './nav';
import { fade } from './ninja/clouds';
import type { Cloud } from './ninja/clouds';
import type { Body } from './physics';
import { stepOf } from './plasma';
import type { Flying } from './plasma';
import { decodeInput } from './protocol/input';
import { encodeSnapshot } from './protocol/encode';
import { parseText } from './protocol/text';
import type { ClientText } from './protocol/text';
import { drive } from './rover/drive';
import { park } from './rover/park';
import { skid } from './rover/geometry';
import { Station } from './station';
import { ROLE, kitOf } from './kit';
import { SURVIVAL_TIME, WAVE_BREAK, humanRole, isSurvival } from './survival';
import { NOBODY } from './types';
import type { Conn, Every, PlayerState, Rover, Rules } from './types';
import { build, platesOf, vestsOf } from './world';
import type { World, WorldDef } from './world';
import { TickStats } from './room/tickstats';
import type { RoomStats } from './room/tickstats';
import { MAX_CATCH_UP, chosen, setEvery, NEW } from './room/shared';
import type { Player, Wear } from './room/shared';
import { harming } from './room/harm';
import { havensOf } from './deathmatch/havens';
import { shooting } from './room/shots';
import { striking } from './room/melee';
import { guides } from './gun/aim';
import { hunting } from './room/hunter';
import { duelling } from './room/duel';
import { driving } from './room/vehicles';
import { flowing } from './room/flow';
import { thinking } from './room/bots';
import type { Squad } from './bot/types';
import { stepping } from './room/step';
import { waving } from './room/waves';
export { chosen } from './room/shared';

/**
 * One game, transport-agnostic. The Node server and the local host tab both drive a Room: they
 * feed it connections and frames, the room answers through Conn.send.
 *
 * - A peer joins with { t: 'join', name }: unique name (`Bob 2`), the smaller team (red on a tie)
 *   and its colour, a spawn point of the team not taken by another player; 'full' beyond
 *   rules.maxPlayers. Everyone gets a fresh 'roster' on every join and leave. Teams are not
 *   rebalanced when someone leaves: the next join fills the smaller one.
 * - Each input frame moves its player at once with move(); the INPUT_BURST bank drops the excess.
 *   rewind() answers where the others were drawn at the view tick of an input (lag compensation,
 *   at most MAX_REWIND ticks back).
 * - Every SNAP_EVERY ticks of TICK_HZ, one snapshot with every player, the score, the clock and
 *   the two flags goes to every peer. The flag rules and the match are ctf.ts's: a match ends at
 *   rules.scoreLimit or rules.timeLimit ('end' text to everyone), the end screen runs END_SCREEN
 *   seconds, then everyone is put back at a spawn of his team and the score starts again.
 *   drop(id) makes a carrier drop the flag: the hook of the tackle (step 7).
 * - The host is the player in the room the longest; when he leaves, the next oldest. Only his
 *   { t: 'map', map } counts: the map (a MAPS key) is played from the next match on, or from the
 *   next join once the room is empty. The roster tells everyone the host and the map picked.
 *   rules.lockMap ignores it: the room plays rules.map for its whole life.
 * - The map's rovers (rover.ts) are in every snapshot. A press of USE near one seats a player; a
 *   driven rover is stepped by its driver's inputs alone (ride()), a driverless one by the tick.
 *   A player on foot walks into the rovers as they stand when his input arrives (hull()); a rover
 *   stops on the others as they stand when it steps.
 *   seats() keeps the seats and the players' MODE.RIDE in step.
 * - A vehicle has VEHICLE.HP of health, the host's alone like a player's hp: every weapon takes
 *   some from the hull of one that is not of the shooter's team (teamOf()), and a shot the hull
 *   stops does not reach its crew. At 0 it blows up (wreck()): its crew goes down, a blast hurts
 *   who is near, and its wreck lies VEHICLE.WRECK ticks, moved by the tick alone, before the
 *   vehicle is parked afresh.
 */
export class Room {
  /** Every connected peer; null until it joins. */
  peers = new Map<Conn, Player | null>();

  ticks = 0;

  /** Host loop counters, read by stats() (the server's `GET /stats`). */
  private loop = new TickStats();

  /** The players and the vehicles as each snapshot of the last MAX_REWIND ticks sent them. */
  history: { tick: number; players: PlayerState[]; rovers: Rover[] }[] = [];

  world: World;

  ctf: Ctf;

  halt: (() => void) | undefined;

  rules: Rules;

  /** Round-robin cursor over the spawn points of each team, used once they are all taken. */
  rr = [0, 0];

  /** Ticks before each health pack of the map is back: 0 when it is there to take. */
  gone: number[];

  /** The plasma balls in flight, and the ones that burst since the last snapshot, which sends them once more. */
  balls: Flying[] = [];

  /** The smoke bombs' clouds, for the bots' sight (ninja/clouds.ts). */
  clouds: Cloud[] = [];

  /** Target and start tick of each Hunter's uninterrupted shoulder-laser lock. */
  hunterLocks = new Map<number, { target: number; since: number }>();

  /** The map's rovers, in the order of WorldDef.rovers, then its ships (ship.ts). */
  rovers: Rover[] = [];

  /** Collision geometry reused while a vehicle's pose is unchanged. */
  vehicleBodies = new WeakMap<Rover, { pose: number[]; ship?: boolean; bodies: Body[] }>();

  /** Ticks toward each ship's next missile, by index in `rovers`. */
  rearm: number[] = [];

  /** Each vehicle's damage short of a whole hp, by index in `rovers`. */
  wear: Wear[] = [];

  /** The key of the map being played, which the roster tells the clients. */
  mapName: string;

  /** The map the host picked for the next match, when it is another one. */
  next: string | undefined;

  /** The next map's world, built with the bots' mesh while the end screen runs rather than in the tick that starts the match. */
  ready: [map: string, world: World] | undefined;

  /** Joins so far: each player's `since`. */
  joins = 0;

  /** Ids of bots let go this tick, not given again before the next: the person who takes a bot's place would be drawn where it stood. */
  freed = new Set<number>();

  /** The orbital station's mission, on a map with a station. */
  station = new Station();

  /** The players its strike disintegrated: held down until its STATION.OUT is over. */
  out = new Set<number>();

  /** The bot of each team on an errand to the station, or -1 (errands()). */
  pilots = [-1, -1];

  /** Each team's bot roles last tick (squad()): a bot keeps its job against a teammate as near. */
  squads: Squad[] = [];

  /** Ticks each vehicle has stood empty in the station with nobody in it, by index in `rovers`. */
  idle: number[] = [];

  /** Survival's wave, from 1; 0 before the first (room/waves.ts). */
  wave = 0;

  /** The xenomorphs the wave brought, the bots the room fills up to in survival. */
  horde = 0;

  /** Ticks the wave has been fought. */
  fought = 0;

  /** Ticks before the next wave comes; 0 while one is fought. */
  lull = WAVE_BREAK * TICK_HZ;

  /** Ticks each human down in survival waits before his own count runs (rest()). */
  downs = new Map<number, number>();
  /** Survival: the ticks each fallen xenomorph has lain, for its pool of acid (XENO_ROT). */
  rots = new Map<number, number>();

  /** Lairs given so far, so that the next one is elsewhere. */
  lairs = 0;

  /** Missing rules fall back to RULES. The map is the rules' one, unless a definition is given. */
  public constructor(rules: Partial<Rules> = {}, def?: WorldDef) {
    this.rules = {
      ...RULES,
      ...(isSurvival(rules) ? { timeLimit: SURVIVAL_TIME } : {}),
      ...(isDeathmatch(rules) ? { scoreLimit: FRAG_LIMIT, timeLimit: DEATHMATCH_TIME } : {}),
      ...(isZone(rules) ? { scoreLimit: ZONE_SCORE, timeLimit: ZONE_TIME } : {}),
      ...(isAssassination(rules)
        ? { scoreLimit: OFFICER_DOWNS, timeLimit: ASSASSINATION_TIME }
        : {}),
      ...rules,
    };
    this.mapName = mapKey(this.rules.map);
    this.world = this.built(def ?? mapOf(this.mapName, modeOf(this.rules.mode), this.rules.seed));
    this.ctf = new Ctf(this.world, this.rules);
    this.gone = this.spots();
    this.fresh();
    this.guide();
  }

  /** The world of `def` for this room: a ranked room's (conquest) has no racks (World.ranked). */
  built(def: WorldDef): World {
    const world = build(def);
    if (this.rules.ranked) {
      world.ranked = true;
    }
    return world;
  }

  /** Every vehicle of the map parked afresh: whole, empty, on its spawn. */
  fresh(): void {
    this.rovers = park(this.world);
    this.rearm = [];
    this.wear = this.rovers.map(() => ({ ...NEW }));
  }

  /** The health, ammo and cell packs and the armours of the map, all there (0 ticks before each is back). */
  spots(): number[] {
    const { packs = [], ammo = [], cells = [], furies = [] } = this.world.def;
    const vests = vestsOf(this.world);
    const plates = platesOf(this.world);
    return [...packs, ...ammo, ...cells, ...vests, ...furies, ...plates].map(() => 0);
  }

  /** The host: the player in the room the longest. */
  host(): Player | undefined {
    return this.humans().reduce<Player | undefined>(
      (h, p) => (h && h.since < p.since ? h : p),
      undefined,
    );
  }

  /** The map the host picked, from now on: a new world and a new match, the players in it. */
  load(): void {
    if (this.next === undefined) {
      return;
    }
    this.mapName = this.next;
    this.next = undefined;
    const [map, world] = this.ready ?? [];
    this.ready = undefined;
    this.world =
      map === this.mapName && world
        ? world
        : this.built(mapOf(this.mapName, modeOf(this.rules.mode), this.rules.seed));
    this.ctf = new Ctf(this.world, this.rules);
    this.gone = this.spots();
    this.fresh();
    this.guide();
    this.history = [];
    this.balls = [];
    this.station.reset();
    for (const p of this.players()) {
      this.ctf.join(p.info.id, p.info.team, p.state);
    }
    this.roster();
  }

  /** The next map's world and the bots' mesh of it, built ahead (Tranquility's mesh takes some 30 ms). */
  prepare(): void {
    if (this.next !== undefined) {
      const world = this.built(mapOf(this.next, modeOf(this.rules.mode), this.rules.seed));
      if (isDeathmatch(this.rules)) {
        havensOf(world);
      }
      if (this.rules.bots) {
        navOf(world);
        navOf(world, true);
      }
      this.ready = [this.next, world];
    }
  }

  /** Number of joined players, the bots left out: a room of bots alone is empty. */
  public get size(): number {
    return this.humans().length;
  }

  /** A peer opened. Nothing is sent until it joins. */
  public connect(conn: Conn): void {
    this.peers.set(conn, null);
  }

  /** A text (JSON) or binary frame from a peer. */
  public receive(conn: Conn, data: string | ArrayBuffer): void {
    const p = this.peers.get(conn);
    if (typeof data === 'string') {
      const msg = parseText<ClientText>(data);
      if (p === null && msg?.t === 'join') {
        this.join(conn, msg.name, msg);
      } else if (
        p &&
        msg?.t === 'map' &&
        !this.rules.lockMap &&
        p === this.host() &&
        Object.hasOwn(MAPS, msg.map)
      ) {
        this.next = msg.map === this.mapName ? undefined : msg.map;
        this.roster();
      } else if (p && msg?.t === 'watch') {
        p.watch = typeof msg.id === 'number' ? msg.id : undefined;
      } else if (p && msg?.t === 'body') {
        // It changes at once, and the roster tells everyone; the class is the next step's. In a
        // ranked room (conquest) the class is kept for a whole match (the user, 2026-12-16): a new
        // one is taken on the end screen alone, and ignored while a match is on; the looks (body,
        // tone, hair) change at any time. The next match's start puts everyone back at a spawn
        // with the new class's weapons (restart()).
        const { id, name, team, color, perks } = p.info;
        let rank = p.info.rank;
        const pick = chosen(msg);
        if (this.ctf.over) {
          // The profile's new rank gives the new loadout at the next spawn (the user, 2026-12-16).
          if (msg.rank !== undefined) {
            rank = rankFrom(msg.rank);
          }
        } else if (this.rules.ranked) {
          delete pick.role;
          if (p.info.role !== undefined) {
            pick.role = p.info.role;
          }
        }
        // The region bonuses are the join's, for the whole stay.
        const info = { id, name, team, color, ...pick, rank, ...(perks ? { perks } : {}) };
        if (isSurvival(this.rules)) {
          info.role = p.bot ? ROLE.XENO : humanRole(info.role);
        }
        if (JSON.stringify(info) !== JSON.stringify(p.info)) {
          // The marine's pistol does not go over to another class as its own gun.
          if (isDeathmatch(this.rules) && info.role !== p.info.role && !p.state.down) {
            Object.assign(p.state, sidearm(info.team, kitOf(info.role, this.world.def)));
          }
          p.info = info;
          this.roster();
        }
      }
      return;
    }
    const input = p && decodeInput(data);
    if (input) {
      this.apply(p, input);
    }
  }

  /** A peer left: its player goes, the roster goes out again. */
  public disconnect(conn: Conn): void {
    const p = this.peers.get(conn);
    this.peers.delete(conn);
    if (p) {
      this.ctf.leave(p.info.id);
      this.fill();
      if (!this.size) {
        // Nobody is left to see an id taken again.
        this.freed.clear();
        this.ctf.reset();
        this.station.reset();
        this.gone.fill(0);
        this.fresh();
        this.load();
      }
      this.seats();
      this.roster();
    }
  }

  /**
   * Makes the player `id` drop the flag he carries, where he stands (the tackle of step 7).
   * False when he carries none or is not there.
   */
  public drop(id: number): boolean {
    const p = this.players().find(q => q.info.id === id);
    return !!p && this.ctf.drop(p.state);
  }

  /** One host tick. Public so tests can drive the room without a timer. */
  public tick(): void {
    this.freed.clear();
    const players = this.players();
    if (!players.length) {
      [this.balls, this.clouds] = [[], []];
      return;
    }
    const now = ++this.ticks;
    for (const p of players) {
      p.bank = Math.min(INPUT_BURST, p.bank + 1);
    }
    this.clouds = fade(this.clouds);
    this.think(players);
    for (const p of players) {
      if (!this.kit(p).hunter || p.state.down || !guides(p.state)) {
        this.hunterLocks.delete(p.info.id);
        continue;
      }
      // The lock keeps its foe while he stays on the screen; once he leaves it, it is lost and the
      // next foe in the cone starts a new one (the user, 2026-11-23).
      const lock = this.hunterLocks.get(p.info.id);
      if (lock && !this.lockedOn(p, lock.target, undefined)) {
        this.hunterLocks.delete(p.info.id);
      }
      if (!this.hunterLocks.has(p.info.id)) {
        const target = this.shoulderTarget(p, undefined);
        if (target) {
          this.hunterLocks.set(p.info.id, { target: target.id, since: now });
        }
      }
    }
    for (const b of this.balls) {
      if (!b.burst && b.left > 0) {
        this.fly(b, stepOf(b));
      }
    }
    this.heal(players);
    if (this.world.def.station && !this.ctf.over && this.station.tick() === 'strike') {
      this.strike(players);
    }
    this.hold(players);
    // The doors open to who is up, and to a rover that is driven.
    swing(
      this.world,
      players.filter(p => !p.state.down).map(p => [p.state.x, p.state.y, p.state.z]),
      this.rovers.filter(r => r.driver !== NOBODY).map(r => [r.x, r.y, r.z]),
    );
    this.surge(players);
    // Someone lying down touches no flag, nor does a driver; nor does he count in the zone (zone/).
    const turn = this.ctf.tick(
      players
        .filter(p => !p.state.down && !this.rovers.some(r => r.driver === p.info.id))
        .map(p => ({ id: p.info.id, team: p.info.team, state: p.state })),
    );
    if (turn === 'end') {
      this.end(players);
      this.prepare();
    } else if (turn === 'start') {
      this.load();
      this.restart(players);
    }
    // Assassination's officer, kept or chosen afresh (a new round, or he left): room/officer.ts.
    appoint(this, players);
    // For the steps of the ninja's grapple (ninja/grapple.ts).
    players.forEach(p => (p.state.laden = this.ctf.carrying(p.info.id) >= 0));
    this.seats();
    this.rovers.forEach((r, k) => this.dock(r, k));
    this.recall(players);
    for (const r of this.rovers) {
      // A driven rover waits for its driver's inputs.
      if (r.driver !== NOBODY) {
        this.carry(r);
        continue;
      }
      if (r.wreck) {
        skid(r);
      }
      if (drive(r, undefined, this.world, this.rovers, j => this.crash(r, j))) {
        this.sink(r);
      } else {
        this.carry(r);
      }
    }
    this.seats();
    if (now % SNAP_EVERY === 0) {
      this.history.push({
        tick: now,
        players: players.map(p => ({ ...p.state })),
        rovers: this.rovers.map(r => ({ ...r })),
      });
      while (this.history[0].tick < now - MAX_REWIND) {
        this.history.shift();
      }
      // One buffer for everyone: transports must not mutate it.
      const snap = encodeSnapshot(
        {
          tick: now,
          players: players.map(p => p.state),
          ...this.ctf.wire(),
          packs: this.gone.reduce((m, t, k) => (t ? m : m + 2 ** k), 0),
          balls: this.balls,
          rovers: this.rovers,
          doors: this.world.doors?.map(d => d.open),
          station: this.world.def.station && this.station.wire(),
        },
        players,
      );
      this.loop.snapBytes = snap.byteLength;
      players.forEach(p => p.conn.send(snap));
      // Every snapshot reaches every peer (WebSocket, BroadcastChannel): a burst is sent once.
      this.balls = this.balls.filter(b => !b.burst && b.left > 0);
    }
  }

  /**
   * Drives tick() with a timer. An accumulator on performance.now() keeps the
   * simulation at TICK_HZ whatever the timer jitter; after a stall at most
   * MAX_CATCH_UP ticks are replayed and the rest of the backlog is dropped.
   * `every` replaces setInterval, e.g. with a Worker-backed timer that
   * background tabs do not throttle.
   */
  public start(every: Every = setEvery): void {
    if (this.halt) {
      return;
    }
    const dt = 1000 / TICK_HZ;
    let last = performance.now();
    let acc = 0;
    this.halt = every(() => {
      const now = performance.now();
      const late = now - last - dt;
      acc += now - last;
      last = now;
      let n = 0;
      for (; acc >= dt && n < MAX_CATCH_UP; n++) {
        const t0 = performance.now();
        this.tick();
        this.loop.tick(performance.now() - t0);
        acc -= dt;
      }
      // Whole ticks the backlog cut drops, counted before acc keeps only its remainder.
      const dropped = Math.floor(acc / dt);
      acc %= dt;
      this.loop.callback(late, n, dropped);
    }, dt);
  }

  /** The host loop's tick times, catch-ups and drops (see TickStats), with the head count. */
  public stats(): RoomStats {
    const humans = this.size;
    return this.loop.summary(humans, Math.max(0, this.players().length - humans));
  }

  public stop(): void {
    this.halt?.();
    this.halt = undefined;
  }

  /**
   * The players other than `id` as player `id` drew them at `view`, the view tick of
   * one of its inputs (a u16 tick, fractional, read against the current tick and clamped to the
   * kept history): x, y, z interpolated between the two snapshots around it like the client does.
   * One the history does not hold stands where it is.
   */
  public rewind(id: number, view = 0): PlayerState[] {
    return this.past(view).filter(p => p.id !== id);
  }

  // The methods that live in src/shared/room/*.ts, on the prototype like the others.
  declare tackle: (typeof harming)['tackle'];
  declare bump: (typeof harming)['bump'];
  declare pin: (typeof harming)['pin'];
  declare kit: (typeof harming)['kit'];
  declare acid: (typeof harming)['acid'];
  declare enemies: (typeof harming)['enemies'];
  declare shot: (typeof harming)['shot'];
  declare harm: (typeof harming)['harm'];
  declare shoot: (typeof shooting)['shoot'];
  declare fly: (typeof shooting)['fly'];
  declare deflect: (typeof shooting)['deflect'];
  declare cut: (typeof striking)['cut'];
  declare punch: (typeof striking)['punch'];
  declare rail: (typeof striking)['rail'];
  declare shoulderTarget: (typeof hunting)['shoulderTarget'];
  declare lockedFoe: (typeof hunting)['lockedFoe'];
  declare lockedOn: (typeof hunting)['lockedOn'];
  declare shoulder: (typeof hunting)['shoulder'];
  declare pulse: (typeof hunting)['pulse'];
  declare guided: (typeof hunting)['guided'];
  declare ring: (typeof hunting)['ring'];
  declare scorch: (typeof hunting)['scorch'];
  declare fry: (typeof hunting)['fry'];
  declare feast: (typeof hunting)['feast'];
  declare duel: (typeof duelling)['duel'];
  declare heal: (typeof duelling)['heal'];
  declare press: (typeof duelling)['press'];
  declare strike: (typeof duelling)['strike'];
  declare hold: (typeof duelling)['hold'];
  declare seatOf: (typeof driving)['seatOf'];
  declare unseat: (typeof driving)['unseat'];
  declare ram: (typeof driving)['ram'];
  declare seats: (typeof driving)['seats'];
  declare enter: (typeof driving)['enter'];
  declare carry: (typeof driving)['carry'];
  declare sink: (typeof driving)['sink'];
  declare renew: (typeof driving)['renew'];
  declare lase: (typeof driving)['lase'];
  declare launch: (typeof driving)['launch'];
  declare sight: (typeof driving)['sight'];
  declare dock: (typeof driving)['dock'];
  declare teamOf: (typeof driving)['teamOf'];
  declare targets: (typeof driving)['targets'];
  declare crash: (typeof driving)['crash'];
  declare hurt: (typeof driving)['hurt'];
  declare wreck: (typeof driving)['wreck'];
  declare boom: (typeof driving)['boom'];
  declare splat: (typeof driving)['splat'];
  declare place: (typeof flowing)['place'];
  declare end: (typeof flowing)['end'];
  declare restart: (typeof flowing)['restart'];
  declare players: (typeof flowing)['players'];
  declare humans: (typeof flowing)['humans'];
  declare join: (typeof flowing)['join'];
  declare roster: (typeof flowing)['roster'];
  declare think: (typeof thinking)['think'];
  declare recall: (typeof thinking)['recall'];
  declare errands: (typeof thinking)['errands'];
  declare carOf: (typeof thinking)['carOf'];
  declare guide: (typeof thinking)['guide'];
  declare wanted: (typeof thinking)['wanted'];
  declare fill: (typeof thinking)['fill'];
  declare allies: (typeof thinking)['allies'];
  declare muster: (typeof thinking)['muster'];
  declare enlist: (typeof thinking)['enlist'];
  declare fixedRole: (typeof thinking)['fixedRole'];
  declare spreadRank: (typeof thinking)['spreadRank'];
  declare apply: (typeof stepping)['apply'];
  declare solids: (typeof stepping)['solids'];
  declare past: (typeof stepping)['past'];
  declare around: (typeof stepping)['around'];
  declare hulls: (typeof stepping)['hulls'];
  declare surge: (typeof waving)['surge'];
  declare rest: (typeof waving)['rest'];
  declare rise: (typeof waving)['rise'];
  declare calm: (typeof waving)['calm'];
  declare lair: (typeof waving)['lair'];
  declare fierce: (typeof waving)['fierce'];
  declare bite: (typeof waving)['bite'];
  declare sear: (typeof waving)['sear'];
  declare splash: (typeof waving)['splash'];
}

Object.assign(
  Room.prototype,
  harming,
  shooting,
  striking,
  hunting,
  duelling,
  driving,
  flowing,
  thinking,
  stepping,
  waving,
);
