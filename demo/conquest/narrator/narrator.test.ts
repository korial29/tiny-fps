// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { factionScreen } from '../start';
import { FACTIONS } from '../../../src/client/conquest/data';
import { WORLDS } from '../origins/data';
import { clock, flush, frames, motion, stand, stub, unstub } from './fake';
import type { How } from './fake';
import { LATE } from './narrator';
import { CUES } from './reading';

beforeEach(stub);
afterEach(unstub);

/** The faction screen, the first faction picked and its world in place. */
const setup = async ({ quick = false, ...how }: How & { quick?: boolean } = {}) => {
  const on = stand('pick', how);
  const { stage, blip } = on;
  const lock = vi.fn();
  factionScreen(stage, lock, on.narrator);
  stage.root.querySelector<HTMLButtonElement>('.factions button')!.click();
  if (!quick) {
    await flush();
  }
  // With reduced motion the world is there at once: a press would lock it in.
  if (!motion.still) {
    stage.next!();
  }
  blip.mockClear();
  return { ...on, lock };
};
const text = WORLDS[FACTIONS[0]].lines.join('\n');
const cues = CUES.terran;

describe('the narrator at the faction pick', () => {
  it('leads the text without a blip, then the last line types as usual', async () => {
    const { sources, shown, blip, duck, stage } = await setup();
    expect(duck.mock.calls).toEqual([[true]]);
    for (const [to, , end] of cues) {
      frames(end + 0.05 - clock.now());
      expect(shown()).toBe(text.slice(0, to));
    }
    expect(blip).not.toHaveBeenCalled();
    sources[0].onended!();
    expect(duck).toHaveBeenLastCalledWith(false);
    frames(4);
    expect(blip).toHaveBeenCalled();
    expect(stage.typed).toBe(true);
  });

  it('lets the last line and the music go on at the last word, under the reverb (2026-12-24)', async () => {
    const { sources, voices, shown, duck, stage, hold } = await setup();
    const end = cues.at(-1)![2];
    expect(voices[0].until - sources[0].at).toBeCloseTo(end);
    // After a pause, the same word.
    frames(2);
    hold(true);
    expect(voices[0].onended).toBeNull();
    hold(false);
    expect(voices[1].until - sources[1].at).toBeCloseTo(end - 2);
    frames(end - 2 + 0.05);
    expect(shown()).toBe(text);
    voices[1].onended!();
    expect(duck.mock.calls).toEqual([[true], [false]]);
    frames(1);
    expect(shown().length).toBeGreaterThan(text.length + 5);
    // The reverb rings on, until the way out.
    expect(sources[1].stopped).toBe(false);
    stage.destroy();
    expect(sources[1].stopped).toBe(true);
    expect(duck.mock.calls).toEqual([[true], [false]]);
  });

  it.each([
    ['muted', { level: 0 }],
    ['missing', { missing: () => true }],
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
    // A slow network: 3 s once left the first words unsaid (2026-12-23).
    const slow = await setup({ quick: true });
    clock.skip(6);
    await flush();
    expect(slow.sources).toHaveLength(1);
    const late = await setup({ quick: true });
    clock.skip(LATE + 1);
    await flush();
    expect(late.sources).toHaveLength(0);
  });

  it('shows the whole text at once with reduced motion, and still reads', async () => {
    motion.still = true;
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
