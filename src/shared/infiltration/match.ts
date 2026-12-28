// An infiltration's state on the host (docs/INFILTRATION.md): the player's lives, what each guard has
// seen and heard, the alarm. The guards know the player by this alone: a guard's `place` is written
// by what he saw, heard or felt, and `sees` says whether his bot may be shown the player at all
// (room/infiltration.ts). Where they go from there is bot/infiltration/'s.
import type { Kit } from '../kit';
import { eyeHeight } from '../physics';
import type { PlayerState } from '../types';
import type { Pace } from '.';
import {
  ALARM_R,
  ALERT_CONE,
  ALERT_REACH,
  BODYGUARDS,
  BODY_EVERY,
  BODY_REACH,
  CALM_TICKS,
  CONE,
  EMPTY,
  HALF,
  HEAR_TICKS,
  HIT_GUESS,
  LAMP_FILL,
  LIT_REACH,
  LIVES,
  SHOULDERS,
  SPOT_CONE,
  SPOT_EVERY,
  SPOT_REACH,
} from './data';
import { TICK_HZ } from '../constants/core';
import { drawOf } from './draw';
import type { Draw } from './draw';
import type { WeakWire } from '../weak/state';
import { Lamp } from './lamps';
import { floorAt } from '../physics/collision';
import { fillOf, reachOf, sees } from './senses';
import type { Scene } from './senses';
import { ALERT } from './types';
import type { FortDef, SneakState } from './types';

type Vec3 = [number, number, number];

/** One of the garrison: what he knows and where he is in what he does. */
export interface Watch {
  id: number;
  role: 'officer' | 'bodyguard' | 'sentry' | 'guard';
  /** His place among those of his role: the round he walks, the officer's side he stands on, his searchlight. */
  n: number;
  /** 0 to 1: a full one raises the alarm. */
  doubt: number;
  /** He has the player before his eyes this tick. */
  sees: boolean;
  /** The alarm called him: he knows the player is there. */
  alert: boolean;
  /** What he goes to look at; absent, his round. Since when, where he then stood, and the tick he got there (-1: not yet). */
  place?: Vec3;
  since: number;
  from: Vec3;
  there: number;
  /** The points searched round the last place seen, the one he goes to and the tick he leaves it. */
  k: number;
  spot?: Vec3;
  till: number;
  /** His round: the point he goes to, the tick he leaves it (0: not there yet), and his look there. */
  step: number;
  stop: number;
  facing: number;
  pace: Pace;
  /** The tick he last placed a noise. */
  heard: number;
}

/** A body as the senses read it. */
export interface Body {
  id: number;
  state: PlayerState;
}

const at = (p: PlayerState): Vec3 => [p.x, p.y, p.z];
const gap = (p: PlayerState, v: Vec3) => Math.hypot(p.x - v[0], p.y - v[1], p.z - v[2]);
/** Where the eyes look for someone: his shoulders. */
const mark = (p: PlayerState): Vec3 => [p.x, p.y + eyeHeight(p) - SHOULDERS, p.z];

/** Guard `id` new at his `post`. */
export const fresh = (id: number, post: Pick<Watch, 'role' | 'n'>): Watch => ({
  id,
  ...post,
  doubt: 0,
  sees: false,
  alert: false,
  since: 0,
  from: [0, 0, 0],
  there: -1,
  k: 0,
  till: 0,
  step: 0,
  stop: 0,
  facing: 0,
  pace: 'walk',
  heard: -Infinity,
});

export class Sneak {
  public readonly fort: FortDef;
  public readonly draw: Draw;
  public lives = LIVES;
  /** The garrison in its order: the officer, his bodyguards, the guards. */
  public guards = new Map<number, Watch>();
  public alarm = false;
  /** Whether the player has seen the officer. */
  public spotted = false;
  public ticks = 0;
  /** The searchlights, each with its sentry (Watch.n). */
  public lamps: Lamp[] = [];
  /** Where the bodyguards stand: beside the officer's post, then beside him in his shelter (bot/infiltration/). */
  public flanks: { post: Vec3[]; shelter: Vec3[] } = { post: [], shelter: [] };
  /** The tick the player was last seen, or known to be there, in this alarm. */
  protected last = 0;
  /** The last place he was seen, or thought to be: the lamps hunt round it. */
  protected place: Vec3 | undefined;
  /** The bodies found: each is found once. */
  protected found = new Set<number>();

  public constructor(fort: FortDef, seed?: number, draw: Draw = drawOf(fort, seed)) {
    this.fort = fort;
    this.draw = draw;
    this.light();
  }

  /** The searchlights whole again, at the start of their sweeps. */
  private light(): void {
    this.lamps = (this.fort.searchlights ?? []).map((l, k) => new Lamp(l, k));
  }

  /** The `k`-th to come in: the officer, his bodyguards, a sentry for each of the searchlights, the guards. */
  protected postOf(k: number): Pick<Watch, 'role' | 'n'> {
    const n = k - 1 - BODYGUARDS;
    const lamps = this.lamps.length;
    return k === 0
      ? { role: 'officer', n: 0 }
      : n < 0
        ? { role: 'bodyguard', n: k - 1 }
        : n < lamps
          ? { role: 'sentry', n }
          : { role: 'guard', n: n - lamps };
  }

  /** The garrison's ids, the first in first. True when one is new: the room puts him at his post. */
  public staff(ids: readonly number[]): boolean {
    if (ids.length === this.guards.size && ids.every(id => this.guards.has(id))) {
      return false;
    }
    this.guards = new Map(
      ids.map((id, k) => [id, this.guards.get(id) ?? fresh(id, this.postOf(k))]),
    );
    return true;
  }

  /** A new match. */
  public reset(): void {
    this.lives = LIVES;
    this.guards.clear();
    this.found.clear();
    this.light();
    this.place = undefined;
    [this.alarm, this.spotted, this.ticks, this.last] = [false, false, 0, 0];
  }

  /** The player died: true when it was his last life. */
  public die(): boolean {
    this.lives = Math.max(0, this.lives - 1);
    return !this.lives;
  }

  /** Whether guard `id`'s bot is shown the player: he has him before his eyes and knows him for a foe. */
  public knows(id: number): boolean {
    const g = this.guards.get(id);
    return !!g?.sees && g.alert;
  }

  /** Guard `g`, standing where `p` says, goes to look at `place`. */
  private look(g: Watch, p: PlayerState, place: Vec3): void {
    if (!g.place) {
      [g.since, g.from] = [this.ticks, at(p)];
    }
    [g.place, g.there] = [place, -1];
  }

  /** The alarm: `g` calls those of `up` near him to `place`. */
  private raise(g: Body, up: readonly Body[], place: Vec3): void {
    this.call(at(g.state), up, place);
  }

  /** The alarm, given from `from`: those of `up` near it, and those already in it, go to `place`. */
  protected call(from: Vec3, up: readonly Body[], place: Vec3): void {
    this.alarm = true;
    this.last = this.ticks;
    this.place = place;
    for (const o of up) {
      const w = this.guards.get(o.id);
      if (w && (w.alert || gap(o.state, from) <= ALARM_R)) {
        w.alert = true;
        [w.place, w.since, w.there, w.k, w.spot] = [place, this.ticks, -1, 0, undefined];
      }
    }
  }

  /** A noise at `place`, heard `reach` metres round: those of `up` who hear it go and look. */
  public noise(up: readonly Body[], place: Vec3, reach: number): void {
    for (const o of up) {
      const g = this.guards.get(o.id);
      // Who has him before his eyes needs no ear.
      if (
        g &&
        !(g.sees && g.alert) &&
        gap(o.state, place) <= reach &&
        this.ticks - g.heard >= HEAR_TICKS
      ) {
        g.heard = this.ticks;
        g.doubt = Math.max(g.doubt, HALF);
        this.look(g, o.state, place);
        if (g.alert) {
          [g.since, g.k, g.spot] = [this.ticks, 0, undefined];
        }
      }
    }
  }

  /** Guard `g` was hit by a blow from `from` and lives: the alarm, toward the side it came from. */
  public hit(g: Body, up: readonly Body[], from: PlayerState): void {
    const w = this.guards.get(g.id);
    if (!w) {
      return;
    }
    const p = g.state;
    const [dx, dz] = [from.x - p.x, from.z - p.z];
    const k = Math.min(1, HIT_GUESS / (Math.hypot(dx, dz) || 1));
    w.doubt = 1;
    // One who sees him knows better.
    this.raise(g, up, w.sees ? at(from) : [p.x + dx * k, p.y, p.z + dz * k]);
  }

  /**
   * One tick of the senses: `up` the garrison on its feet, `down` its bodies, `man` the player while
   * he is up. The kit is his class's, for its run.
   */
  public tick(
    s: Scene,
    up: readonly Body[],
    down: readonly Body[],
    man: Body | undefined,
    kit: Pick<Kit, 'run'>,
  ): void {
    this.ticks++;
    for (const o of down) {
      const g = this.guards.get(o.id);
      if (g) {
        [g.sees, g.doubt, g.alert, g.place] = [false, 0, false, undefined];
      }
    }
    const sentries = new Set<number>();
    for (const o of up) {
      const g = this.guards.get(o.id);
      if (g?.role === 'sentry' && !o.state.lock) {
        sentries.add(g.n);
      }
    }
    // Pools are on the floor: a jump does not lift them.
    const p = this.alarm && this.lamps.length ? this.place : undefined;
    const place: Vec3 | undefined = p && [p[0], floorAt(s.world, p[0], p[2], p[1] + 0.1), p[2]];
    this.lamps.forEach((l, k) => l.tick(sentries.has(k), place, this.fort.start));
    const lit = this.lamps.map(l => !!man && l.lights(s, at(man.state), mark(man.state)));
    const shown = lit.includes(true);
    for (const o of up) {
      const g = this.guards.get(o.id);
      // Held in a glory kill or a lock, he sees to nothing else.
      if (!g) {
        continue;
      }
      if (o.state.lock) {
        g.sees = false;
        continue;
      }
      // A searchlight's pool takes the night away; its own sentry has his eyes on it.
      const night = man ? reachOf(man.state, kit.run) * (g.alert ? ALERT_REACH : 1) : 0;
      const reach = shown ? Math.max(night, LIT_REACH) : night;
      const d = man && sees(s, o.state, mark(man.state), reach, g.alert ? ALERT_CONE : CONE);
      const caught = g.role === 'sentry' && lit[g.n];
      g.sees = caught || d !== undefined;
      if (man && g.sees) {
        const fill = Math.max(
          caught ? 1 / (LAMP_FILL * TICK_HZ) : 0,
          d === undefined ? 0 : fillOf(d, reach),
        );
        g.doubt = g.alert ? 1 : Math.min(1, g.doubt + fill);
        if (g.doubt >= 1) {
          this.raise(o, up, at(man.state));
        } else if (g.doubt >= HALF) {
          this.look(g, o.state, at(man.state));
        }
      } else {
        g.doubt = Math.max(0, g.doubt - 1 / (EMPTY * TICK_HZ));
      }
      if ((this.ticks + g.id) % BODY_EVERY === 0) {
        const cone = g.alert ? ALERT_CONE : CONE;
        for (const b of down) {
          const lies: Vec3 = [b.state.x, b.state.y + SHOULDERS, b.state.z];
          if (!this.found.has(b.id) && sees(s, o.state, lies, BODY_REACH, cone) !== undefined) {
            this.found.add(b.id);
            g.doubt = 1;
            // The player before someone's eyes matters more than a body.
            if (!up.some(q => this.knows(q.id))) {
              this.raise(o, up, at(b.state));
            }
          }
        }
      }
    }
    if (this.alarm && this.ticks - this.last >= CALM_TICKS) {
      this.calm();
    }
    if (man && !this.spotted && this.ticks % SPOT_EVERY === 0) {
      const him = up.find(o => this.guards.get(o.id)?.role === 'officer');
      this.spotted =
        !!him && sees(s, man.state, mark(him.state), SPOT_REACH, SPOT_CONE) !== undefined;
    }
  }

  /** The alarm is over: everyone back to what he did. */
  protected calm(): void {
    this.alarm = false;
    this.place = undefined;
    for (const g of this.guards.values()) {
      [g.alert, g.doubt, g.place, g.spot] = [false, 0, undefined, undefined];
      g.stop = 0;
    }
  }

  /** A shot of the player's went from `a` to `b`: a lamp it met is out for good. */
  public shot(a: Vec3, b: Vec3): void {
    for (const l of this.lamps) {
      l.lit &&= !l.met(a, b);
    }
  }

  /** What the snapshot carries, with the state of the world's `weak` spots. */
  public wire(weak?: readonly WeakWire[]): SneakState {
    let [doubt, by, aware, looks] = [0, -1, 0, false];
    for (const g of this.guards.values()) {
      if (g.doubt > doubt) {
        [doubt, by] = [g.doubt, g.id];
      }
      aware |= g.alert || g.sees ? 1 << g.id : 0;
      looks ||= !!g.place;
    }
    return {
      alert: this.alarm ? ALERT.ALARM : looks ? ALERT.SEARCHING : ALERT.CALM,
      lives: this.lives,
      seen: this.spotted,
      doubt,
      by,
      aware,
      ...(this.lamps.length ? { lamps: this.lamps.map(l => l.wire()) } : {}),
      ...(weak?.length ? { weak: weak.map(({ blows, open }) => ({ blows, open })) } : {}),
    };
  }
}
