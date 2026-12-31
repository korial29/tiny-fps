// The page's runner as one of the Dictator's guards (Config.guard, src/client/guards/): the caves' chunk
// loaded and his outfit built. shots/main.ts tells his kind, as a roster does; here is what no roster says of
// him: his chief's outfit, the halberd in his hands. A tree from before either draws him without it.
import type * as State from '../src/client/guards/state';
import type * as Hold from '../src/client/guards/hold';
import type * as Kit from '../src/client/caves/kit';
import type * as Guards from '../src/client/guards/kit';
import type { GuardsPart } from '../src/client/guards';
import type { Decor } from '../src/client/render/scene';
import type * as Scars from '../src/client/guards/scars';
import type * as Lasers from '../src/client/guards/laser/pass';
import type * as Wool from '../src/client/guards/wool';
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
/** The guards' own chunk since 2026-12-31; before, their outfit came with the caves' kit. */
const [guards] = Object.values(
  import.meta.glob<typeof Guards>('../src/client/guards/kit.ts', { eager: true }),
);

const [scars] = Object.values(
  import.meta.glob<typeof Scars>('../src/client/guards/scars.ts', { eager: true }),
);

const [lasers] = Object.values(
  import.meta.glob<typeof Lasers>('../src/client/guards/laser/pass.ts', { eager: true }),
);

const [wool] = Object.values(
  import.meta.glob<typeof Wool>('../src/client/guards/wool.ts', { eager: true }),
);

/** The Decor `d` of a map other than the caves with their code for the guards' worn plates and wool and for their halberds' blades, which only theirs and the palace's bring. */
export const scarred = (d: Decor): Decor => {
  const had = d.shader?.glsl;
  return !scars || had?.height?.includes(scars.SCARS_GLSL)
    ? d
    : {
        ...d,
        lasers: lasers?.createLasers,
        shader: {
          ...d.shader,
          glsl: {
            ...had,
            height: (had?.height ?? '') + scars.SCARS_GLSL,
            surface: (wool?.WOOL_GLSL ?? '') + (had?.surface ?? ''),
          },
        },
      };
};

export const guardReady = async (cfg: Config, id: number) => {
  if (!cfg.guard || !state) {
    return;
  }
  await kit.loadCavesKit();
  const { guard } = guards?.guardsKit ?? (kit.cavesKit as Partial<GuardsPart>);
  guard?.steps(false, true).forEach(step => {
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
