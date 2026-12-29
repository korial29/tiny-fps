// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LOADS_MAX, createLoads } from '../play/loads';
import { createGauge } from './gauge';
import type { Scene } from './scene';
import { setAuto } from './state';

// Its chunk never comes: a stalled network.
vi.mock('./index', () => new Promise(() => {}));

const gl = { getExtension: () => null, getParameter: () => 'gpu', RENDERER: 1 };

describe('createGauge', () => {
  afterEach(() => {
    setAuto(false);
    localStorage.clear();
  });

  it('lets the match start without the measure once the bar gives up on a stalled chunk', () => {
    localStorage.clear();
    setAuto(true);
    const loads = createLoads();
    const gauge = createGauge(gl as unknown as WebGL2RenderingContext, loads)!;
    const scene = () => ({}) as Scene;
    expect(loads.busy(0)).toBe(true);
    expect(gauge.turn(false, scene)).toBe(false);
    expect(gauge.due()).toBe(true);
    expect(loads.busy(LOADS_MAX)).toBe(false);
    expect(gauge.turn(true, scene)).toBe(false);
    expect(gauge.due()).toBe(false);
    gauge.destroy();
  });
});
