// Vitest's setup (vite.config.ts setupFiles): the generators in their registry before any test
// runs, as the conquest has them once their chunk is in (src/shared/gen/registry.ts); and the caves'
// map and host (src/shared/caves/registry.ts), and the insurgent city's maps (src/shared/revolt/registry.ts).
import { beforeAll } from 'vitest';
import { loadGenerators } from '../src/shared/gen/load';
import { loadRevolt } from '../src/shared/revolt/load';
import { loadCavesHost } from '../src/shared/room/caves/load';

beforeAll(() => Promise.all([loadGenerators(), loadCavesHost(), loadRevolt()]));
