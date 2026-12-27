// Vitest's setup for the tests that draw (vite.config.ts, project `drawn`): the classes' models, the
// weapons' code, survival's and the glory kills' in their registries, as in a match. A test of src/shared that reaches
// the renderer (src/client/render.ts) imports this file itself.
import './classes';
import './weapons';
import './survival';
import './glory';
