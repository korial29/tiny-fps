// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ACT, PHASE } from '../../../shared/boss/data';
import { INTRO } from '../../../shared/boss/wave';
import { WHOLE } from '../../../shared/boss/stones';
import type { BossState } from '../../../shared/types';
import { createAudio } from '../audio';
import type { Audio } from '../audio';
import { MUSIC_RATE } from '../music';
import { BPM, FADE, GAIN, DREAD_PIECES, JARL_PIECES, KAZE_PIECES, LEAD, PIECES } from './data';
import type { PieceId } from './data';
import { createBossMusic } from './cue';
import { barOf, nextBar, plan } from './logic';
import { createBossPlayer } from './player';

/** A node of the fake graph: where it leads, what started and stopped it, its gain's events. */
interface Node {
  to?: Node;
  buffer?: { length: number };
  loop?: boolean;
  starts: number[];
  stops: number[];
  events: [string, number, number][];
  gain: Record<string, (v: number, t: number) => void>;
}

/** Just enough of Web Audio to read back what plays, when, into what. */
class FakeContext {
  currentTime = 0;
  destination = {} as Node;
  sources: Node[] = [];
  gains: Node[] = [];
  private node(): Node {
    const n: Node = { starts: [], stops: [], events: [], gain: {} };
    for (const k of ['setValueAtTime', 'linearRampToValueAtTime', 'setTargetAtTime']) {
      n.gain[k] = (v, t) => void n.events.push([k, v, t]);
    }
    return Object.assign(n, {
      connect: (to: Node) => (n.to = to),
      start: (t = 0) => void n.starts.push(t),
      stop: (t = 0) => void n.stops.push(t),
      threshold: { value: 0 },
      knee: { value: 0 },
      ratio: { value: 0 },
      attack: { value: 0 },
      release: { value: 0 },
      curve: null,
    });
  }
  createGain() {
    const n = this.node();
    this.gains.push(n);
    return n;
  }
  createDynamicsCompressor = () => this.node();
  createWaveShaper = () => this.node();
  createBufferSource() {
    const n = this.node();
    this.sources.push(n);
    return n;
  }
  createBuffer = (_: number, length: number, _rate: number) => ({
    length,
    getChannelData: () => ({ set: () => {} }),
  });
  decodeAudioData = () => Promise.reject(new Error('none'));
  resume = () => Promise.resolve();
  close = () => Promise.resolve();
}

const ALL: readonly PieceId[] = [...PIECES, ...JARL_PIECES, ...DREAD_PIECES, ...KAZE_PIECES];
/** Each piece's samples as long as its index in ALL plus one: a source names its piece. */
const samples = (id: PieceId) => new Float32Array(ALL.indexOf(id) + 1);
const nameOf = (n: Node) => ALL[n.buffer!.length - 1];
const fake = () => new FakeContext() as unknown as BaseAudioContext & FakeContext;
const boss = (phase: number): BossState => ({
  phase,
  wave: 1,
  left: 3,
  hp: 100,
  act: 0,
  t: 0,
  foe: -1,
  strikes: [],
  stones: WHOLE,
  bursts: [],
});

afterEach(() => vi.unstubAllGlobals());

describe('the switch on a bar line', () => {
  it('waits for the next bar line of the loop playing, at least LEAD ahead', () => {
    const bar = barOf(BPM.throne);
    expect(bar).toBeCloseTo(3.2, 9);
    expect(nextBar(10, 10, bar)).toBeCloseTo(13.2, 9);
    expect(nextBar(12, 10, bar)).toBeCloseTo(13.2, 9);
    expect(nextBar(13.2 - LEAD / 2, 10, bar)).toBeCloseTo(16.4, 9);
    expect(nextBar(16.4 - 2 * LEAD, 10, bar)).toBeCloseTo(16.4, 9);
  });

  it('switches a loop not started yet on its start', () => {
    expect(nextBar(5, 10, 3.2)).toBe(10);
  });

  it('plays the next variation’s fill from the bar line, its loop a bar of the fill later', () => {
    const s = plan(12, 'throne', 10, 'saber');
    expect(s.at).toBeCloseTo(13.2, 9);
    expect(s.fill).toBe('saber-in');
    expect(s.start).toBeCloseTo(13.2 + 240 / BPM.saber, 9);
    // Back to the throne (a new fight): no fill, straight on the bar line.
    const back = plan(30, 'bunker', 20, 'throne');
    expect(back.fill).toBeUndefined();
    expect(back.start).toBe(back.at);
  });
});

describe('the player', () => {
  it('loops the phase’s variation into the bus, once for the same phase', () => {
    const ctx = fake();
    const bus = ctx.createGain() as unknown as AudioNode;
    const p = createBossPlayer(ctx, bus, samples);
    ctx.currentTime = 2;
    p.phase(PHASE.THRONE);
    p.phase(PHASE.THRONE);
    expect(ctx.sources.map(nameOf)).toEqual(['throne']);
    const [src] = ctx.sources;
    expect(src.loop).toBe(true);
    expect(src.starts).toEqual([2 + LEAD]);
    expect(src.to!.to).toBe(bus);
  });

  it('turns to the saber on the throne’s next bar line through its fill, the throne fading out', () => {
    const ctx = fake();
    const p = createBossPlayer(ctx, ctx.createGain() as unknown as AudioNode, samples);
    p.phase(PHASE.THRONE);
    ctx.currentTime = 7;
    p.phase(PHASE.SABER);
    const [throne, fill, saber] = ctx.sources;
    expect([throne, fill, saber].map(nameOf)).toEqual(['throne', 'saber-in', 'saber']);
    const at = LEAD + 3 * 3.2;
    expect(throne.stops[0]).toBeCloseTo(at + FADE, 9);
    expect(throne.to!.events.map(([k, v, t]) => [k, v, +t.toFixed(6)])).toEqual([
      ['setValueAtTime', 1, +at.toFixed(6)],
      ['linearRampToValueAtTime', 0, +(at + FADE).toFixed(6)],
    ]);
    expect(fill.loop).toBe(false);
    expect((fill.to!.gain as unknown as { value: number }).value).toBe(GAIN['saber-in']);
    expect(fill.starts[0]).toBeCloseTo(at, 9);
    expect(saber.loop).toBe(true);
    expect(saber.starts[0]).toBeCloseTo(at + 1.6, 9);
    // The bunker comes on the saber's bar lines, counted from its own start.
    ctx.currentTime = at + 1.6 + 2;
    p.phase(PHASE.SHELL);
    const [, , , bunkerIn, bunker] = ctx.sources;
    expect([bunkerIn, bunker].map(nameOf)).toEqual(['bunker-in', 'bunker']);
    expect(bunkerIn.starts[0]).toBeCloseTo(at + 1.6 + 2 * 1.6, 9);
    expect(bunker.starts[0]).toBeCloseTo(at + 1.6 + 2 * 1.6 + 240 / BPM.bunker, 9);
  });

  it('makes each piece’s buffer once, at MUSIC_RATE', () => {
    const ctx = fake();
    const made = vi.spyOn(ctx, 'createBuffer');
    const p = createBossPlayer(ctx, ctx.createGain() as unknown as AudioNode, samples);
    for (const phase of [1, 2, 1, 2]) {
      p.phase(phase);
    }
    expect(made.mock.calls.map(c => c[2])).toEqual([MUSIC_RATE, MUSIC_RATE, MUSIC_RATE]);
  });
});

describe('the cue in a match', () => {
  /** An Audio that only records stage(), and the idle callbacks waiting. */
  const setup = () => {
    let take: ((ctx: AudioContext, bus: GainNode) => void) | undefined;
    const audio = { stage: vi.fn(t => (take = t)) } as unknown as Audio;
    const idle: (() => void)[] = [];
    vi.stubGlobal('requestIdleCallback', (f: () => void) => idle.push(f));
    const rendered: PieceId[] = [];
    const fight = { bank: vi.fn(() => false), see: vi.fn() };
    const load = vi.fn((_kind?: string) =>
      Promise.resolve({
        piece: (id: PieceId) => (rendered.push(id), samples(id)),
        createFight: () => fight,
      }),
    );
    let waits: Promise<unknown> | undefined;
    const hear = createBossMusic(audio, load, p => (waits = p));
    const cue = (b: BossState | undefined) => hear({ boss: b, over: false, players: [] }, 1);
    return { audio, cue, load, idle, rendered, fight, take: () => take!, waits: () => waits! };
  };

  it('stays silent in every other mode: no stage, no chunk', () => {
    const { audio, cue, load } = setup();
    for (let i = 0; i < 3; i++) {
      cue(undefined);
    }
    expect(audio.stage).not.toHaveBeenCalled();
    expect(load).not.toHaveBeenCalled();
  });

  it('takes the music on the fight’s first snapshot, renders a piece an idle period, and plays the phase', async () => {
    const { audio, cue, load, idle, rendered, take } = setup();
    cue(boss(PHASE.THRONE));
    cue(boss(PHASE.THRONE));
    expect(audio.stage).toHaveBeenCalledTimes(1);
    expect(load).toHaveBeenCalledTimes(1);
    await Promise.resolve();
    // The pieces, a piece an idle period, the first heard first.
    while (idle.length) {
      idle.shift()!();
      expect(idle.length).toBeLessThanOrEqual(1);
    }
    expect(rendered).toEqual(PIECES);
    const ctx = fake();
    take()(ctx as unknown as AudioContext, ctx.createGain() as unknown as GainNode);
    expect(ctx.sources.map(nameOf)).toEqual(['throne']);
    cue(boss(PHASE.SABER));
    expect(ctx.sources.map(nameOf)).toEqual(['throne', 'saber-in', 'saber']);
    cue(boss(PHASE.STORM));
    expect(ctx.sources.slice(3).map(nameOf)).toEqual(['storm-in', 'storm']);
    // Rendered once each, ahead.
    expect(rendered).toEqual(PIECES);
  });

  it('keeps the loading bar till the last piece is rendered', async () => {
    const { cue, idle, rendered, waits } = setup();
    cue(boss(PHASE.FORTRESS));
    let ready = false;
    void waits().then(() => (ready = true));
    await new Promise(r => setTimeout(r));
    while (idle.length) {
      expect(ready).toBe(false);
      idle.shift()!();
      await new Promise(r => setTimeout(r));
    }
    expect([ready, rendered]).toEqual([true, DREAD_PIECES]);
  });

  it('banks the acts’ sounds first, then hands them each snapshot', async () => {
    const { cue, idle, rendered, fight } = setup();
    fight.bank.mockReturnValueOnce(true);
    cue(boss(PHASE.THRONE));
    expect(fight.see).not.toHaveBeenCalled();
    await Promise.resolve();
    idle.shift()!();
    expect([fight.bank.mock.calls.length, rendered.length]).toEqual([1, 0]);
    idle.shift()!();
    expect(rendered).toEqual(['throne']);
    cue(boss(PHASE.THRONE));
    cue(boss(PHASE.THRONE));
    expect(fight.see).toHaveBeenCalledTimes(2);
  });

  it('loads the Jarl’s chunk for his fight, and turns to his rage through its fill', async () => {
    const { cue, load, idle, rendered, take } = setup();
    cue(boss(PHASE.HUNT));
    expect(load.mock.calls).toEqual([['jarl']]);
    await Promise.resolve();
    while (idle.length) {
      idle.shift()!();
    }
    expect(rendered).toEqual(JARL_PIECES);
    const ctx = fake();
    take()(ctx as unknown as AudioContext, ctx.createGain() as unknown as GainNode);
    cue(boss(PHASE.RAGE));
    expect(ctx.sources.map(nameOf)).toEqual(['hunt', 'rage-in', 'rage']);
  });

  it('plays only the sting under the Jarl’s cinematic, on its last bar, and the hunt from its end', async () => {
    const { cue, idle, take } = setup();
    const film = (t: number, act: number = ACT.INTRO) => cue({ ...boss(PHASE.HUNT), act, t });
    film(INTRO);
    await Promise.resolve();
    while (idle.length) {
      idle.shift()!();
    }
    const ctx = fake();
    take()(ctx as unknown as AudioContext, ctx.createGain() as unknown as GainNode);
    for (let t = INTRO; t > 0; t -= 4) {
      ctx.currentTime = 20 + (INTRO - t) / 60;
      film(t);
    }
    const end = 20 + INTRO / 60;
    ctx.currentTime = end;
    film(0, ACT.WATCH);
    expect(ctx.sources.map(nameOf)).toEqual(['hunt-in', 'hunt']);
    expect(ctx.sources[0].starts[0]).toBeCloseTo(end - barOf(BPM.hunt), 6);
    expect(ctx.sources[1].starts[0]).toBeCloseTo(end, 6);
    expect(ctx.sources.flatMap(s => s.stops)).toEqual([]);
  });

  it('stops the sting at once when the cinematic is skipped, and starts the hunt', async () => {
    const { cue, idle, take } = setup();
    const film = (t: number, act: number = ACT.INTRO) => cue({ ...boss(PHASE.HUNT), act, t });
    film(INTRO);
    await Promise.resolve();
    while (idle.length) {
      idle.shift()!();
    }
    const ctx = fake();
    take()(ctx as unknown as AudioContext, ctx.createGain() as unknown as GainNode);
    film(160);
    film(100);
    film(0, ACT.WATCH);
    film(0, ACT.WATCH);
    expect(ctx.sources.map(nameOf)).toEqual(['hunt-in', 'hunt', 'hunt']);
    expect(ctx.sources.map(s => s.stops.length)).toEqual([1, 1, 0]);
  });

  it('loads the Dreadnought’s chunk for its fight, and its pieces alone', async () => {
    const { cue, load, idle, rendered, take } = setup();
    cue(boss(PHASE.FORTRESS));
    expect(load.mock.calls).toEqual([['dreadnought']]);
    await Promise.resolve();
    while (idle.length) {
      idle.shift()!();
    }
    expect(rendered).toEqual(DREAD_PIECES);
    const ctx = fake();
    take()(ctx as unknown as AudioContext, ctx.createGain() as unknown as GainNode);
    cue(boss(PHASE.CORE));
    expect(ctx.sources.map(nameOf)).toEqual(['fortress', 'core-in', 'core']);
  });

  it('loads Kazehime’s chunk for her fight, and holds the loading bar for her pieces', async () => {
    const { cue, load, idle, rendered, take, waits } = setup();
    cue(boss(PHASE.SUMMONING));
    expect(load.mock.calls).toEqual([['kazehime']]);
    expect(waits()).toBeDefined();
    await Promise.resolve();
    while (idle.length) {
      idle.shift()!();
    }
    expect(rendered).toEqual(KAZE_PIECES);
    const ctx = fake();
    take()(ctx as unknown as AudioContext, ctx.createGain() as unknown as GainNode);
    cue(boss(PHASE.EYE));
    expect(ctx.sources.map(nameOf)).toEqual(['rite', 'eye-in', 'eye']);
  });

  it('plays the phase told while the chunk loaded, when the sound came first', async () => {
    const { cue, take } = setup();
    cue(boss(PHASE.THRONE));
    const ctx = fake();
    take()(ctx as unknown as AudioContext, ctx.createGain() as unknown as GainNode);
    cue(boss(PHASE.SHELL));
    expect(ctx.sources).toHaveLength(0);
    await Promise.resolve();
    expect(ctx.sources.map(nameOf)).toEqual(['bunker']);
  });
});

describe('Audio.stage', () => {
  const audio = () => {
    vi.stubGlobal('AudioContext', FakeContext);
    vi.stubGlobal('requestIdleCallback', undefined);
    const song = vi.fn(() => new Float32Array(5));
    const a = createAudio([[], []], [], song, [], () => new Float32Array(6));
    return { a, song };
  };

  it('keeps the map’s music from starting and hands the music’s bus over at the unlock', () => {
    const { a, song } = audio();
    const take = vi.fn();
    a.menu(false);
    a.stage(take);
    a.stage(() => {});
    expect(take).not.toHaveBeenCalled();
    a.unlock();
    expect(song).not.toHaveBeenCalled();
    expect(take).toHaveBeenCalledTimes(1);
    const [ctx, bus] = take.mock.calls[0] as [FakeContext, Node];
    // The bus is the music's own, under the menu's theme's: the theme alone plays into the other.
    const theme = ctx.sources.find(s => s.loop)!;
    expect(bus).not.toBe(theme.to);
    expect(bus.to).toBe(theme.to!.to);
  });

  it('renders the menus’ theme ahead in idle time, but not the map’s music once staged', () => {
    vi.stubGlobal('AudioContext', FakeContext);
    const idle: ((d: { timeRemaining: () => number }) => void)[] = [];
    vi.stubGlobal('requestIdleCallback', (f: (typeof idle)[number]) => idle.push(f));
    const [song, theme] = [vi.fn(() => new Float32Array(5)), vi.fn(() => new Float32Array(6))];
    const a = createAudio([[], []], [], song, [], theme);
    a.stage(() => {});
    for (let i = 0; i < 50 && idle.length; i++) {
      idle.shift()!({ timeRemaining: () => 50 });
    }
    expect(idle).toHaveLength(0);
    expect(theme).toHaveBeenCalledTimes(1);
    expect(song).not.toHaveBeenCalled();
  });

  it('stops the map’s music already playing and hands the bus over at once', () => {
    const { a, song } = audio();
    a.unlock();
    a.menu(false);
    expect(song).toHaveBeenCalledTimes(1);
    const take = vi.fn();
    a.stage(take);
    expect(take).toHaveBeenCalledTimes(1);
    const [fakeCtx] = take.mock.calls[0] as [FakeContext];
    const map = fakeCtx.sources.filter(s => s.loop).find(s => s.buffer!.length == 5)!;
    expect(map.stops).toHaveLength(1);
  });
});
