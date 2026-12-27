// The glory kills' chunk (src/client/glory/kit.ts), where the tree has it (had()): a ref from before it
// has the moves among the classes' models, or none.
import { had } from './had';
import type * as Kit from '../src/client/glory/kit';
import { kit } from '../src/client/classes/kit';

const { glory, loadGlory } = had(
  import.meta.glob<typeof Kit>('../src/client/glory/kit.ts', { eager: true }),
);
export { loadGlory };

/** Where such a ref has them. */
interface Old {
  glory?: typeof Kit.glory;
  xeno?: Pick<typeof Kit.glory, 'createEyes'>;
}

/** The view of a kill's killer, asked for once the chunks are in. */
export const createGlory = () => (glory ?? (kit as Old).glory)?.createGlory;
export const createEyes = () => (glory ?? (kit as Old).xeno)?.createEyes;
