// The caves on the host (docs/CAVES.md): what each ambush has sent, whose each of the brood is, and the
// scenes played. How far he is is the world's (state.ts); who comes in and when, the room's (room/caves.ts).
import { NOBODY } from '../types';
import { ALOFT, FOUND } from './data';
import { noPlan } from './chief/state';
import type { Duel } from './chief/state';
import { has, plus } from './state';
import type { CavesState, CavesWire } from './state';
import { BLOWS } from '../weak/data';
import { setWeak } from '../weak';
import type { World } from '../world';
import { PART } from './types';
import type { Part, Vec3 } from './types';

/** An ambush under way: how many it has sent, and the tick the next may come. */
export interface Run {
  on: boolean;
  sent: number;
  next: number;
  /** Its lairs whose one waits there already, a bit each. */
  early: number;
}

const idle = (): Run => ({ on: false, sent: 0, next: 0, early: 0 });

export class Caves {
  /** How far he is: the world's own (World.caves). */
  public readonly state: CavesState;
  /** The health each egg of the wall has lost, fractions kept (room/caves/eggs.ts): it survives his deaths. */
  public hurt: number[] = [];
  /** He has played: until then the room waits for him (room/caves.ts waits()), for he joins behind a menu. */
  public awake = false;
  /** Each ambush, by its place in CavesDef.ambushes. */
  public runs: Run[] = [];
  /** The ambush each of the brood came with, by id. */
  public owner = new Map<number, number>();
  /** The place each of the guards has on their ground, and those who have joined the fight on it, by id: undefined before it starts (room/caves/guards.ts). */
  public posts = new Map<number, Vec3>();
  public joined?: Set<number>;
  /** Those that wait still on their wall or ceiling, their ambush yet to start (room/caves/lairs.ts), or in the plain, by id. */
  public waiting = new Set<number>();
  /** Since when each of the brood is out of his sight, a tick, by id (room/caves/lost.ts). */
  public lost = new Map<number, number>();
  /** The marine of `latched` risen (room/caves/riser.ts): his zombie's id, NOBODY once it was put down, undefined before. */
  public riser?: number;
  /** The tick the last one came down on him, or will once its warning is over (room/caves/aloft.ts). */
  public came = -ALOFT.GAP;
  /**
   * The chief of the guards (room/caves/chief.ts, ward.ts): the ticks until which nothing makes him stumble, a parry of his attack has him open, and the last block of his was told at.
   */
  public chief = { firm: 0, open: 0, told: 0 };
  /** His fight alone, as the snapshots have it, and what he means to do next (room/caves/specials.ts); none while he hangs back or is not there. */
  public duel?: Duel;
  public plan = noPlan();
  /** The last blow has fallen on him: untouchable, he gets away as this tick ends (room/caves/escape.ts). */
  public yielded = false;
  /** The tick his last man fell. */
  public alone = 0;
  /** The scenes played this match, a bit each. */
  public played = 0;
  /** The keys of his last input in the cinematic, undefined before its first; and whether a new press skips it. */
  public keys?: number;
  public skip = false;
  /** CavesState.returns when the room last looked. */
  public seen = 0;
  /** The part a match starts at. */
  private readonly from: Part;
  private readonly world: World;

  /** `from`: the part it starts at (Rules.escapeStep). */
  public constructor(world: World, from = 0) {
    this.world = world;
    this.state = world.caves!;
    this.from = Math.max(0, Math.min(PART.ASCENT, Math.floor(from) || 0)) as Part;
    this.reset();
  }

  /** A new match. */
  public reset(): void {
    this.begin(this.from);
  }

  /** At the start of the part `from`, with the weapons found by then and what comes before it over. */
  public begin(from: Part): void {
    const { state } = this;
    const before = (l: readonly { part: Part }[]) =>
      l.reduce((m, { part }, i) => (part < from ? plus(m, i) : m), 0);
    state.part = from;
    // The first lies in the PIT, the second in the TUNNELS; the third comes in the last part's own fight.
    state.found = (from > PART.PIT ? FOUND.first : 0) | (from > PART.TUNNELS ? FOUND.second : 0);
    state.taken = 0;
    state.gone.fill(0);
    state.done = before(state.def.ambushes);
    [state.called, state.came, state.fell, state.back] = [false, 0, false, undefined];
    const behind = !!state.def.wall && state.def.wall.part < from;
    this.hurt = state.wall.map((_, k) => {
      setWeak(this.world, k, behind ? BLOWS.egg : 0, behind);
      return behind ? BLOWS.egg : 0;
    });
    [state.scene, state.t] = [-1, 0];
    this.played = before(state.def.scenes);
    this.runs = state.def.ambushes.map(idle);
    this.riser = undefined;
    this.forget();
    this.came = -ALOFT.GAP;
  }

  /** The brood is gone from the room: none is of an ambush any more, nor waits in a lair, nor is about to drop. */
  public forget(): void {
    this.owner.clear();
    this.waiting.clear();
    this.posts.clear();
    this.joined = undefined;
    this.lost.clear();
    this.runs.forEach(r => (r.early = 0));
    this.chief = { firm: 0, open: 0, told: 0 };
    this.duel = undefined;
    this.yielded = false;
    this.state.offered = false;
    [this.state.diver, this.state.dive] = [NOBODY, 0];
  }

  /**
   * He is back from a death: an ambush of the current part that was not over starts afresh when he steps
   * into its zone again; one he had left behind under way is over.
   */
  public again(): void {
    const { state } = this;
    this.runs.forEach((r, i) => {
      if (r.on && !has(state.done, i)) {
        if (state.def.ambushes[i].part < state.part) {
          state.done = plus(state.done, i);
        }
        Object.assign(r, idle());
      }
    });
    this.forget();
  }

  public wire(): CavesWire {
    const { part, found, taken, gone, done, called, came, fell, offered, scene, t, diver, dive } =
      this.state;
    const eggs = this.state.wall.map(e => e.blows);
    return {
      part,
      found,
      taken,
      gone,
      done,
      eggs,
      called,
      came,
      fell,
      offered,
      scene,
      t,
      diver,
      dive,
      ...(this.duel && { chief: this.duel }),
    };
  }
}
