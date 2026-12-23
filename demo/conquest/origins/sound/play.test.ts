// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clock, frames, motion, stub, unstub } from '../../narrator/fake';
import { END, REWIND } from '../data';
import { createOrigins } from '../scene';
import { SOUND_RATE } from './data';
import { createOriginsSound } from './play';

const UP = END;
const DOWN = END / REWIND;

beforeEach(() => {
  stub();
  // The frames are by hand (stub()), the builds' timeouts too.
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
});
afterEach(() => {
  vi.useRealTimers();
  unstub();
});

/** The scene with its sound on a Web Audio by hand, on the frames' clock. */
const stand = (volume = 0.5) => {
  const played: { long: number; from: number; loud: number; cut: boolean }[] = [];
  let loud = volume;
  const ctx = {
    state: 'running',
    get currentTime() {
      return clock.now();
    },
    destination: {},
    close: vi.fn(() => Promise.resolve()),
    createBuffer: (n: number, length: number) => {
      const data = Array.from({ length: n }, () => new Float32Array(length));
      return { duration: length / SOUND_RATE, getChannelData: (i: number) => data[i] };
    },
    createGain: () => {
      const g = { value: 1, target: undefined as number | undefined };
      return {
        gain: Object.assign(g, { setTargetAtTime: (v: number) => void (g.target = v) }),
        connect: (to: unknown) => to,
      };
    },
    createBufferSource() {
      let g: ReturnType<typeof ctx.createGain>;
      const s = {
        buffer: undefined as AudioBuffer | undefined,
        onended: null,
        connect: (to: typeof g) => (g = to),
        start(_: number, from: number) {
          const p = { long: s.buffer!.duration, from, cut: false, loud: 0 };
          Object.defineProperty(p, 'loud', { get: () => g.gain.target ?? g.gain.value });
          Object.defineProperty(p, 'cut', { get: () => g.gain.target === 0 });
          played.push(p);
        },
        stop() {},
      };
      return s;
    },
  };
  let held = false;
  const scene = createOrigins(
    document.body,
    () => held,
    createOriginsSound({ context: () => ctx as unknown as AudioContext, level: () => loud }),
  );
  vi.advanceTimersByTime(5000);
  return {
    ...{ ctx, played, scene },
    level: (v: number) => void (loud = v),
    hold(on: boolean) {
      held = on;
      scene.hold(on);
    },
  };
};

describe("the faction pick's sound", () => {
  it('plays with the animation, once, and is over with it', () => {
    const { played, scene } = stand();
    const there = vi.fn();
    scene.show(1, there);
    frames(END + 0.2);
    expect(there).toHaveBeenCalledTimes(1);
    expect(played).toHaveLength(1);
    expect(played[0]).toMatchObject({ from: 0, loud: 0.5, cut: false });
    expect(played[0].long).toBeCloseTo(UP, 2);
  });

  it('plays the way down, in place of the way up', () => {
    const { played, scene } = stand();
    scene.show(1, () => {});
    frames(END + 0.2);
    scene.back(() => {});
    frames(DOWN + 0.2);
    expect(played).toHaveLength(2);
    expect(played[1].long).toBeCloseTo(DOWN, 2);
  });

  it('is cut by a skip and by leaving the screen', () => {
    const { ctx, played, scene } = stand();
    scene.show(0, () => {});
    frames(2);
    scene.skip();
    expect(played[0].cut).toBe(true);
    frames(1);
    expect(played).toHaveLength(1);
    scene.back(() => {});
    frames(0.5);
    scene.destroy();
    expect(played[1].cut).toBe(true);
    vi.advanceTimersByTime(1000);
    expect(ctx.close).toHaveBeenCalled();
  });

  it('waits under the pause menu, then goes on from the same place', () => {
    const { hold, played, scene } = stand();
    scene.show(0, () => {});
    frames(3);
    hold(true);
    expect(played[0].cut).toBe(true);
    frames(5);
    expect(played).toHaveLength(1);
    hold(false);
    frames(0.5);
    expect(played).toHaveLength(2);
    expect(played[1].from).toBeCloseTo(3, 0);
    expect(played[1].cut).toBe(false);
  });

  it('is silent when muted, and comes back with the sound', () => {
    const { hold, level, played, scene } = stand(0);
    scene.hover(1);
    frames(0.5);
    scene.show(0, () => {});
    frames(3);
    expect(played).toHaveLength(0);
    hold(true);
    level(0.5);
    hold(false);
    vi.advanceTimersByTime(5000);
    frames(0.5);
    expect(played).toHaveLength(1);
  });

  it('makes no sound with reduced motion', () => {
    motion.still = true;
    const { played, scene } = stand();
    scene.hover(0);
    frames(0.5);
    scene.show(0, () => {});
    frames(1);
    expect(played).toHaveLength(0);
  });

  it('ticks for an emblem the pointer rests on, not for a sweep nor on the way back', () => {
    const { played, scene } = stand();
    for (const i of [0, -1, 1, -1, 2, -1]) {
      scene.hover(i);
      frames(0.04, 20);
    }
    expect(played).toHaveLength(0);
    scene.hover(1);
    frames(2);
    expect(played).toHaveLength(1);
    scene.show(1, () => {});
    scene.hover(-1);
    frames(END + 0.2);
    scene.back(() => scene.hover(1));
    frames(DOWN + 1);
    expect(played.filter(p => p.long < 1)).toHaveLength(1);
  });
});
