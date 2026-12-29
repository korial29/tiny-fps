// The page's runner as one of the Dictator's guards (Config.guard, src/client/guards/): the caves' chunk
// loaded and his outfit built. shots/main.ts tells his kind, as a roster does; here is what no roster says of
// him: his chief's outfit, the halberd in his hands. A tree from before either draws him without it.
import type * as State from '../src/client/guards/state';
import type * as Hold from '../src/client/guards/hold';
import type * as Kit from '../src/client/caves/kit';
import type { Config } from './shots-types';

const [state] = Object.values(
  import.meta.glob<Partial<typeof State>>('../src/client/guards/state.ts', { eager: true }),
);
const [hold] = Object.values(
  import.meta.glob<typeof Hold>('../src/client/guards/hold.ts', { eager: true }),
);
const [kit] = Object.values(
  import.meta.glob<typeof Kit>('../src/client/caves/kit.ts', { eager: true }),
);

export const guardReady = async (cfg: Config, id: number) => {
  if (!cfg.guard || !state) {
    return;
  }
  await kit.loadCavesKit();
  kit.cavesKit.guard?.steps(false, true).forEach(step => {
    while (step()) {}
  });
  if (cfg.chief) {
    state.setChief?.(id);
  }
  if (cfg.halberd) {
    state.setHalberd?.(id, cfg.halberd);
  }
};

/** The guard's hands on his halberd: his pose, and how closed they are; none without one, or in a tree from before it. */
export const guardHold = ({ guard, halberd }: Config) =>
  guard && halberd && hold ? { pose: hold.held(halberd), curls: hold.curlsOf(halberd) } : undefined;
