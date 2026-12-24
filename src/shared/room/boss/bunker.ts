// The Dictator's last stand in the room (docs/BOSS.md "BUNKER"): his bot's rockets counted in volleys,
// the launcher too hot after them, a rusher shoved out, his last guards called at half his bar.
import {
  COOL,
  LAST_WAVE,
  SHOVE_FROM,
  SHOVE_GAP,
  SHOVE_PUSH,
  SHOVE_R,
  SHOVE_WIND,
  VOLLEYS,
} from '../../boss/acts';
import { ACT } from '../../boss/data';
import type { Throne } from '../../boss/match';
import { toward } from '../../bot/geometry';
import { STUMBLE_TICKS } from '../../constants/movement';
import type { Player } from '../shared';
import { apart, throwOff } from './body';

/** Metres over or under his feet a rusher is inside with him: not on his roof. */
const LEVEL = 1.5;

/** One tick in his bunker, `ended` the act that has just run out. */
export const bunker = (
  throne: Throne,
  boss: Player,
  reds: readonly Player[],
  ended: number | undefined,
): void => {
  const p = boss.state;
  const up = reds.filter(r => !r.state.down);
  const within = (r: number) =>
    up.filter(q => apart(p, q.state) <= r && Math.abs(q.state.y - p.y) < LEVEL);
  if (throne.enraged() && !throne.called && !throne.untouchable()) {
    throne.called = true;
    [throne.guards, throne.owed] = [[], LAST_WAVE];
  }
  // A volley is a change of his shots, however many rockets it had.
  if (p.shots !== throne.shots) {
    throne.volleys += throne.shots < 0 || throne.act !== ACT.FIGHT ? 0 : 1;
    throne.shots = p.shots;
  }
  if (ended === ACT.WINDUP) {
    within(SHOVE_R).forEach(q => throwOff(p, q.state, STUMBLE_TICKS, SHOVE_PUSH));
    throne.resume();
  } else if (ended === ACT.REST) {
    throne.volleys = 0;
    throne.resume();
  }
  if (throne.act !== ACT.FIGHT) {
    return;
  }
  const foe = boss.bot?.view().foe ?? -1;
  throne.foe = up.some(q => q.info.id === foe) ? foe : -1;
  const near = within(SHOVE_FROM)[0]?.state;
  if (throne.volleys >= VOLLEYS) {
    throne.go(ACT.REST, COOL);
  } else if (near && !throne.shoved) {
    throne.aim = toward(p.x, p.z, near.x, near.z);
    [throne.next, throne.shoved] = [ACT.REST, SHOVE_GAP];
    throne.go(ACT.WINDUP, SHOVE_WIND);
  }
};
