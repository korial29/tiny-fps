// Building a map's world (the brushes and their collision grid): every room does it at each match,
// the client at each map load.
import { describe, test } from 'vitest';
import { MAPS } from '../src/shared/maps';
import { build } from '../src/shared/world';
import { TIMEOUT } from './match';

describe('world build', () => {
  for (const [name, def] of Object.entries(MAPS)) {
    test(name, { timeout: TIMEOUT }, async ({ bench }) => {
      await bench(`build ${name}`, () => {
        build(def);
      }).run();
    });
  }
});
