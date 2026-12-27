// What demo/shots/main.ts takes from survival and the glory kill's victim, where the tree has them
// (had()): a ref from before them draws the runner alone.
import { had } from './had';
import type * as Crawlers from '../src/shared/survival/crawler/data';
import type * as Death from '../src/client/play/victim/death';
import type * as Kin from '../src/client/survival/crawler/kin';
import type * as Kits from '../src/shared/survival/crawler/kits';
import type * as Survival from '../src/client/survival/kit';
import type * as Victim from '../src/client/play/victim/victim';
import type * as Wire from '../src/shared/protocol/constants';

export const { loadBrood } = had(
  import.meta.glob<typeof Survival>('../src/client/survival/kit.ts', { eager: true }),
);
export const { zombieKit } = had(
  import.meta.glob<typeof Kits>('../src/shared/survival/crawler/kits.ts', { eager: true }),
);
export const { setKin } = had(
  import.meta.glob<typeof Kin>('../src/client/survival/crawler/kin.ts', { eager: true }),
);
export const { killerOf, victimShot, createSuffering } = had(
  import.meta.glob<typeof Victim>('../src/client/play/victim/victim.ts', { eager: true }),
);
export const { createDeathCam } = had(
  import.meta.glob<typeof Death>('../src/client/play/victim/death.ts', { eager: true }),
);
export const {
  KIND,
  LATCH_NEAR = 0,
  RISE = 0,
  ZOMBIE_RISE = 0,
} = had(
  import.meta.glob<typeof Crawlers>('../src/shared/survival/crawler/data.ts', { eager: true }),
);
export const { RISE_STEP = 1 } = had(
  import.meta.glob<typeof Wire>('../src/shared/protocol/constants.ts', { eager: true }),
);
