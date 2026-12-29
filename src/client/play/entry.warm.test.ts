// @vitest-environment jsdom
import { expect, it, vi } from 'vitest';
import type * as Render from '../render';
import { tinyFps } from './entry';

// The caves' chunk comes after all the rest, its scenery later still: what it has to build ahead waits for it.
const steps = vi.hoisted(() => vi.fn(() => []));
vi.mock('../render', async importOriginal => ({
  ...(await importOriginal<typeof Render>()),
  warmSteps: () => [],
  decor: () => new Promise<never>(() => {}),
}));
vi.mock('../caves/kit', () => {
  const cavesKit: { warmBodies?: () => never[]; warmScenes?: () => never[] } = {};
  return {
    cavesKit,
    loadCavesKit: () =>
      new Promise(done => setTimeout(done, 300)).then(() =>
        Object.assign(cavesKit, { warmBodies: steps, warmScenes: steps }),
      ),
  };
});

it('builds the caves’ bodies and scenes while they load, however late their code comes', async () => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  document.exitPointerLock = () => {};
  const game = tinyFps(document.createElement('div'), {
    name: 'Ann',
    socket: {
      ...{ binaryType: '', onopen: null, onclose: null, onmessage: null },
      send: () => {},
      close: () => {},
    },
    map: 'caves',
    mode: 'survival',
  });
  await vi.waitFor(() => expect(steps).toHaveBeenCalledTimes(2), 20_000);
  game.destroy();
});
