// A survival crawler bursts as it dies (the user, 2026-12-12, round 5): no body left lying, a wet
// splat of its plates, its legs and pale ichor (splash.ts) where it was. So does the crawler riding a
// zombie when the zombie goes down, off its head. A crawler that dies of its own latch (it goes
// into the man's body, shared/survival/crawler/zombie.ts infest()) does not burst. No DOM.
import { CRAWLER_MID, KIND } from '../../../shared/survival/crawler/data';
import { eyeHeight } from '../../../shared/physics';
import type { PlayerState } from '../../../shared/types';
import type { Vec3 } from '../../mesh';
import { kindOf } from '../crawler/kin';

export const createBursts = () => {
  /** Each crawler and zombie up last frame: where it would burst, and whether it was latched. */
  const up = new Map<number, { at: Vec3; latched: boolean }>();
  return {
    /**
     * After the crowd is drawn: bursts (`splat`) each crawler gone down since the last frame, and
     * the crawler on each zombie gone down, at its head as drawn (`heads`).
     */
    frame(
      crowd: readonly PlayerState[],
      heads: ReadonlyMap<number, readonly [Vec3, ...unknown[]]>,
      splat: (at: Vec3) => void,
    ): void {
      const seen = new Set<number>();
      for (const p of crowd) {
        const kind = kindOf(p.id);
        // Nor a guard of the caves: no crawler on him.
        if (!kind || kind === KIND.GUARD) {
          continue;
        }
        seen.add(p.id);
        const was = up.get(p.id);
        if (p.down) {
          if (was && !was.latched) {
            splat(was.at);
          }
          up.delete(p.id);
          continue;
        }
        const head = heads.get(p.id)?.[0];
        const at: Vec3 =
          kind === KIND.CRAWLER
            ? [p.x, p.y + CRAWLER_MID, p.z]
            : head
              ? [head[0], head[1] + 0.1, head[2]]
              : [p.x, p.y + eyeHeight(p), p.z];
        // A zombie's lock is its execution: its crawler bursts with the last blow.
        up.set(p.id, { at, latched: kind === KIND.CRAWLER && !!p.lock });
      }
      for (const id of up.keys()) {
        if (!seen.has(id)) {
          up.delete(id);
        }
      }
    },
  };
};
