// Vitest's setup (vite.config.ts setupFiles): the generators in their registry before any test
// runs, as the conquest has them once their chunk is in (src/shared/gen/registry.ts).
import { beforeAll } from 'vitest';
import { loadGenerators } from '../src/shared/gen/registry';

beforeAll(loadGenerators);
