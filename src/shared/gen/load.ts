// Loads the generators' chunk (generators.ts) into the registry (registry.ts). Apart from the
// registry, which maps.ts imports: a library that never imports this file (the local host) emits
// no chunk and splits no code for it. No DOM, no Node API.
import { twice } from '../twice';
import { register } from './registry';

let loading: Promise<void> | undefined;

/** Loads the chunk and registers its generator, once: await it before a world is built from a seed. */
export const loadGenerators = (): Promise<void> =>
  (loading ??= twice(() => import('./generators')).then(
    m => register(m.generated, m.routed, m.openOf),
    (e: unknown) => {
      // A failed load can be tried again. The matches of the generated variants then play the
      // hand-made map (mapOf()); the tactics never do (tactics/open.ts).
      loading = undefined;
      throw e;
    },
  ));
