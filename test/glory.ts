// Vitest's setup (test/drawn.ts): the glory kills' moves in `glory` before any test runs, as a match has
// them once their chunk is in (src/client/glory/kit.ts). Loaded in beforeAll for the reason
// test/weapons.ts gives: a static import would load modules before the tests' mocks.
import { beforeAll } from 'vitest';
import { fillGlory } from '../src/client/glory/kit';

beforeAll(async () => fillGlory((await import('../src/client/glory/kills')).kills));
