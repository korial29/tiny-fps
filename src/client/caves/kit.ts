// What only the caves draw and tell beside their scenery (docs/CAVES.md): the brood's poses under a ceiling
// (xeno/hang/), the scenes (scene.ts). They come in the scenery's own
// chunk (caves.ts), which no other map loads and which a match waits for before its first frame
// (play/entry.ts). The entry's code and the classes' chunk reach them through `cavesKit`, empty until then.
import { loadGuardsKit } from '../guards/kit';
import type { CavesPart } from './caves';

/** The caves' own code, once loadCavesKit() is done; empty before, and on every other map. */
export const cavesKit: Partial<CavesPart> = {};

/** Loads the caves' chunk and the guards' (guards/kit.ts), fills `cavesKit` and gives the chunk: its scenery is built from it (scenery.ts). */
export const loadCavesKit = () =>
  Promise.all([import('./caves'), loadGuardsKit()]).then(([m]) => {
    Object.assign(cavesKit, m.part);
    m.lead();
    return m;
  });
