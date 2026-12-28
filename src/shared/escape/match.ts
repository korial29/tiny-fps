// The escape on the host (docs/ESCAPE.md): the infiltration's senses (infiltration/match.ts) with no officer
// and no lives, the alarm of the second weapon and the flight's, and who comes in by the gates. How far he
// is is the world's (state.ts), which his own steps move on.
import type { Kit } from '../kit';
import { STEP } from './types';
import type { FortDef, SneakState } from '../infiltration/types';
import { Sneak, fresh } from '../infiltration/match';
import type { Body, Watch } from '../infiltration/match';
import type { Scene } from '../infiltration/senses';
import type { WeakWire } from '../weak/state';
import type { Spawn } from '../world';
import { CRY_EVERY, FOUND, RESERVE } from './data';
import type { EscapeState } from './state';
import type { Step } from './types';

const roundAt = ([x, y, z, yaw]: Spawn): FortDef['rounds'][number] => ({
  points: [[x, y, z]],
  yaw,
});

export class Escape extends Sneak {
  /** How far he is: the world's own (World.escape). */
  public readonly state: EscapeState;
  /** The bodies the reinforcements have in the room, RESERVE at most: a fallen one's serves again. */
  public bodies = 0;
  /** He has played: until then the room waits for him (room/escape.ts waits()), for he joins behind a menu. */
  public awake = false;
  /** The reinforcements who came in so far, and the tick the next may. */
  public sent = 0;
  public next = 0;
  /** He is down, and the reinforcements on their feet went back to their gates. */
  public recalled = false;
  private readonly from: Step;
  /** The second weapon's alarm went off, and the tick of the flight's next call. */
  private rang = false;
  private cry = 0;

  /** `from`: the step it starts at (Rules.escapeStep). */
  public constructor(fort: FortDef, state: EscapeState, from = 0) {
    // Every round is walked; past them, a post at a gate for each reinforcement (summon()).
    const posts = Array.from({ length: RESERVE }, (_, k) =>
      roundAt(state.def.gates[k % state.def.gates.length]),
    );
    super(fort, undefined, { post: fort.start, rounds: [...fort.rounds, ...posts] });
    this.state = state;
    this.from = Math.max(0, Math.min(STEP.FLIGHT, Math.floor(from) || 0)) as Step;
    this.begin();
  }

  private begin(): void {
    const { state, from } = this;
    state.step = from;
    state.found = (from > STEP.POST ? FOUND.first : 0) | (from > STEP.ARMOURY ? FOUND.second : 0);
    [this.bodies, this.sent, this.next, this.cry] = [0, 0, 0, 0];
    [this.rang, this.recalled] = [false, false];
  }

  /** The guards in the room: a sentry a searchlight, one a round, and the reinforcements' bodies. */
  public get size(): number {
    return this.lamps.length + this.fort.rounds.length + this.bodies;
  }

  protected postOf(k: number): Pick<Watch, 'role' | 'n'> {
    const lamps = this.lamps.length;
    return k < lamps ? { role: 'sentry', n: k } : { role: 'guard', n: k - lamps };
  }

  /** Whether guard `id` is a reinforcement. */
  public late(id: number): boolean {
    const g = this.guards.get(id);
    return g?.role === 'guard' && g.n >= this.fort.rounds.length;
  }

  public reset(): void {
    super.reset();
    this.begin();
  }

  /** He died: the alarm is over, the flight's to start again when he is back (resume()). No death loses. */
  public die(): boolean {
    this.calm();
    return false;
  }

  /** He is back from a death: what the guards found while he lay is over too. */
  public resume(): void {
    this.recalled = false;
    this.cry = 0;
    this.calm();
  }

  /** The post of the reinforcement `id`, or of the next body to come, is at `gate`. */
  public station(gate: Spawn, id?: number): void {
    const n =
      id === undefined ? this.fort.rounds.length + this.bodies : (this.guards.get(id)?.n ?? 0);
    this.draw.rounds[n] = roundAt(gate);
  }

  /** Reinforcement `id` comes in, called to where `man` is. */
  public summon(id: number, man: Body): void {
    const g = this.guards.get(id);
    if (g) {
      const { x, y, z } = man.state;
      this.guards.set(id, {
        ...fresh(id, { role: g.role, n: g.n }),
        alert: true,
        doubt: 1,
        since: this.ticks,
        place: [x, y, z],
      });
      this.found.delete(id);
    }
  }

  public tick(
    s: Scene,
    up: readonly Body[],
    down: readonly Body[],
    man: Body | undefined,
    kit: Pick<Kit, 'run'>,
  ): void {
    const { step, found } = this.state;
    const flight = step === STEP.FLIGHT;
    if (flight && man) {
      // The reinforcements are called wherever they are.
      this.guards.forEach(g => (g.alert ||= this.late(g.id)));
    }
    if (man && (flight ? this.ticks >= this.cry : !!(found & FOUND.second) && !this.rang)) {
      const { x, y, z } = man.state;
      this.rang = true;
      this.cry = this.ticks + CRY_EVERY;
      this.call([x, y, z], up, [x, y, z]);
    }
    if (flight && this.alarm) {
      // The flight's never ends.
      this.last = this.ticks;
    }
    super.tick(s, up, down, man, kit);
  }

  public wire(weak?: readonly WeakWire[]): SneakState {
    const { step, found } = this.state;
    return { ...super.wire(weak), lives: 0, escape: { step, found } };
  }
}
