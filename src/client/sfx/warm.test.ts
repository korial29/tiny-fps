// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAudio } from './audio';
import type { Voice } from './synth';

/** A Web Audio whose every node takes any call, counting the buffers made and the decodes. */
const fake = () => {
  const seen = { buffers: 0, sources: 0, decoded: [] as string[] };
  const node = (): unknown =>
    new Proxy(() => {}, {
      get: (_, p) => (p === 'then' ? undefined : p === 'value' ? 0 : node()),
      apply: () => node(),
      set: () => true,
    });
  class Ctx {
    currentTime = 0;
    destination = node();
    createBuffer = (_: number, length: number) => (
      seen.buffers++,
      { length, getChannelData: () => ({ set: () => {} }) }
    );
    decodeAudioData = (b: ArrayBuffer) => (
      seen.decoded.push(new TextDecoder().decode(b)),
      Promise.resolve({ length: 9 })
    );
    createBufferSource = () => (seen.sources++, node());
    resume = () => Promise.resolve();
    close = () => Promise.resolve();
  }
  return {
    seen,
    Ctx: new Proxy(Ctx, {
      construct: (C: typeof Ctx) =>
        new Proxy(new C(), { get: (t, p) => (p in t ? t[p as keyof Ctx] : node) }),
    }),
  };
};

describe('the sound before its first gesture (createAudio())', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('decodes the voices and renders its layers at load, not in the frames after unlock()', async () => {
    const { seen, Ctx } = fake();
    vi.stubGlobal('AudioContext', Ctx);
    const idle: ((d: { timeRemaining: () => number }) => void)[] = [];
    vi.stubGlobal('requestIdleCallback', (f: (typeof idle)[0]) => idle.push(f));
    const layers: Voice[][] = Array.from({ length: 4 }, () => []);
    createAudio(layers, [() => Promise.resolve(btoa('ok'))], () => new Float32Array(1), [
      () => Promise.resolve(btoa('cast')),
    ]);
    // The sprites go to the decoder with no gesture.
    await vi.waitFor(() => expect(seen.decoded).toEqual(['ok', 'cast']));
    // The page idles: its layers are rendered then, a buffer each.
    while (idle.length) {
      idle.shift()!({ timeRemaining: () => 50 });
    }
    expect(seen.buffers).toBe(layers.length);
  });

  it('renders the theme and the map\u2019s music in idle time, not in unlock()', () => {
    const { Ctx } = fake();
    vi.stubGlobal('AudioContext', Ctx);
    const idle: ((d: { timeRemaining: () => number }) => void)[] = [];
    vi.stubGlobal('requestIdleCallback', (f: (typeof idle)[0]) => idle.push(f));
    const [song, theme] = [vi.fn(() => new Float32Array(3)), vi.fn(() => new Float32Array(2))];
    const a = createAudio([[]], [], song, [], theme);
    while (idle.length) {
      idle.shift()!({ timeRemaining: () => 50 });
    }
    expect([theme, song].map(f => f.mock.calls.length)).toEqual([1, 1]);
    a.unlock();
    a.menu(false);
    expect([theme, song].map(f => f.mock.calls.length)).toEqual([1, 1]);
  });

  it('plays none of what it rendered ahead before the gesture: nothing queues on the suspended context', () => {
    const { seen, Ctx } = fake();
    vi.stubGlobal('AudioContext', Ctx);
    const idle: ((d: { timeRemaining: () => number }) => void)[] = [];
    vi.stubGlobal('requestIdleCallback', (f: (typeof idle)[0]) => idle.push(f));
    const a = createAudio(
      Array.from({ length: 3 }, () => []),
      [],
      () => new Float32Array(1),
      [],
    );
    while (idle.length) {
      idle.shift()!({ timeRemaining: () => 50 });
    }
    a.play(1);
    expect(seen.sources).toBe(0);
    a.unlock();
    const sung = seen.sources;
    a.play(1);
    expect(seen.sources).toBe(sung + 1);
  });

  it('renders nothing ahead in a match’s idle time, the frames’ slack: all on unlock()', () => {
    const { seen, Ctx } = fake();
    vi.stubGlobal('AudioContext', Ctx);
    const idle: ((d: { timeRemaining: () => number }) => void)[] = [];
    vi.stubGlobal('requestIdleCallback', (f: (typeof idle)[0]) => idle.push(f));
    const [song, theme] = [vi.fn(() => new Float32Array(3)), vi.fn(() => new Float32Array(2))];
    const a = createAudio([[], []], [], song, [], theme);
    for (let k = 0; k < 9 && idle.length; k++) {
      idle.shift()!({ timeRemaining: () => 12 });
    }
    expect([seen.buffers, theme.mock.calls.length, song.mock.calls.length]).toEqual([0, 0, 0]);
    a.unlock();
    expect(seen.buffers).toBeGreaterThanOrEqual(2);
  });

  it('leaves unlock() nothing to render once the loading ran its steps (670 ms at a tactics match\u2019s first order, 2026-12-24)', () => {
    const { seen, Ctx } = fake();
    vi.stubGlobal('AudioContext', Ctx);
    const [song, theme] = [vi.fn(() => new Float32Array(3)), vi.fn(() => new Float32Array(2))];
    const bed = vi.fn(() => new Float32Array(4));
    const a = createAudio([[], [], []], [], song, [], theme, {
      beds: [bed],
      cry: [],
      mix: () => {},
      from: () => [0, 0, 0],
    });
    a.ahead().forEach(step => step());
    // The three layers, the bed and the cry.
    expect(seen.buffers).toBe(5);
    expect([theme, song, bed].map(f => f.mock.calls.length)).toEqual([1, 1, 1]);
    // Run twice, nothing is rendered again.
    a.ahead().forEach(step => step());
    a.unlock();
    a.menu(false);
    // The two songs' own buffers, from the samples rendered ahead.
    expect(seen.buffers).toBe(7);
    expect([theme, song, bed].map(f => f.mock.calls.length)).toEqual([1, 1, 1]);
  });
});
