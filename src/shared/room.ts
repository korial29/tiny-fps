import { INPUT_BURST, RULES, TICK_HZ } from './constants/core';
import { Ctf } from './ctf';
import { DEATHMATCH_TIME, FRAG_LIMIT, isDeathmatch } from './deathmatch';
import { isZone } from './zone';
import { ZONE_SCORE, ZONE_TIME } from './zone/data';
import { isAssassination } from './assassination';
import { ASSASSINATION_TIME, OFFICER_DOWNS } from './assassination/data';
import { appoint } from './room/officer';
import { isEscortMode } from './vip';
import { ESCORT_TIME, VIP_DOWNS } from './vip/data';
import { appointVip } from './room/vip';
import { isBoss } from './boss';
import { BOSS_DOWNS } from './boss/data';
import { BOSSES, bossOf } from './boss/kinds';
import { awaits, reign } from './room/boss';
import { films } from './room/boss/intro';
import { isAssault } from './assault';
import { ASSAULT_TIME, ONLY_TIME } from './assault/data';
import { land, waits } from './room/assault';
import { swing } from './doors';
import { mapKey, mapOf } from './maps';
import { revoltMaps } from './revolt/registry';
import { modeOf } from './mode';
import { navOf } from './nav';
import { fade } from './ninja/clouds';
import type { Cloud } from './ninja/clouds';
import type { Body } from './physics';
import { stepOf } from './plasma';
import type { Flying } from './plasma';
import { drive } from './rover/drive';
import { skid } from './rover/geometry';
import { vacant } from './rover/vacant';
import { Station } from './station';
import { SURVIVAL_TIME, WAVE_BREAK, isSurvival } from './survival';
import { NOBODY } from './types';
import type { Conn, Every, PlayerState, Rover, Rules } from './types';
import { build, platesOf, vestsOf } from './world';
import type { World, WorldDef } from './world';
import { TickStats } from './room/tickstats';
import type { RoomStats } from './room/tickstats';
import { MAX_CATCH_UP, setEvery, NEW } from './room/shared';
import type { Player, Wear } from './room/shared';
import { harming } from './room/harm';
import { havensOf } from './deathmatch/havens';
import { hasCamps } from './respawn';
import { campsOf } from './respawn/camp';
import { shooting } from './room/shots';
import { striking } from './room/melee';
import { guides } from './gun/aim';
import { hunting } from './room/hunter';
import { duelling } from './room/duel';
import { driving } from './room/vehicles';
import { flowing } from './room/flow';
import { thinking } from './room/bots';
import { errant } from './room/errands';
import type { Order } from './bot/order';
import type { Intent, Squad } from './bot/types';
import { stepping } from './room/step';
import { waving } from './room/waves';
import { receiving } from './room/receive';
import { broadcasting } from './room/broadcast';
import type { TacticsHook, TeamView } from './room/view';
import type { Wounds } from './room/wounds';
import { isCaves } from './caves';
import { cavesHost } from './caves/registry';
import type { CavesHost } from './caves/registry';
import { CAVES_FIELD, CAVES_SKILL } from './caves/data';
import { isInfiltration } from './infiltration';
import { INFILTRATION_DOWNS, INFILTRATION_TIME } from './infiltration/data';
import { douse, sense } from './room/infiltration';
import { isUprising } from './uprising';
import { REVOLT_MAP, UPRISING_DOWNS, UPRISING_TIME } from './uprising/data';
import { watch } from './room/uprising';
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

  /**
   * A hold before the match (the tactics, till its commanders are ready, src/shared/tactics/match.ts): the room
   * ticks and sends its snapshots, so a joining client draws, and nothing else runs: no bot
   * thinks, no shot flies, no clock, flag or wave moves. The humans' inputs still step them.
   */
  held = false;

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

  /**
   * The vehicles are slots a mode fills and empties (the tactics' purchases, tactics/vehicles/,
   * 2026-12-22): fresh() and renew() leave them empty (rover/vacant.ts), a seated crew is behind its
   * hull whatever hits it, and a ship loads no missile. False in every other mode.
   */
  slots = false;

  /** What an arrow and a harpoon take, and the most one hit takes (room/wounds.ts): the tactics' alone, unset in every other mode. */
  wounds?: Wounds;

  /** Told of each player put down, `by` whom when it was a blow of someone's (the tactics' bounty, tactics/score.ts). */
  onDown?: (foe: Player, by?: Player) => void;

  /**
   * Who a mode plays in place of his bot, by id (the tactics' drivers, pilots and gunners): his input
   * this tick, null while he is out of play (nothing steps him), undefined to leave him to his bot.
   */
  minds = new Map<number, () => Intent | null | undefined>();

  /**
   * How many hp of shots a car's hull, then a ship's, turns into one (the tactics, whose whole squads
   * shoot at one: vehicles/data.ts PLATING). Blasts, blades and crashes go through it.
   */
  plating: readonly [number, number] = [1, 1];

  /** How many hp of shots against a plating one harpoon or disc counts for (the tactics: PIERCE). */
  pierce = 1;

  /** The share of a blast's hp a car's hull, then a ship's, takes (the tactics: BLASTED). */
  blasted: readonly [number, number] = [1, 1];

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

  /** Each team's view through a fog of war (room/view.ts, the tactics layer sets it): undefined, one snapshot for all. */
  view: TeamView | undefined;
  /** A commander's messages and the heroes his mode drives (room/view.ts, the tactics layer sets it). */
  tactics: TacticsHook | undefined;

  /** A commander's order for each bot by id (bot/order.ts, the tactics page): empty, the bots play their own game. */
  orders = new Map<number, Order>();

  /** Ticks each vehicle has stood empty in the station with nobody in it, by index in `rovers`. */
  idle: number[] = [];

  /** Survival's wave, from 1; 0 before the first (room/waves.ts). */
  wave = 0;

  /** The xenos the wave brought, the bots the room fills up to in survival. */
  horde = 0;

  /** Ticks the wave has been fought. */
  fought = 0;

  /** Ticks before the next wave comes; 0 while one is fought. */
  lull = WAVE_BREAK * TICK_HZ;

  /** Ticks each human down in survival waits before his own count runs (rest()). */
  downs = new Map<number, number>();
  /** Survival: the ticks each fallen xeno has lain, for its pool of acid (XENO_ROT). */
  rots = new Map<number, number>();

  /** Lairs given so far, so that the next one is elsewhere. */
  lairs = 0;

  /** Missing rules fall back to RULES. The map is the rules' one, unless a definition is given. */
  public constructor(rules: Partial<Rules> = {}, def?: WorldDef) {
    const foe = BOSSES[bossOf(rules.boss)];
    this.rules = {
      ...RULES,
      ...(isSurvival(rules) ? { timeLimit: SURVIVAL_TIME } : {}),
      ...(isDeathmatch(rules) ? { scoreLimit: FRAG_LIMIT, timeLimit: DEATHMATCH_TIME } : {}),
      ...(isZone(rules) ? { scoreLimit: ZONE_SCORE, timeLimit: ZONE_TIME } : {}),
      ...(isAssassination(rules)
        ? { scoreLimit: OFFICER_DOWNS, timeLimit: ASSASSINATION_TIME }
        : {}),
      ...(isInfiltration(rules)
        ? { scoreLimit: INFILTRATION_DOWNS, timeLimit: INFILTRATION_TIME }
        : {}),
      ...(isUprising(rules) ? { scoreLimit: UPRISING_DOWNS, timeLimit: UPRISING_TIME } : {}),
      ...(isCaves(rules) ? { botSkill: CAVES_SKILL, maxPlayers: CAVES_FIELD } : {}),
      ...(isEscortMode(rules) ? { scoreLimit: VIP_DOWNS, timeLimit: ESCORT_TIME } : {}),
      ...(isBoss(rules) ? { scoreLimit: BOSS_DOWNS, timeLimit: foe.time, map: foe.map } : {}),
      ...(isAssault(rules) ? { timeLimit: rules.landOnce ? ONLY_TIME : ASSAULT_TIME } : {}),
      ...rules,
    };
    this.mapName = mapKey(this.rules.map);
    this.world = this.built(def ?? this.drawn(this.mapName));
    this.ctf = new Ctf(this.world, this.rules);
    this.gone = this.spots();
    this.fresh();
    this.guide();
  }

  /** The definition of the map `key` as this room's rules play it. */
  drawn(key: string): WorldDef {
    const { mode, seed, boss } = this.rules;
    if (key === REVOLT_MAP && !revoltMaps()) {
      // Never Highline in its place.
      throw new Error('the insurgent city is played once its maps are loaded: loadRevolt()');
    }
    return mapOf(key, modeOf(mode), seed, bossOf(boss));
  }

  /** The world of `def` for this room: a ranked room's (conquest) has no racks (World.ranked). */
  built(def: WorldDef): World {
    const world = build(def);
    if (this.rules.ranked) {
      world.ranked = true;
    }
    world.camps = hasCamps(this.rules, def);
    return world;
  }

  /** Every vehicle of the map parked afresh: whole, empty, on its spawn; its slot empty with `slots`. */
  fresh(): void {
    this.rovers = this.parked();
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
    this.world = map === this.mapName && world ? world : this.built(this.drawn(this.mapName));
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
      const world = this.built(this.drawn(this.next));
      if (isDeathmatch(this.rules)) {
        havensOf(world);
      } else if (world.camps) {
        campsOf(world);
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

  /** What a room of the caves runs in its waves' place (room/caves/host.ts), none in every other room. */
  get den(): CavesHost | undefined {
    return this.ctf.caves && cavesHost();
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
    if (
      this.held ||
      awaits(this, players) ||
      films(this) ||
      waits(this, players) ||
      this.den?.waits(this)
    ) {
      this.sendSnapshot(now, players);
      return;
    }
    this.clouds = fade(this.clouds);
    // The infiltration's guards look and listen before they choose (room/infiltration.ts).
    sense(this, players);
    // So do the uprising's rebels (room/uprising.ts).
    watch(this, players);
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
    // The infiltration's searchlights a shot met (room/infiltration.ts).
    douse(this, players);
    // The eggs across the caves' nest that his shots met (room/caves/eggs.ts).
    this.den?.pelt(this);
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
    // The Dictator's fight: his waves, his phases and his places (room/boss.ts).
    reign(this, players);
    // The landing: its rounds, its barges and its rear (room/assault.ts).
    land(this, players);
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
    // Escort's VIP, kept or chosen afresh (a new match, or he left): room/vip.ts.
    appointVip(this, players);
    // For the steps of the ninja's grapple (ninja/grapple.ts).
    players.forEach(p => (p.state.laden = this.ctf.carrying(p.info.id) >= 0));
    this.seats();
    this.rovers.forEach((r, k) => this.dock(r, k));
    this.recall(players);
    for (const r of this.rovers) {
      if (vacant(r)) {
        continue;
      }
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
    this.sendSnapshot(now, players);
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

  /** Every SNAP_EVERY ticks, the snapshot to everyone (room/broadcast.ts), its size counted. */
  private sendSnapshot(now: number, players: Player[]): void {
    const bytes = this.broadcast(now, players);
    if (bytes !== undefined) {
      this.loop.snapBytes = bytes;
    }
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
  declare tally: (typeof harming)['tally'];
  declare shot: (typeof harming)['shot'];
  declare plunge: (typeof harming)['plunge'];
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
  declare parked: (typeof driving)['parked'];
  declare lase: (typeof driving)['lase'];
  declare launch: (typeof driving)['launch'];
  declare sight: (typeof driving)['sight'];
  declare dock: (typeof driving)['dock'];
  declare teamOf: (typeof driving)['teamOf'];
  declare targets: (typeof driving)['targets'];
  declare crash: (typeof driving)['crash'];
  declare hurt: (typeof driving)['hurt'];
  declare chip: (typeof driving)['chip'];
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
  declare recall: (typeof errant)['recall'];
  declare steer: (typeof thinking)['steer'];
  declare surely: (typeof thinking)['surely'];
  declare errands: (typeof errant)['errands'];
  declare carOf: (typeof errant)['carOf'];
  declare liftOf: (typeof errant)['liftOf'];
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
  declare receive: (typeof receiving)['receive'];
  declare broadcast: (typeof broadcasting)['broadcast'];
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
  errant,
  stepping,
  waving,
  receiving,
  broadcasting,
);
