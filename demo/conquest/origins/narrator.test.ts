// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createStage } from '../cinema/stage';
import { factionScreen } from '../start';
import { FACTIONS } from '../../../src/client/conquest/data';
import { WORLDS } from './data';
import { createNarrator } from './narrator';
import { CUES } from './voice/cues';

let queue: FrameRequestCallback[] = [];
let now = 0;
let still = false;
/** Web Audio by hand: its clock is the frames', its sources end when told. */
const audio = (state = 'running') => {
  const sources: { from: number; stopped: boolean; onended: (() => void) | null }[] = [];
  const ctx = {
    state,
    stuck: false,
    get currentTime() {
      return this.stuck ? 1 : now / 1000;
    },
    destination: {},
    resume: () => (state == 'running' ? Promise.resolve() : new Promise(() => {})),
    close: vi.fn(async () => {}),
    createGain: () => ({ gain: { value: 1, setTargetAtTime() {} }, connect: (to: unknown) => to }),
    createBufferSource() {
      const s = {
        from: 0,
        stopped: false,
        onended: null as (() => void) | null,
        connect: (to: unknown) => to,
        start: (_: number, from: number) => void ((s.from = from), sources.push(s)),
        stop: () => void (s.stopped = true),
      };
      return s;
    },
  };
  return { ctx, sources };
};
const frames = (seconds: number, ms = 50) => {
  for (let t = 0; t < seconds * 1000; t += ms) {
    now += ms;
    const q = queue;
    queue = [];
    q.forEach(f => f(now));
  }
};
const flush = () => new Promise(r => setTimeout(r, 0));

beforeEach(() => {
  queue = [];
  now = 0;
  still = false;
  vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => queue.push(f));
  vi.stubGlobal('cancelAnimationFrame', () => {});
  vi.stubGlobal('matchMedia', () => ({ matches: still }));
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  );
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  HTMLCanvasElement.prototype.getContext = (() => null) as never;
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

/** The faction screen, the first faction picked and its world in place. */
const setup = async ({ state = 'running', level = 1, file = true, quick = false } = {}) => {
  const { ctx, sources } = audio(state);
  const duck = vi.fn();
  const blip = vi.fn();
  const lock = vi.fn();
  let held = false;
  const stage = createStage(document.body, {
    caption: 'Faction',
    scene: 'pick',
    held: () => held,
    blip,
  });
  const narrator = createNarrator({
    duck,
    context: () => ctx as unknown as AudioContext,
    take: () => Promise.resolve(file ? ({} as AudioBuffer) : undefined),
    level: () => level,
  });
  factionScreen(stage, lock, narrator);
  stage.root.querySelector<HTMLButtonElement>('.factions button')!.click();
  if (!quick) {
    await flush();
  }
  // With reduced motion the world is there at once: a press would lock it in.
  if (!still) {
    stage.next!();
  }
  blip.mockClear();
  return {
    ...{ ctx, sources, duck, blip, lock, stage },
    hold(on: boolean) {
      held = on;
      stage.onHold!(on);
    },
    shown: () =>
      [...stage.root.querySelectorAll('.cine-lines p')]
        .map(p => p.firstElementChild!.textContent)
        .join('\n')
        .trimEnd(),
  };
};
const text = WORLDS[FACTIONS[0]].lines.join('\n');
const cues = CUES.terran;

describe('the narrator', () => {
  it('leads the text without a blip, then the last line types as usual', async () => {
    const { sources, shown, blip, duck, stage } = await setup();
    expect(duck.mock.calls).toEqual([[true]]);
    for (const [to, , end] of cues) {
      frames(end + 0.05 - now / 1000);
      expect(shown()).toBe(text.slice(0, to));
    }
    expect(blip).not.toHaveBeenCalled();
    sources[0].onended!();
    expect(duck).toHaveBeenLastCalledWith(false);
    frames(4);
    expect(blip).toHaveBeenCalled();
    expect(stage.typed).toBe(true);
  });

  it.each([
    ['muted', { level: 0 }],
    ['missing', { file: false }],
    ['blocked', { state: 'suspended' }],
  ])('types as without a voice when the sound is %s', async (_, how) => {
    const { sources, shown, blip } = await setup(how);
    frames(1);
    await flush();
    expect(sources).toHaveLength(0);
    expect(shown().length).toBeGreaterThan(15);
    expect(blip).toHaveBeenCalled();
  });

  it('reads beside the text when it comes in after it began, and not at all when too late', async () => {
    const soon = await setup({ quick: true });
    expect(soon.sources).toHaveLength(0);
    await flush();
    expect(soon.sources).toHaveLength(1);
    frames(1);
    expect(soon.shown().length).toBeGreaterThan(15);
    expect(soon.blip).not.toHaveBeenCalled();
    const late = await setup({ quick: true });
    now += 5000;
    await flush();
    expect(late.sources).toHaveLength(0);
  });

  it('shows the whole text at once with reduced motion, and still reads', async () => {
    still = true;
    const { stage, sources } = await setup({ quick: true });
    expect(stage.typed).toBe(true);
    await flush();
    expect(sources).toHaveLength(1);
  });

  it('goes on after the press that shows the whole text', async () => {
    const { stage, sources, lock } = await setup();
    frames(1);
    stage.press();
    expect(stage.typed).toBe(true);
    expect(sources[0].stopped).toBe(false);
    expect(lock).not.toHaveBeenCalled();
  });

  it('is cut by the way back, by the lock and by the end of the screen', async () => {
    const back = await setup();
    back.stage.actions.querySelector<HTMLButtonElement>('[data-back]')!.click();
    const go = await setup();
    go.stage.actions.querySelector<HTMLButtonElement>('[data-go]')!.click();
    expect(go.lock).toHaveBeenCalledTimes(1);
    const gone = await setup();
    gone.stage.destroy();
    for (const { sources, duck } of [back, go, gone]) {
      expect(sources[0].stopped).toBe(true);
      expect(duck).toHaveBeenLastCalledWith(false);
    }
  });

  it('waits under the pause menu, then goes on from the same word, the music still low', async () => {
    const { sources, duck, hold, shown } = await setup();
    frames(2);
    const before = shown();
    hold(true);
    expect(sources[0].stopped).toBe(true);
    frames(5);
    expect(shown()).toBe(before);
    hold(false);
    expect(sources[1].from).toBeCloseTo(2);
    frames(cues[0][2] - 2 + 0.05);
    expect(shown()).toBe(text.slice(0, cues[0][0]));
    expect(duck.mock.calls).toEqual([[true]]);
  });

  it('lets the text go on alone when the sound stops moving', async () => {
    const { ctx, shown, blip } = await setup();
    frames(0.5);
    ctx.stuck = true;
    frames(2);
    expect(shown().length).toBeGreaterThan(20);
    expect(blip).toHaveBeenCalled();
  });
});
