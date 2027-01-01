// The page's runner as the Jarl (Fly.jarl, src/client/jarl/), in one of his looks and standing as his
// shape is judged. A tree from before him draws the page's runner.
import type { Pose } from '../src/client/rig';
import type { Decor } from '../src/client/render/scene';
import type * as Blades from '../src/client/jarl/blades';
import type { jarlKit, loadJarl } from '../src/client/jarl/kit';
import type { LOOKS, setJarl, tellJarl } from '../src/client/jarl/state';
import type { JarlPlay } from '../src/client/pose/report/jarl';
import { DOWN_TICKS } from '../src/shared/constants/guns';
import type { PlayerState } from '../src/shared/types';
import type { Config } from './shots-types';

const kit = Object.values(
  import.meta.glob<{ jarlKit: typeof jarlKit; loadJarl: typeof loadJarl }>(
    '../src/client/jarl/kit.ts',
    { eager: true },
  ),
)[0];
const state = Object.values(
  import.meta.glob<{ LOOKS: typeof LOOKS; setJarl: typeof setJarl; tellJarl: typeof tellJarl }>(
    '../src/client/jarl/state.ts',
    { eager: true },
  ),
)[0];

/** His blades of energy, since 2027-01-01. */
const [blades] = Object.values(
  import.meta.glob<typeof Blades>('../src/client/jarl/blades.ts', { eager: true }),
);
/** The Decor `d` of a map other than his den with what lights them, which only the den's brings. */
export const jarlLit = (d: Decor): Decor =>
  blades ? { ...d, lasers: d.lasers ?? blades.lasers } : d;

/** Loads his model and builds it, the time each step took on the console. */
export const jarlReady = async (cfg: Config) => {
  if (!cfg.jarl || !kit) {
    return;
  }
  await kit.loadJarl();
  kit.jarlKit.steps?.().forEach(step => step());
};

/** He stands as his model is judged, by the camera. */
let pinned = false;

/** The played move `j` of the runner `p` told after the physics tick `k`, as the snapshots tell it; put down when it kills him. */
export const jarlFights = (p: PlayerState, j: JarlPlay, k: number) => {
  state.tellJarl(p.id, j.word(k, p));
  if (j.dies !== undefined && k >= j.dies) {
    p.down = Math.max(1, DOWN_TICKS - (k - j.dies));
  }
};

/** Makes the runner `id` the Jarl in the look `n` of LOOKS, or nobody without: the pose to lay on him. */
export const jarlSeen = (id: number, n?: number): ((pose: Pose) => Pose) | undefined => {
  if (n === undefined || !kit?.jarlKit.stand) {
    if (pinned) {
      state?.setJarl(undefined);
    }
    pinned = false;
    return undefined;
  }
  pinned = true;
  state.setJarl(id, state.LOOKS[n]);
  const { rot, hips } = kit.jarlKit.stand(state.LOOKS[n].arms);
  return pose => ({ ...pose, rot, hips });
};
