// Vitest's setup (vite.config.ts setupFiles): the classes' models in `kit` before any test runs,
// as the game has them once their chunk is in (src/client/classes/kit.ts).
import { classes } from '../src/client/classes/classes';
import { fillClasses } from '../src/client/classes/kit';

fillClasses(classes);
