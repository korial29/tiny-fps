// @vitest-environment jsdom
// What Auto times is High: all that High draws is in before the burst, and the level's own is back after.
import { afterEach, expect, it, vi } from 'vitest';
import { createLoads } from '../play/loads';
import { createGauge } from './gauge';
import type { Scene } from './scene';
import { setAuto } from './state';

const did = vi.hoisted(() => [] as string[]);
vi.mock('./index', () => ({ measure: () => did.push('measure') > 0, lagged: () => {} }));

afterEach(() => {
  setAuto(false);
  localStorage.clear();
});

it('draws all of High for the burst alone', async () => {
  setAuto(true);
  const gl = { getExtension: () => null, getParameter: () => 'gpu', RENDERER: 1 };
  let come = () => {};
  const whole = async (on: boolean) => {
    did.push(`whole ${on}`);
    if (on) {
      await new Promise<void>(r => (come = r));
    }
  };
  const loads = createLoads();
  const gauge = createGauge(gl as unknown as WebGL2RenderingContext, loads, undefined, whole)!;
  const scene = () => ({}) as Scene;
  // The bar waits for it, and so does the burst.
  await new Promise(r => setTimeout(r, 20));
  expect(loads.busy(0)).toBe(true);
  expect(gauge.turn(false, scene)).toBe(false);
  come();
  await vi.waitFor(() => expect(loads.busy(0)).toBe(false));
  expect(gauge.turn(true, scene)).toBe(true);
  expect(did).toEqual(['whole true', 'measure', 'whole false']);
  expect(gauge.turn(true, scene)).toBe(false);
  gauge.destroy();
});
