// The page's runner as one of the Dictator's guards (Config.guard, src/client/guards/): the caves' chunk
// loaded, his outfit built, his id told. A tree from before it draws the marine he is.
import type { setGuards } from '../src/client/guards/state';
import type * as Kit from '../src/client/caves/kit';
import type { Config } from './shots-types';

const [state] = Object.values(
  import.meta.glob<{ setGuards: typeof setGuards }>('../src/client/guards/state.ts', {
    eager: true,
  }),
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
  state.setGuards([id]);
};
