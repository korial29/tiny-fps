// @vitest-environment jsdom
// The game's radio lines (Audio.radio(), voice/orders-play.ts): the squads' order acknowledgements
// through the game's own voice path.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LEVELS, createAudio, gain, mix } from './audio';
import type { Sprite } from './audio';
import { BAND, RADIO } from './radio';
import { fake, install } from '../../../test/audio';
import type { Node } from '../../../test/audio';
import { CLIPS, LINE } from '../voice/clips';
import { ORDERS } from '../voice/orders';
import { ORDERS_SPRITE, sayOrder } from '../voice/orders-play';
import type { Voice } from './synth';

vi.mock('./music', async importOriginal => ({
  ...(await importOriginal<Record<string, unknown>>()),
  music: () => new Float32Array(5),
}));
vi.mock('./anthem', async importOriginal => ({
  ...(await importOriginal<Record<string, unknown>>()),
  anthem: () => new Float32Array(6),
}));

const LAYERS: Voice[][] = [[], []];
/** The mix as made: the user's (2026-12-20) loudness of an acknowledgement was set against it. */
const MIX = [...LEVELS];
afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
  LEVELS.splice(0, LEVELS.length, ...MIX);
});

/** A sprite that decodes (the fake decodes 'ok'), and the announcer's. */
const ORDERS_OK: Sprite = [() => Promise.resolve(btoa('ok'))];
const unlocked = (announcer: Parameters<typeof createAudio>[1] = []) => {
  install();
  const a = createAudio(LAYERS, announcer, undefined, []);
  a.unlock();
  return a;
};
/** The lines started from a decoded sprite (the fake's buffers of 999 samples). */
const lines = () => fake().sources.filter(s => s.buffer?.length == 999 && s.started);
/** The gain a line reaches the limiter with: its own, the master's (LEVELS[7]), the mute's, the door's. */
const loudness = (src: Node) => {
  const [trim, door, master] = fake().gains.slice(1, 4);
  const target = (g: Node) => g.gain.setTargetAtTime.mock.calls.at(-1)?.[0] ?? g.gain.value;
  // The line's own gain: the node after the band's low-pass.
  let own = src.to!;
  while ((own as Node & { type?: string }).type !== 'lowpass') {
    own = own.to!;
  }
  return own.to!.gain.value * target(master) * target(door) * target(trim);
};

describe('a radio line', () => {
  it('is as loud at the mix as made as the demo\u2019s own gain was (the user, 2026-12-20)', async () => {
    const a = unlocked();
    a.radio(ORDERS_OK, [0.2, 0.85]);
    await vi.waitFor(() => expect(lines()).toHaveLength(1));
    // The demo's: gain(LEVELS[0] + RADIO + LEVELS[7]), -16.5 dB.
    expect(loudness(lines()[0])).toBeCloseTo(gain(-22.5 + RADIO + 0), 6);
    expect(loudness(lines()[0])).toBeCloseTo(0.1496, 4);
    expect(lines()[0].args).toEqual([0, 0.2, 0.85]);
  });

  it('follows the voices\u2019 and the master\u2019s sliders, and is silent at their bottom or muted', async () => {
    const a = unlocked();
    mix(0, -30);
    a.radio(ORDERS_OK, [0.2, 0.85]);
    await vi.waitFor(() => expect(lines()).toHaveLength(1));
    expect(loudness(lines()[0])).toBeCloseTo(gain(-30 + RADIO), 6);
    mix(7, -Infinity);
    expect(loudness(lines()[0])).toBe(0);
    mix();
    mix(0, -Infinity);
    a.radio(ORDERS_OK, [1.25, 0.94]);
    await vi.waitFor(() => expect(lines()).toHaveLength(2));
    expect(loudness(lines()[1])).toBe(0);
    mix();
    a.mute(true);
    expect(loudness(lines()[1])).toBe(0);
  });

  it('is banded and clipped as the radio, without the squelch', async () => {
    const a = unlocked();
    a.radio(ORDERS_OK, [0.2, 0.85]);
    await vi.waitFor(() => expect(lines()).toHaveLength(1));
    type Filter = Node & { type: string; frequency: { value: number } };
    const shaper = lines()[0].to as Node & { curve: Float32Array };
    const hp = shaper.to as Filter;
    const lp = hp.to as Filter;
    expect([hp.frequency.value, lp.frequency.value]).toEqual(BAND);
    expect(fake().sources.some(s => s.loop && s.to?.to === shaper)).toBe(false);
  });

  it('cuts the radio line before it, once, and lowers the music under it', async () => {
    const a = unlocked();
    a.radio(ORDERS_OK, [0.2, 0.85]);
    await vi.waitFor(() => expect(lines()).toHaveLength(1));
    const bed = fake().sources.find(s => s.loop)!.to!;
    expect(bed.gain.setTargetAtTime).toHaveBeenLastCalledWith(
      expect.closeTo(0.175 * gain(-6)),
      3,
      0.15,
    );
    a.radio(ORDERS_OK, [1.25, 0.94]);
    await vi.waitFor(() => expect(lines()).toHaveLength(2));
    expect(lines().map(s => s.stopped)).toEqual([1, 0]);
    // The cut line's end comes after: the new one keeps the music low.
    lines()[0].onended!();
    expect(bed.gain.setTargetAtTime).toHaveBeenLastCalledWith(
      expect.closeTo(0.175 * gain(-6)),
      3,
      0.15,
    );
    lines()[1].onended!();
    expect(bed.gain.setTargetAtTime).toHaveBeenLastCalledWith(
      expect.closeTo(0.5 * gain(-6)),
      3,
      0.15,
    );
  });

  it('waits for the announcer\u2019s line, and his next waits for it', async () => {
    const a = unlocked([() => Promise.resolve(btoa('ok'))]);
    await vi.waitFor(() => {
      a.say(LINE.START);
      expect(lines()).toHaveLength(1);
    });
    a.radio(ORDERS_OK, [0.2, 0.85]);
    a.say(LINE.WIN);
    await new Promise(r => setTimeout(r, 10));
    expect(lines()).toHaveLength(1);
    lines()[0].onended!();
    expect(lines().map(s => s.args)).toEqual([
      [0, ...CLIPS[LINE.START]],
      [0, 0.2, 0.85],
    ]);
    lines()[1].onended!();
    expect(lines()[2].args).toEqual([0, ...CLIPS[LINE.WIN]]);
  });

  it('says nothing before the unlock', async () => {
    install();
    const a = createAudio(LAYERS, [], undefined, []);
    a.radio(ORDERS_OK, [0.2, 0.85]);
    await new Promise(r => setTimeout(r, 10));
    expect(fake().sources).toHaveLength(0);
  });
});

describe('sayOrder', () => {
  it('says the picked clip of the faction\u2019s kind from the orders\u2019 sprite', async () => {
    const said: unknown[][] = [];
    await sayOrder({ radio: (...x) => void said.push(x) }, 1, 2, n => n - 1);
    expect(said).toEqual([[ORDERS_SPRITE, ORDERS[1][2].at(-1)]]);
  });
});
