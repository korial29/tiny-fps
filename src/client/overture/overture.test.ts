// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createOverture } from './overture';

/** A fake AudioContext that records what the overture does with it. */
const setup = () => {
  const gainNode = {
    gain: { value: 1, setTargetAtTime: vi.fn() },
    connect: vi.fn(),
  };
  const source = { buffer: null as unknown, loop: false, connect: vi.fn(), start: vi.fn() };
  const ctx = {
    currentTime: 0,
    destination: {},
    resume: vi.fn(() => Promise.resolve()),
    close: vi.fn(() => Promise.resolve()),
    createGain: vi.fn(() => gainNode),
    createBuffer: vi.fn(() => ({ getChannelData: () => ({ set: vi.fn() }) })),
    createBufferSource: vi.fn(() => source),
  };
  vi.stubGlobal(
    'AudioContext',
    class {
      constructor() {
        return ctx;
      }
    },
  );
  return { ctx, gainNode, source };
};

describe('the menus overture', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('resumes the context at once and loops the theme after the first paint', () => {
    const { ctx, source } = setup();
    const o = createOverture(() => new Float32Array(4))!;
    expect(ctx.resume).toHaveBeenCalledTimes(1);
    expect(source.start).not.toHaveBeenCalled();
    vi.runOnlyPendingTimers();
    expect(source.loop).toBe(true);
    expect(source.start).toHaveBeenCalledTimes(1);
    expect(o.live).toBe(true);
  });

  it('resumes again on the first gesture', () => {
    const { ctx } = setup();
    createOverture(() => new Float32Array(4));
    document.dispatchEvent(new Event('pointerdown'));
    expect(ctx.resume).toHaveBeenCalledTimes(2);
  });

  it('fades out and closes the context on stop()', () => {
    const { ctx, gainNode } = setup();
    const o = createOverture(() => new Float32Array(4))!;
    o.stop();
    expect(o.live).toBe(false);
    expect(gainNode.gain.setTargetAtTime).toHaveBeenCalledWith(0, 0, expect.any(Number));
    expect(ctx.close).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(ctx.close).toHaveBeenCalledTimes(1);
  });

  it('mutes to a zero gain', () => {
    const { gainNode } = setup();
    const o = createOverture(() => new Float32Array(4))!;
    o.mute(true);
    expect(gainNode.gain.setTargetAtTime).toHaveBeenLastCalledWith(0, 0, expect.any(Number));
  });

  it('is none without Web Audio', () => {
    vi.stubGlobal('AudioContext', undefined);
    expect(createOverture()).toBeUndefined();
  });
});
