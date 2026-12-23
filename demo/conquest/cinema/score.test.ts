// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { ROLE } from '../../../src/shared/kit';
import type { ThemeId } from '../../../src/client/sfx/conquest/ids';
import { SONGS } from '../../../src/client/sfx/conquest/themes';
import { DUCKED, FADE, createScore } from './score';
import type { SceneCue } from './scene';

/** A Web Audio stand-in: gains that jump to their target, sources that say what they play. */
const fake = () => {
  const sources: {
    id: string;
    loop: boolean;
    stopped?: number;
    gain: { value: number };
    onended: (() => void) | null;
  }[] = [];
  const param = () => ({
    value: 1,
    setTargetAtTime(v: number, _t: number, c: number) {
      this.value = v;
      this.tau = c;
    },
    tau: 0,
  });
  const ctx = {
    currentTime: 10,
    state: 'running',
    destination: {},
    resume: async () => {},
    createGain() {
      const g = { gain: param(), connect: (to: unknown) => to };
      return g;
    },
    createBuffer: (_c: number, length: number) => {
      const data = new Float32Array(length);
      return { length, getChannelData: () => data, id: '' };
    },
    createBufferSource() {
      const s = {
        buffer: undefined as { id: string } | undefined,
        loop: false,
        onended: null as (() => void) | null,
        g: undefined as { gain: { value: number } } | undefined,
        connect(g: { gain: { value: number } }) {
          s.g = g;
          return g;
        },
        start() {
          sources.push({
            id: s.buffer!.id,
            loop: s.loop,
            gain: s.g!.gain,
            get onended() {
              return s.onended;
            },
            set onended(f) {
              s.onended = f;
            },
          } as (typeof sources)[number]);
        },
        stop(t: number) {
          sources.find(p => p.gain == s.g!.gain)!.stopped = t;
        },
      };
      return s;
    },
  };
  return { ctx, sources };
};

const ALL = Object.keys(SONGS) as ThemeId[];

/** A score on the fake, its renders counted and resolved at once, the idle work run by hand. */
const setup = () => {
  const { ctx, sources } = fake();
  const renders: ThemeId[] = [];
  const idle: (() => void)[] = [];
  let bus: { gain: { value: number } } | undefined;
  const create = ctx.createGain.bind(ctx);
  ctx.createGain = () => {
    const g = create();
    bus ??= g;
    return g;
  };
  const real = ctx.createBuffer;
  const score = createScore({
    context: () => ctx as unknown as AudioContext,
    render: id => {
      renders.push(id);
      return Promise.resolve(new Float32Array(ALL.indexOf(id) + 1));
    },
    later: f => idle.push(f),
    level: () => 0.25,
  });
  // Each buffer carries the theme it was made from: the samples' length says which.
  ctx.createBuffer = (c: number, length: number) => ({ ...real(c, length), id: ALL[length - 1] });
  const flush = () => new Promise(r => setTimeout(r, 0));
  const cue = async (c: SceneCue | undefined) => {
    score.cue(c);
    await flush();
  };
  return { score, sources, renders, idle, cue, bus: () => bus!, flush };
};

describe('the conquest’s music (the user, 2026-12-16)', () => {
  it('plays a scene’s theme in a loop, faded in, and keeps it through a scene that shares it', async () => {
    const { sources, cue } = setup();
    await cue({ scene: 'map', faction: ROLE.MARINE });
    expect(sources.map(s => [s.id, s.loop])).toEqual([['map', true]]);
    expect(sources[0].gain.value).toBe(1);
    await cue({ scene: 'map', faction: ROLE.MARINE, after: undefined });
    expect(sources).toHaveLength(1);
  });

  it('crossfades to the next scene’s theme in about a second', async () => {
    const { sources, cue } = setup();
    await cue({ scene: 'map', faction: ROLE.MARINE });
    await cue({ scene: 'briefing', faction: ROLE.MARINE });
    expect(sources.map(s => s.id)).toEqual(['map', 'briefing']);
    expect(sources[0].gain.value).toBe(0);
    expect(sources[0].stopped! - 10).toBeCloseTo(6 * FADE);
    expect(3 * FADE).toBeLessThanOrEqual(1);
    expect(sources[1].gain.value).toBe(1);
  });

  it('plays the fanfare once after a match won, then the scene’s theme', async () => {
    const { sources, cue, flush } = setup();
    await cue({ scene: 'map', faction: ROLE.MARINE, after: true });
    expect(sources.map(s => [s.id, s.loop])).toEqual([['won', false]]);
    sources[0].onended!();
    await flush();
    expect(sources.map(s => [s.id, s.loop])).toEqual([
      ['won', false],
      ['map', true],
    ]);
  });

  it('lets the defeat end before the next scene’s theme, the scene changed under it', async () => {
    const { sources, cue, flush } = setup();
    await cue({ scene: 'map', faction: ROLE.MARINE, after: false });
    await cue({ scene: 'briefing', faction: ROLE.MARINE });
    expect(sources.map(s => s.id)).toEqual(['lost']);
    sources[0].onended!();
    await flush();
    expect(sources.map(s => s.id)).toEqual(['lost', 'briefing']);
  });

  it('stops before a match and at the title page', async () => {
    const { sources, cue } = setup();
    await cue({ scene: 'briefing', faction: ROLE.MARINE });
    await cue(undefined);
    expect(sources[0].gain.value).toBe(0);
    expect(sources[0].stopped).toBeDefined();
  });

  it('plays nothing at the pick: the title page’s theme goes on', async () => {
    const { sources, renders, cue } = setup();
    await cue({ scene: 'pick' });
    expect(sources).toEqual([]);
    expect(renders).toEqual([]);
  });

  it('is silent in the intro, the map’s theme rendered meanwhile (2026-12-23)', async () => {
    const { sources, cue } = setup();
    await cue({ scene: 'map', faction: ROLE.NINJA });
    await cue({ scene: 'intro', faction: ROLE.NINJA });
    expect(sources[0].gain.value).toBe(0);
    expect(sources).toHaveLength(1);

    const fresh = setup();
    await fresh.cue({ scene: 'intro', faction: ROLE.NINJA });
    fresh.idle.forEach(f => f());
    expect(fresh.renders).toEqual(['map']);
    expect(fresh.sources).toEqual([]);
    await fresh.cue({ scene: 'map', faction: ROLE.NINJA });
    expect(fresh.sources.map(s => s.id)).toEqual(['map']);
  });

  it('goes lower under the pause menu, and back', async () => {
    const { score, sources, cue, bus } = setup();
    await cue({ scene: 'map', faction: ROLE.MARINE });
    expect(bus().gain.value).toBe(0.25);
    score.duck(true);
    expect(bus().gain.value).toBeCloseTo(0.25 * DUCKED);
    expect(sources[0].stopped).toBeUndefined();
    score.duck(false);
    expect(bus().gain.value).toBe(0.25);
  });

  it('stays low until both the pause menu and the voice have let it go', async () => {
    const { score, cue, bus } = setup();
    score.duck(true, 'voice');
    // A voice that begins with the scene, a fanfare just started: low from its first note.
    await cue({ scene: 'palace', faction: ROLE.MARINE, after: false });
    expect(bus().gain.value).toBeCloseTo(0.25 * DUCKED);
    score.duck(true);
    score.duck(false);
    expect(bus().gain.value).toBeCloseTo(0.25 * DUCKED);
    score.duck(true);
    score.duck(false, 'voice');
    expect(bus().gain.value).toBeCloseTo(0.25 * DUCKED);
    score.duck(false);
    expect(bus().gain.value).toBe(0.25);
  });

  it('renders each theme once, and the likely next one while idle', async () => {
    const { renders, idle, cue } = setup();
    await cue({ scene: 'map', faction: ROLE.NINJA });
    expect(renders).toEqual(['map']);
    idle.forEach(f => f());
    await cue({ scene: 'briefing', faction: ROLE.NINJA });
    await cue({ scene: 'map', faction: ROLE.NINJA });
    expect(renders).toEqual(['map', 'briefing']);
  });
});
