// The page's runner as the Jarl (Fly.jarl, src/client/jarl/), in one of his looks and standing as his
// shape is judged. A tree from before him draws the page's runner.
import type { Pose } from '../src/client/rig';
import type { jarlKit, loadJarl } from '../src/client/jarl/kit';
import type { LOOKS, setJarl } from '../src/client/jarl/state';
import type { Config } from './shots-types';

const kit = Object.values(
  import.meta.glob<{ jarlKit: typeof jarlKit; loadJarl: typeof loadJarl }>(
    '../src/client/jarl/kit.ts',
    { eager: true },
  ),
)[0];
const state = Object.values(
  import.meta.glob<{ LOOKS: typeof LOOKS; setJarl: typeof setJarl }>(
    '../src/client/jarl/state.ts',
    { eager: true },
  ),
)[0];

/** Loads his model and builds it, the time each step took on the console. */
export const jarlReady = async (cfg: Config) => {
  if (!cfg.jarl || !kit) {
    return;
  }
  await kit.loadJarl();
  kit.jarlKit.steps?.().forEach(step => step());
};

/** Makes the runner `id` the Jarl in the look `n` of LOOKS, or nobody without: the pose to lay on him. */
export const jarlSeen = (id: number, n?: number): ((pose: Pose) => Pose) | undefined => {
  if (n === undefined || !kit?.jarlKit.stand) {
    state?.setJarl(undefined);
    return undefined;
  }
  state.setJarl(id, state.LOOKS[n]);
  const { rot, hips } = kit.jarlKit.stand(state.LOOKS[n].arms);
  return pose => ({ ...pose, rot, hips });
};
