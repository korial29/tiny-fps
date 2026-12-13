// Vitest's setup (vite.config.ts setupFiles): survival's code in `brood` before any test runs, as
// that game has it once its chunk is in (src/client/survival/kit.ts). Loaded in beforeAll for the
// reason test/weapons.ts gives: a static import would load modules before the tests' mocks.
import { beforeAll } from 'vitest';
import { fillBrood } from '../src/client/survival/kit';

beforeAll(async () => fillBrood((await import('../src/client/survival/survival')).brood));
