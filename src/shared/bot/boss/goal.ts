// The Dictator's fight's goals (mode 'boss', bot/boss/): over escort's (vip/goal.ts), by its phase.
// Phase 1, his guards hold their lane's posts up the rostrums and galleries and behind the cover,
// then push south at red, while red's bots hunt them (he, on his throne, is no target: room/boss.ts
// aloof()). With the saber he walks at his mark (Throne.foe), steps back when surrounded, and red's
// bots spread round him, blades behind him, guns at 6 to 15 m; in the storm its blades wait for him
// to sink. They step out of his told blows and his lightning, and execute him. At the last, he holds his bunker and
// leads his rockets at the reds bunched or in sight; red's guns flank it (a door, the roof by the
// hatch, the slit's angles last) and take cover when hit, its blades go in by the doors.
import { ACT, ATTACKERS, DICTATOR, OFF_SEAT, PHASE } from '../../boss/data';
import type { Seat } from '../../boss/data';
import type { Vec3 } from '../../nav';
import { glory } from '../../tackle';
import { KEY } from '../../types';
import type { Strike } from '../../types';
import { launcher } from '../arsenal';
import type { Arm } from '../arsenal';
import { leaderOf } from '../follow';
import { ASIDE, FORWARD, SPRINT } from '../constants';
import { at, flat, keysFor, toward, turn } from '../geometry';
import type { Intent, Seen, Sight } from '../types';
import { BotLand } from '../assault/goal';
import {
  blade,
  closeIn,
  clusterPull,
  coverOf,
  duelKeys,
  flanksOf,
  postOf,
  retreatOf,
  ringSpot,
  standoff,
  stormOf,
  strikeIn,
  waitSpot,
} from '.';
import type { BossSight } from '.';
import {
  BLIND,
  BUNKER_LEAD,
  COVER_TICKS,
  HATCH_IN,
  HOLD_MAX,
  HOLD_MIN,
  POST_AT,
  CUT_CONE,
  DODGE_SHARE,
  MARK_SHARE,
  REACH,
  RETREAT_GAP,
  RETREAT_TICKS,
  STANDOFF,
  VOLLEY,
} from './data';
import { boltDodge, lineDodge } from './dodge';

const seat = ([x, y, z]: Seat): Vec3 => [x, y, z];

/** His launcher in the bunker, VOLLEY rockets a volley. */
const ROCKETS = launcher(VOLLEY);

export class BotBoss extends BotLand {
  /** A guard: the post of its lane it goes to, and the tick it moves on (0: not there yet). */
  private stage = 0;

  private holdTill = 0;

  /** The Dictator stepping back, where to and till when (retreatOf()). */
  private away: Vec3 | undefined;

  private awayTill = -Infinity;

  /** Red in the bunker phase: in cover till then, and its health last tick. */
  private coverTill = 0;

  private hpWas = -1;

  /** Red: whether it steps out of the blow he tells now, weighed once as he winds it up (-1: not yet). */
  private wary = -1;

  /** Red: the bolts told now, by their place, and whether it leaves each one's mark. */
  private marks = new Map<string, boolean>();

  /** Red at its bunker spot: ticks it has seen nobody to fight there. */
  private blind = 0;

  /** The Dictator's katana: his last lunge, dash and arc, and his combo (duelKeys()). */
  private blade = blade();

  protected goalOf(s: Sight): Vec3 {
    const b = s.boss;
    if (!b || leaderOf(s)) {
      return super.goalOf(s);
    }
    const { me } = s;
    const p = me.state;
    const hit = this.hpWas >= 0 && p.hp < this.hpWas;
    this.hpWas = p.hp;
    if (me.id === b.boss) {
      return this.dictator(s, b);
    }
    // Health when low, then a gun from its own side's racks, as a bot of its class does.
    const home = s.world.def.teams[me.team];
    const pack = this.mend(s);
    if (pack) {
      return pack;
    }
    if (this.bare(s) && home.rack) {
      this.why = 'gun rack';
      return home.rack;
    }
    const rack = this.detour(s, [home]);
    if (rack) {
      return rack;
    }
    if (me.team === DICTATOR) {
      return this.guard(s, b);
    }
    const him = s.others.find(o => o.id === b.boss && !o.state.down);
    if (b.phase === PHASE.THRONE || !him) {
      return this.cull(s, b);
    }
    const reds = this.reds(s);
    if (b.act === ACT.BROKEN && b.take) {
      this.why = 'execute';
      return at(him.state);
    }
    if (b.phase !== PHASE.BUNKER) {
      this.why = 'duel';
      // Round the floor under him: in the storm he hangs over it, out of the blades' reach till he sinks.
      const under = { ...him, state: { ...him.state, y: b.lair.arena[1] } };
      const high = him.state.y - b.lair.arena[1] > 1.2;
      return high && closeIn(p)
        ? waitSpot(me, reds, seat(b.lair.arena), home.base)
        : ringSpot(me, reds, b.phase === PHASE.STORM ? under : him, home.base);
    }
    // The bunker: its blades go in by the doors, its guns flank him.
    if (closeIn(p)) {
      this.why = 'storm';
      return stormOf(me, seat(b.lair.bunker), him, b.ground, this.climbs);
    }
    if (hit) {
      this.coverTill = this.ticks + COVER_TICKS;
    }
    const cover = this.ticks < this.coverTill ? coverOf(me, b.ground) : undefined;
    if (cover) {
      this.why = 'cover';
      return cover;
    }
    const spot = flanksOf(reds, b.ground).get(me.id);
    // At its spot with him out of sight (thrown off his seat) BLIND ticks, it goes in at him.
    const there = !!spot && flat(p.x, p.z, spot[0], spot[2]) < POST_AT;
    this.blind = there && this.foe < 0 ? this.blind + 1 : there ? 0 : this.blind;
    if (!spot || this.blind > BLIND) {
      this.why = 'storm';
      return stormOf(me, seat(b.lair.bunker), him, b.ground, this.climbs);
    }
    this.why = 'flank';
    return spot;
  }

  /**
   * Red's reflexes, before any goal: out of his lightning, out of the line of a blow he tells, his
   * execution when he is stunned before it, and the climber's drop down his hatch.
   */
  protected reflex(s: Sight): Intent | undefined {
    const b = s.boss;
    if (!b || s.me.team !== ATTACKERS || b.phase === PHASE.THRONE) {
      return undefined;
    }
    const p = s.me.state;
    if (p.lock || p.stun) {
      return undefined;
    }
    const him = s.others.find(o => o.id === b.boss && !o.state.down)?.state;
    const way =
      boltDodge(
        p,
        this.heeded(b),
        this.persona.react,
        yaw => !!this.open(s.world, p, yaw, ASIDE),
      ) ??
      (him && this.wards(s, b, him));
    if (way !== undefined && p.ground) {
      const keys = keysFor(this.aim, way);
      return { keys: keys | (keys === FORWARD ? SPRINT : 0), yaw: this.aim, pitch: this.pitch };
    }
    if (him && b.take && glory({ ...p, yaw: toward(p.x, p.z, him.x, him.z) }, [him])) {
      this.look = this.aim = toward(p.x, p.z, him.x, him.z);
      // A press of E, then up: the room wants a fresh one.
      return { keys: p.held & KEY.USE ? 0 : KEY.USE, yaw: this.aim, pitch: 0 };
    }
    return this.hatch(s);
  }

  /** The bolts told whose marks it leaves, each weighed once (MARK_SHARE). */
  private heeded(b: BossSight): Strike[] {
    const was = this.marks;
    this.marks = new Map(
      b.strikes.map(k => {
        const key = `${k.x},${k.z}`;
        return [key, was.get(key) ?? this.rnd() < MARK_SHARE + this.persona.duck];
      }),
    );
    return b.strikes.filter(k => this.marks.get(`${k.x},${k.z}`));
  }

  /** The way out of the blow he tells, when it saw it coming (weighed once a wind-up). */
  private wards(s: Sight, b: BossSight, him: Seen['state']): number | undefined {
    const runs = b.act === ACT.AIM || b.act === ACT.CHARGE;
    if (b.phase !== PHASE.SABER || !(runs || b.act === ACT.WINDUP)) {
      this.wary = -1;
      return undefined;
    }
    if (this.wary < 0) {
      this.wary = this.rnd() < DODGE_SHARE + this.persona.duck ? 1 : 0;
    }
    const p = s.me.state;
    const way = this.wary ? lineDodge(p, him, b.aim, runs) : undefined;
    return way === undefined || this.open(s.world, p, way, ASIDE)
      ? way
      : this.open(s.world, p, way + Math.PI, ASIDE)
        ? way + Math.PI
        : undefined;
  }

  /**
   * A climber storming the bunker, on its roof within HATCH_IN of the hatch over his seat, walks
   * straight into it: its mesh has no way down there, and leads it round by a door, whose lintel
   * it hangs from.
   */
  private hatch(s: Sight): Intent | undefined {
    const b = s.boss;
    const p = s.me.state;
    if (!b || b.phase !== PHASE.BUNKER || this.why !== 'storm' || !this.climbs || !p.ground) {
      return undefined;
    }
    const [x, , z] = b.lair.bunker;
    const roof = b.ground.flanks.find(f => f.at[1] > b.lair.bunker[1] + 1);
    if (!roof || Math.abs(p.y - roof.at[1]) > 0.5 || flat(p.x, p.z, x, z) > HATCH_IN) {
      return undefined;
    }
    this.look = this.aim = toward(p.x, p.z, x, z);
    return { keys: FORWARD, yaw: this.aim, pitch: 0 };
  }

  /** Thrown off his bunker seat, he walks back to it before he fires again. */
  protected flees(s: Sight): boolean {
    const b = s.boss;
    if (b?.boss !== s.me.id || b.phase !== PHASE.BUNKER) {
      return super.flees(s);
    }
    const [x, , z] = b.lair.bunker;
    return flat(s.me.state.x, s.me.state.z, x, z) > OFF_SEAT;
  }

  /**
   * The storm of the bunker goes the quickest way, and plans again when its goal drops from the
   * roof down the hatch (plan.ts urgent()).
   */
  protected urgent(why = this.why): boolean {
    return why === 'storm' || super.urgent(why);
  }

  /** In the duel he fights his mark alone (Throne.foe), in the bunker the bunched first; red counts him nearest. */
  protected favour(s: Sight, o: Seen, _d: number, range: number): number {
    const b = s.boss;
    if (!b || b.phase === PHASE.THRONE) {
      return 0;
    }
    if (s.me.id === b.boss) {
      return b.phase === PHASE.SABER
        ? o.id === b.foe
          ? 0
          : Infinity
        : -clusterPull(o, this.reds(s));
    }
    return s.me.team === ATTACKERS && o.id === b.boss ? -range : 0;
  }

  /**
   * Past the throne everyone sees all round: he knows his bunker's openings and the reds about him,
   * and they know where he is (bots both: no person is seen from behind).
   */
  protected allRound(s: Sight): boolean {
    return !!s.boss && s.boss.phase !== PHASE.THRONE;
  }

  /** In his bunker he holds the rocket launcher, all he has there (room/boss.ts). */
  protected choose(s: Sight): Arm {
    if (s.boss?.boss === s.me.id && s.boss.phase === PHASE.BUNKER) {
      return (this.arm = ROCKETS);
    }
    return super.choose(s);
  }

  /** His rockets lead their target by the whole of its flight (BUNKER_LEAD). */
  protected leadOf(s: Sight): number {
    return s.boss?.boss === s.me.id && s.boss.phase === PHASE.BUNKER
      ? BUNKER_LEAD
      : super.leadOf(s);
  }

  /** His katana in the duel: light cuts and arcs (duelKeys()). */
  protected duel(s: Sight, foe: Seen, d: number, ready: boolean): number | undefined {
    if (s.boss?.boss !== s.me.id || s.boss.phase !== PHASE.SABER) {
      return undefined;
    }
    const p = s.me.state;
    // In reach his cuts sweep wide (the across cuts' arc): his look within CUT_CONE of the foe will
    // do, where fight()'s `ready` wants the narrow CONE a shot does.
    const q = foe.state;
    const facing = Math.abs(turn(this.aim, toward(p.x, p.z, q.x, q.z))) < CUT_CONE;
    const set = ready || (d < REACH && facing && this.ticks - this.since > this.persona.react);
    return duelKeys(this.blade, d, q.y - p.y, this.ticks, !!p.swing, set, this.rnd(), strikeIn(q));
  }

  /** Red's players, it among them. */
  private reds(s: Sight): Seen[] {
    return [s.me, ...s.others].filter(o => o.team === ATTACKERS);
  }

  /** The Dictator: on his throne, at the red he duels or stepping back from a crowd, in his bunker. */
  private dictator(s: Sight, b: BossSight): Vec3 {
    if (b.phase === PHASE.THRONE) {
      this.why = 'throne';
      return seat(b.lair.throne);
    }
    if (b.phase === PHASE.BUNKER) {
      this.why = 'bunker';
      return seat(b.lair.bunker);
    }
    const reds = this.reds(s);
    // A step back, then RETREAT_GAP before the next: he fights his way out, he does not flee.
    if (this.ticks >= this.awayTill) {
      this.away = this.ticks >= this.awayTill + RETREAT_GAP ? retreatOf(s.me, reds) : undefined;
      this.awayTill = this.away ? this.ticks + RETREAT_TICKS : this.awayTill;
    }
    if (this.away) {
      this.why = 'retreat';
      return this.away;
    }
    // His mark is the room's choice (room/boss/saber.ts): none, he stands and looks round.
    const foe = reds.find(o => o.id === b.foe && !o.state.down);
    this.why = 'duel';
    return at((foe ?? s.me).state);
  }

  /** The red nearest `me`, up. */
  private closest(s: Sight, team: number): Seen | undefined {
    const p = s.me.state;
    return s.others
      .filter(o => o.team === team && !o.state.down)
      .reduce<Seen | undefined>(
        (a, o) =>
          !a || flat(p.x, p.z, o.state.x, o.state.z) < flat(p.x, p.z, a.state.x, a.state.z) ? o : a,
        undefined,
      );
  }

  /**
   * A guard: its lane's posts one after the other, each held HOLD_MIN to HOLD_MAX ticks, then the
   * nearest red. One with its blade out pushes at once.
   */
  private guard(s: Sight, b: BossSight): Vec3 {
    const p = s.me.state;
    const post = closeIn(p) ? undefined : postOf(b.ground, s.me.id, this.stage);
    if (post) {
      const there = flat(p.x, p.z, post[0], post[2]) < POST_AT && Math.abs(p.y - post[1]) < 1;
      if (there && !this.holdTill) {
        this.holdTill = this.ticks + HOLD_MIN + Math.floor(this.rnd() * (HOLD_MAX - HOLD_MIN));
      }
      if (this.holdTill && this.ticks >= this.holdTill) {
        [this.stage, this.holdTill] = [this.stage + 1, 0];
      }
      this.why = 'post';
      return post;
    }
    const red = this.closest(s, ATTACKERS);
    this.why = 'hunt';
    return red ? at(red.state) : seat(b.lair.arena);
  }

  /** Red in phase 1: its blades at the nearest guard, its guns at STANDOFF from him. */
  private cull(s: Sight, b: BossSight): Vec3 {
    const guard = this.closest(s, DICTATOR);
    this.why = 'hunt';
    if (!guard || guard.id === b.boss) {
      return seat(b.lair.arena);
    }
    return closeIn(s.me.state) ? at(guard.state) : standoff(s.me, guard, STANDOFF);
  }
}
