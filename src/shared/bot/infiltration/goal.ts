// An infiltration's guard in the bots' chain of layers (over the bosses' goals, boss/goal.ts): he goes
// where his orders say (index.ts orderOf()), stands and looks about there, and fights as any bot whom
// the room shows him. No rack, pack, hop or dash of his own takes him off his round.
import { GUARD_TURN } from '../../infiltration/data';
import type { Vec3 } from '../../nav';
import { norm } from '../../physics';
import { BotBoss } from '../boss/goal';
import { BACK, DASH, FORWARD, JUMP, LEFT, RIGHT, SPRINT } from '../constants';
import { turn } from '../geometry';
import type { Intent, Move, Sight } from '../types';
import { stands } from '.';

export class BotWatch extends BotBoss {
  protected goalOf(s: Sight): Vec3 {
    if (!s.guard) {
      return super.goalOf(s);
    }
    this.why = s.guard.why;
    this.gaze = s.guard.gaze;
    return s.guard.to;
  }

  /** An alarm's ways are planned at once, and the quickest. */
  protected urgent(why = this.why): boolean {
    return why === 'chase' || why === 'search' || why === 'shelter' || super.urgent(why);
  }

  /** A guard who stands: his look turns to where he watches. Undefined on his way, or with a foe shown to him. */
  protected sentinel(s: Sight): Intent | undefined {
    const g = s.guard;
    const p = s.me.state;
    if (
      !g ||
      !p.ground ||
      !stands(g, p) ||
      s.others.some(o => o.team !== s.me.team && !o.state.down)
    ) {
      return undefined;
    }
    this.why = g.why;
    this.goal = undefined;
    this.foe = -1;
    this.pitch = 0;
    const off = turn(this.look, g.gaze ?? this.look);
    this.look = this.aim = norm(this.look + Math.max(-GUARD_TURN, Math.min(GUARD_TURN, off)));
    return { keys: 0, yaw: this.look, pitch: 0 };
  }

  /** What he presses, less every step of a sentry at his post: no strafe, dash or lunge takes him off his tower. */
  protected rooted(s: Sight, keys: number): number {
    return s.guard?.rooted && stands(s.guard, s.me.state)
      ? keys & ~(FORWARD | BACK | LEFT | RIGHT | JUMP | DASH | SPRINT)
      : keys;
  }

  /** A guard who does not run neither sprints nor dashes, but on a route's leg, flown to the letter. */
  protected gait(s: Sight, move: Move): Move {
    return !s.guard || s.guard.pace === 'run' || this.steps[this.step]?.leg
      ? move
      : { ...move, keys: move.keys & ~(SPRINT | DASH | (move.exact ? 0 : JUMP)) };
  }
}
