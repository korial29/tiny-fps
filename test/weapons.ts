// Vitest's setup (vite.config.ts setupFiles): the weapons' and vehicles' drawing code in `arms`
// before any test runs, as the game has it once its chunk is in (src/client/weapons/kit.ts).
// Loaded before the tests rather than with the setup's own imports, unlike test/classes.ts: the
// chunk reaches sfx/audio.ts (vehicle/wreck.ts plays the wrecks' sounds), whose own imports
// audio.test.ts replaces with vi.mock(). A static import here would load them first, unmocked.
// The same holds for the bodies' and runners' code the chunk now carries (body/, soldier/, gun/,
// ...): body/flak.reload.test.ts and hulk/pilot.test.ts mock pieces of it (body/hands.ts,
// body/glove.ts, skin/pose.ts), and beforeAll runs after their mocks are in place.
import { beforeAll } from 'vitest';
import { fillWeapons } from '../src/client/weapons/kit';

beforeAll(async () => fillWeapons((await import('../src/client/weapons/weapons')).weapons));
