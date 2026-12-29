// Auto's measure (a lazy chunk, behind the loading bar): this machine timed on the match's map, and the
// settings that hold 60 fps on it. What it reads stays in this browser's storage.
import { QUALITY, sharper } from '../options/pixel';
import { drawnSize } from '../render/pixel/size';
import { timeIt } from './burst';
import type { Timed } from './burst';
import { LOWEST, Q } from './choose';
import { HEAVIER, MEASURE_VERSION, SOFTWARE, TRIES } from './data';
import { viewsOf } from './scene';
import { lag, settle } from './settle';
import type { Scene } from './scene';
import { autoSaved, extent, keep, keepNext, screenKey } from './state';
import type { Costs } from './types';

/** The pixels each quality shades on the whole screen. */
const pixels = (): Costs['px'] => {
  const [w, h] = extent();
  const at = (q: number) => {
    QUALITY.hold(q);
    const [x, y] = drawnSize(w, h);
    return x * y;
  };
  const px = { low: at(Q.low), medium: at(Q.medium), high: at(Q.high) };
  const all = sharper(w, h, devicePixelRatio) ? { ...px, ultra: at(Q.ultra) } : px;
  QUALITY.hold(undefined);
  return all;
};

/**
 * Times the machine on `scene` and keeps the settings chosen, whose frames follow from the next one on.
 * All in one task: none of its frames reaches the screen, as the caller draws the match's own after.
 * `test`: the player asked for it, so it is given longer and its result applies at once. False where
 * nothing could be timed. A measure that came to nothing is tried again at the next
 * match, TRIES in all; the lowest settings hold meanwhile when every frame was slow.
 */
export const measure = (scene: Scene, gpu: string, test = false): boolean => {
  const base = { version: MEASURE_VERSION, screen: screenKey(), gpu };
  if (SOFTWARE.test(gpu)) {
    keep({ ...base, picks: LOWEST, why: 'software' });
    return true;
  }
  const { rd, gl, world } = scene;
  if (document.hidden || gl.isContextLost() || !rd.trial) {
    return false;
  }
  let timed: Timed | undefined;
  const from = performance.now();
  const px = pixels();
  const read = new Uint8Array(4);
  try {
    rd.trial(() => {
      timed = timeIt({
        draw: viewsOf(scene),
        finish: () => {
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, read);
          return !gl.isContextLost();
        },
        quality: q => QUALITY.hold(Q[q]),
        now: () => performance.now(),
        heavier: HEAVIER[world.def.scenery ?? 'city'] ?? 1,
        ...{ px, test },
      });
    });
  } finally {
    QUALITY.hold(undefined);
  }
  const { costs, lost, slow, runs } = timed!;
  // In the browser's performance panel, to read the bursts of a choice that surprises.
  performance.measure?.('auto', { start: from, detail: { runs, costs } });
  if (costs) {
    keep(settle(autoSaved(), base, costs, test));
    return true;
  }
  if (lost) {
    return false;
  }
  const was = autoSaved();
  const fails = (was?.fails ?? 0) + 1;
  // One stall lowers nothing: the lowest settings are for a slow machine, or a second failure in a row.
  const give = slow || fails >= TRIES;
  const { picks, why } = give ? ({ picks: LOWEST, why: 'slow' } as const) : (was ?? {});
  // Kept as another machine's until TRIES: due() asks again.
  keep({
    ...base,
    gpu: fails < TRIES ? '' : gpu,
    ...(picks ? { picks } : {}),
    ...(why ? { why } : {}),
    fails,
  });
  return give;
};

/** A match lagged, its frames `seen` ms long: held against the next ones (settle.ts). Its own settings stay as they are. */
export const lagged = (seen: number) => {
  const next = lag(autoSaved(), seen);
  if (next) {
    keepNext(next);
  }
};
