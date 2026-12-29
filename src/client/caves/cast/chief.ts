// Which of the room's guards wears their chief's outfit after his scene (`threat`): the one who starts where it left
// him, until he goes down. The page works it out: the room has no chief, and gives his id to another after him.
import type { CavesDef } from '../../../shared/caves/types';
import type { PlayerState } from '../../../shared/types';
import { isGuard, setChief } from '../../guards/state';

/** How near that place a guard is first seen to be him, metres: the next of them stands over 6 m off. */
const NEAR = 2.5;

export const followChief = (def: Pick<CavesDef, 'scenes'>) => {
  const start = def.scenes.find(s => s.kind === 'threat')?.path[0];
  /** The guards up at the last frame and at this one, and the chief among them. */
  let [was, now] = [new Set<number>(), new Set<number>()];
  let chief: number | undefined;
  const lose = () => {
    if (chief !== undefined) {
      setChief(chief, false);
    }
    chief = undefined;
  };
  return {
    /** The players but him, each frame. */
    see(others: readonly PlayerState[] = []): void {
      if (!start) {
        return;
      }
      [was, now] = [now, was];
      now.clear();
      let there = false;
      for (const p of others) {
        // Down, he keeps it as he lies there.
        there ||= p.id === chief;
        if (p.down || !isGuard(p.id)) {
          continue;
        }
        now.add(p.id);
        if (was.has(p.id)) {
          continue;
        }
        if (Math.hypot(p.x - start[0], p.z - start[2]) < NEAR) {
          lose();
          setChief((chief = p.id));
          there = true;
        } else if (p.id === chief) {
          lose();
        }
      }
      if (!there) {
        lose();
      }
    },
    lose,
  };
};
