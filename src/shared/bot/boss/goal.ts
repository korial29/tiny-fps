// A boss's fight's goals (mode 'boss', bot/boss/), the Dictator's then the Jarl's (jarl.ts) the Dreadnought's (dread.ts) and Kazehime's (kaze.ts): over escort's (vip/goal.ts), by its phase.
// Phase 1, his guards hold their lane's posts up the rostrums and galleries and behind the cover,
// then push south at red, while red's bots hunt them (he, on his throne, is no target: room/boss.ts
// aloof()). With the saber he walks at his mark (Throne.foe), steps back when surrounded, and red's
// bots spread round him, blades behind him, guns at 6 to 15 m; in the storm its blades wait for him
// to sink. They step out of his told blows and his lightning, and execute him. Round his shell they
// hold their distance and run between his balls of energy, then close in while he gathers.
import { ACT, ATTACKERS, DICTATOR, PHASE } from '../../boss/data';
import type { Seat } from '../../boss/data';
import { GATHER_WARN } from '../../boss/acts';
import { postAt } from '../../boss/kaze/places';
import { warded } from '../../boss/ward';
import { waving } from '../../boss/wave';
import type { Vec3 } from '../../nav';
import { glory } from '../../tackle';
import { KEY } from '../../types';
import type { Burst, Gale, PlayerState, Strike } from '../../types';
import type { World } from '../../world';
import { leaderOf } from '../follow';
import { ASIDE, FORWARD, JUMP, SPRINT } from '../constants';
import { at, flat, keysFor, toward, turn } from '../geometry';
import type { Intent, Seen, Sight } from '../types';
import { BotLand } from '../assault/goal';
import {
  blade,
  closeIn,
  duelKeys,
  postOf,
  retreatOf,
  ringSpot,
  skirt,
  standoff,
  strikeIn,
  waitSpot,
} from '.';
import type { BossSight } from '.';
import { dreadDodge, dreadSpot, missileDodge } from './dread';
import type { Reflex } from './dread';
import { kazeDodge, kazeSpot, priestSpot, ride, shrineSpot } from './kaze';
import { jarlDodge, opening, within, wits } from './jarl';
import {
  BLADES_AT,
  GATHER_AT,
  HOLD_MAX,
  HOLD_MIN,
  JARL_WAIT,
  MELEE_R,
  ORBS_AT,
  ORB_LOOK,
  ORB_SHARE,
  POST_AT,
  CUT_CONE,
  DODGE_SHARE,
  MARK_SHARE,
  REACH,
  RETREAT_GAP,
  RETREAT_TICKS,
  STANDOFF,
} from './data';
import { boltDodge, lineDodge, orbDodge, orbJump } from './dodge';

const seat = ([x, y, z]: Seat): Vec3 => [x, y, z];

export class BotBoss extends BotLand {
  /** A guard: the post of its lane it goes to, and the tick it moves on (0: not there yet). */
  private stage = 0;

  private holdTill = 0;

  /** The Dictator stepping back, where to and till when (retreatOf()). */
  private away: Vec3 | undefined;

  private awayTill = -Infinity;

  /** Red: whether it steps out of the blow he tells now, weighed once as he winds it up (-1: not yet). */
  private wary = -1;

  /** Red: the bolts told now, by their place, and whether it leaves each one's mark. */
  private marks = new Map<string, boolean>();

  /** Red: the bursts told, whether it heeds each, and the way it runs between their balls. */
  private heeds = new Map<Burst, boolean>();

  private weave: number | undefined;

  /** Red: the blades of wind told, whether it heeds each, and the lane of her dive. */
  private winds = new Map<object, boolean>();

  /** Red: what it makes of the Jarl's act (jarl.ts), or the Dreadnought's (dread.ts). */
  private wits = wits();

  /** On its way round the shell (skirt()): it does not strafe, which would hold it on one side. */
  private rounds = false;

  /** The Dictator's katana: his last lunge, dash and arc, and his combo (duelKeys()). */
  private blade = blade();

  protected goalOf(s: Sight): Vec3 {
    const to = this.aimOf(s);
    const b = s.boss;
    const way =
      b && s.me.id !== b.boss && warded(b)
        ? skirt(s.me.state, to, seat(b.lair.arena), s.me.id)
        : to;
    this.rounds = way !== to;
    return way;
  }

  protected dodge(w: World, p: PlayerState): number {
    return this.rounds ? 0 : super.dodge(w, p);
  }

  /** Where it goes, whatever stands between. */
  private aimOf(s: Sight): Vec3 {
    const b = s.boss;
    // The guards' chief goes where he is told (room/boss/captain.ts).
    if (!b || s.chief || leaderOf(s)) {
      return super.goalOf(s);
    }
    const { me } = s;
    const p = me.state;
    if (me.id === b.boss) {
      return this.dictator(s, b);
    }
    if (b.raid.held && b.raid.held.id !== me.id) {
      // A mate in the Jarl's hands: everyone strikes, no errand first.
      const jarl = s.others.find(o => o.id === b.boss);
      if (jarl) {
        this.why = 'free';
        return within(b.lair, ringSpot(me, this.reds(s), jarl, s.world.def.teams[me.team].base));
      }
    }
    if (waving(b.act)) {
      // The guards a boss sends run at red, no errand first, and red fights them: he is no target yet.
      return me.team === DICTATOR ? this.hunts(s, b) : this.cull(s, b);
    }
    if (b.kind === 'kazehime') {
      const to = this.windward(s, b);
      if (to) {
        return to;
      }
    }
    // Health when low, then a gun from its own side's racks, as a bot of its class does.
    const home = s.world.def.teams[me.team];
    // A guard of the Dictator's goes for none: hurt, he keeps fighting (the user, 2026-12-31).
    const pack = s.kit?.halberd ? undefined : this.mend(s);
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
    if (b.kind === 'kazehime' && !him) {
      this.why = 'shrines';
      const foes = s.others.filter(o => o.team === DICTATOR);
      return shrineSpot(me, foes) ?? seat(b.lair.arena);
    }
    if (b.phase === PHASE.THRONE || !him) {
      return this.cull(s, b);
    }
    const reds = this.reds(s);
    if (b.act === ACT.BROKEN && b.take) {
      this.why = 'execute';
      return at(him.state);
    }
    if (b.phase === PHASE.SHELL && b.act !== ACT.BROKEN) {
      this.why = 'shell';
      const gathers = b.act === ACT.GATHER && b.t > GATHER_WARN;
      const r = gathers ? (closeIn(p) ? BLADES_AT : GATHER_AT) : ORBS_AT;
      return waitSpot(me, reds, seat(b.lair.arena), home.base, r);
    }
    this.why = 'duel';
    if (b.kind === 'jarl') {
      const melee = opening(b.act) ? MELEE_R : JARL_WAIT;
      return within(b.lair, ringSpot(me, reds, him, home.base, melee));
    }
    if (b.kind === 'kazehime') {
      return within(b.lair, kazeSpot(me, reds, him, b, home.base));
    }
    if (b.kind === 'dreadnought') {
      return within(b.lair, dreadSpot(me, reds, him, b));
    }
    // Round the floor under him: in the storm he hangs over it, out of the blades' reach till he sinks.
    const under = { ...him, state: { ...him.state, y: b.lair.arena[1] } };
    const high = him.state.y - b.lair.arena[1] > 1.2;
    return high && closeIn(p)
      ? waitSpot(me, reds, seat(b.lair.arena), home.base)
      : ringSpot(me, reds, b.phase === PHASE.STORM ? under : him, home.base);
  }

  /** The bots of Kazehime's fight, before their errands: a priest by his shrine, red kept in the eye. Undefined: as any bot. */
  private windward(s: Sight, b: BossSight): Vec3 | undefined {
    const { me } = s;
    const reds = this.reds(s);
    if (me.team === DICTATOR) {
      const mine = b.kaze.shrines.findIndex(o => o.priest === me.id);
      this.why = 'shrine';
      return mine < 0
        ? undefined
        : priestSpot(
            me,
            postAt(b.lair, mine),
            reds.filter(o => o !== me),
          );
    }
    const him = s.others.find(o => o.id === b.boss && !o.state.down);
    if (b.phase !== PHASE.EYE || !him || (b.act === ACT.BROKEN && b.take)) {
      return undefined;
    }
    // Without a gun it goes for one through the storm, as a man would.
    if (this.bare(s)) {
      return undefined;
    }
    const { eye } = b.kaze;
    const pack = this.mend(s);
    if (pack && eye && flat(pack[0], pack[2], eye.x, eye.z) < eye.r) {
      return pack;
    }
    this.why = 'eye';
    return within(b.lair, kazeSpot(me, reds, him, b, s.world.def.teams[me.team].base));
  }

  /**
   * Red's reflexes, before any goal: out of his lightning, out of the line of a blow he tells, between his
   * balls of energy, and his execution when he is stunned before it.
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
    if (b.kind === 'kazehime') {
      const up = him && ride(p, him, b);
      if (up) {
        [this.look, this.aim] = [up.yaw, up.yaw];
        return up;
      }
      const now = this.blown(s, b);
      if (now.keys || (now.way !== undefined && p.ground)) {
        return this.keyed(now);
      }
      return him && this.takes(b, p, him);
    }
    if (b.kind === 'dreadnought') {
      const now = him && this.leaves(s, b, him);
      if (now && (now.keys || (now.way !== undefined && p.ground))) {
        return this.keyed(now);
      }
      return him && this.takes(b, p, him);
    }
    const way =
      boltDodge(
        p,
        this.heeded(b),
        this.persona.react,
        yaw => !!this.open(s.world, p, yaw, ASIDE),
      ) ??
      (him && (b.kind === 'jarl' ? this.sidesteps(s, b, him) : this.wards(s, b, him))) ??
      this.weaves(s, b);
    const jump = p.ground && !(p.held & JUMP) && orbJump(p, this.heed(b), b.lair.arena) ? JUMP : 0;
    if (jump || (way !== undefined && p.ground)) {
      return this.keyed({ way, keys: jump });
    }
    return him && this.takes(b, p, him);
  }

  /** A reflex as its keys, its look kept. */
  private keyed({ way, keys }: Reflex): Intent {
    const walk = way === undefined ? 0 : keysFor(this.aim, way);
    return {
      keys: walk | keys | (walk === FORWARD ? SPRINT : 0),
      yaw: this.aim,
      pitch: this.pitch,
    };
  }

  /** Its execution of `him`, stunned before it. */
  private takes(b: BossSight, p: PlayerState, him: PlayerState): Intent | undefined {
    if (b.take && glory({ ...p, yaw: toward(p.x, p.z, him.x, him.z) }, [him])) {
      this.look = this.aim = toward(p.x, p.z, him.x, him.z);
      // A press of E, then up: the room wants a fresh one.
      return { keys: p.held & KEY.USE ? 0 : KEY.USE, yaw: this.aim, pitch: 0 };
    }
    return undefined;
  }

  /** The bursts told whose balls it dodges, each weighed once, its reaction after it is told (ORB_SHARE). */
  private heed(b: BossSight): Burst[] {
    const was = this.heeds;
    this.heeds = new Map(
      b.bursts.map(k => [k, was.get(k) ?? this.rnd() < ORB_SHARE + this.persona.duck]),
    );
    return b.bursts.filter(k => k.t >= this.persona.react && this.heeds.get(k));
  }

  /** The way it runs between his balls, chosen each ORB_LOOK. */
  private weaves(s: Sight, b: BossSight): number | undefined {
    const p = s.me.state;
    if (!b.bursts.length) {
      this.weave = undefined;
    } else if ((this.ticks + s.me.id) % ORB_LOOK === 0) {
      this.weave = orbDodge(
        p,
        this.heed(b),
        b.lair.arena,
        yaw => !!this.open(s.world, p, yaw, ASIDE),
      );
    }
    return this.weave;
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

  /** The way out of what the Jarl tells. */
  private sidesteps(s: Sight, b: BossSight, him: Seen['state']): number | undefined {
    const p = s.me.state;
    return jarlDodge(
      this.wits,
      p,
      him,
      b,
      this.ticks,
      this.persona,
      () => this.rnd(),
      yaw => !!this.open(s.world, p, yaw, ASIDE),
    );
  }

  /** What it does about what the Dreadnought tells: its missiles' marks first. */
  private leaves(s: Sight, b: BossSight, him: Seen['state']): Reflex {
    const p = s.me.state;
    const { persona } = this;
    const open = (yaw: number) => !!this.open(s.world, p, yaw, ASIDE);
    const now = dreadDodge(
      ...([this.wits, s.world, p, him, b, this.ticks, persona] as const),
      ...([() => this.rnd(), open] as const),
    );
    const way = missileDodge(p, this.heeded(b), b, persona.react, open) ?? now.way;
    return { ...now, way };
  }

  /** What it does about Kazehime's blades and her lane, each weighed once (DODGE_SHARE), its reaction after it is told. */
  private blown(s: Sight, b: BossSight): Reflex {
    const p = s.me.state;
    const { gales, lane } = b.kaze;
    const was = this.winds;
    this.winds = new Map(
      [...gales, ...(lane ? [lane] : [])].map(o => [
        o,
        was.get(o) ?? this.rnd() < DODGE_SHARE + this.persona.duck,
      ]),
    );
    const heeded = gales.filter((g: Gale) => g.t >= this.persona.react && this.winds.get(g));
    const wary = !!lane && !!this.winds.get(lane);
    return kazeDodge(p, b, heeded, wary, yaw => !!this.open(s.world, p, yaw, ASIDE));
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

  /** In the duel he fights his mark alone (Throne.foe); red counts him nearest. */
  protected favour(s: Sight, o: Seen, _d: number, range: number): number {
    const b = s.boss;
    if (!b || b.phase === PHASE.THRONE) {
      return 0;
    }
    if (s.me.id === b.boss) {
      return o.id === b.foe ? 0 : Infinity;
    }
    return s.me.team === ATTACKERS && o.id === b.boss ? -range : 0;
  }

  /**
   * Past the throne everyone sees all round: he knows the reds about him, and
   * they know where he is (bots both: no person is seen from behind).
   */
  protected allRound(s: Sight): boolean {
    return super.allRound(s) || (!!s.boss && s.boss.phase !== PHASE.THRONE);
  }

  /** His katana in the duel: light cuts and arcs (duelKeys()). */
  protected duel(s: Sight, foe: Seen, d: number, ready: boolean): number | undefined {
    if (s.boss?.boss === s.me.id && s.boss.kind !== 'dictator') {
      // His blows are his acts' (room/boss/jarl/, dread/): his bot walks at his mark, no more.
      return 0;
    }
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

  /** The Dictator: on his throne, at the red he duels or stepping back from a crowd, in his shell. */
  private dictator(s: Sight, b: BossSight): Vec3 {
    if (b.phase === PHASE.THRONE) {
      this.why = 'throne';
      return seat(b.lair.throne);
    }
    if (b.phase === PHASE.SHELL) {
      this.why = 'shell';
      return seat(b.lair.arena);
    }
    const reds = this.reds(s);
    // The Jarl and the Dreadnought give no ground. A step back, then RETREAT_GAP before the next: he fights his way out, he does not flee.
    if (b.kind === 'dictator' && this.ticks >= this.awayTill) {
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
    return this.hunts(s, b);
  }

  /** At the nearest red. */
  private hunts(s: Sight, b: BossSight): Vec3 {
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
