// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FACTIONS } from '../../../src/client/conquest/data';
import { flush, frames, motion, stand, stub, unstub } from '../narrator/fake';
import type { How } from '../narrator/fake';
import { CUES } from '../narrator/reading';
import { REST, flowOn } from './flow';
import { chapterScreen, pageOf } from './screens';

beforeEach(stub);
afterEach(unstub);

const ROLE = FACTIONS[0];
const { read, lines } = pageOf('home', ROLE);
const END = CUES[read].at(-1)![2];

/** The first picture, its recording in, going on by itself. */
const flowing = async (how?: How) => {
  const on = stand('intro', how);
  on.narrator.load(read);
  await flush();
  const onward = vi.fn();
  chapterScreen(on.stage, 'home', ROLE, on.narrator, onward);
  flowOn(on.stage, on.narrator);
  return { ...on, onward };
};
/** Its last word said: the silent source that ends with it. */
const said = (o: Awaited<ReturnType<typeof flowing>>) => o.voices[0].onended!();

describe('the prologue going on by itself (the user, 2026-12-31)', () => {
  it('goes on once, a moment after the last word', async () => {
    const o = await flowing();
    frames(END + 0.2);
    expect(o.onward).not.toHaveBeenCalled();
    said(o);
    frames(REST - 0.3);
    expect(o.onward).not.toHaveBeenCalled();
    frames(0.6);
    expect(o.onward).toHaveBeenCalledTimes(1);
    frames(10);
    expect(o.onward).toHaveBeenCalledTimes(1);
  });

  it('waits for the voice when a press has shown the whole text', async () => {
    const o = await flowing();
    frames(1);
    o.stage.press();
    frames(END - 2);
    expect(o.onward).not.toHaveBeenCalled();
  });

  it('waits under the pause menu', async () => {
    const o = await flowing({ level: 0 });
    o.hold(true);
    frames(120);
    expect(o.onward).not.toHaveBeenCalled();
    o.hold(false);
    frames(120);
    expect(o.onward).toHaveBeenCalledTimes(1);
  });

  it('leaves the time to read without the voice', async () => {
    const o = await flowing({ level: 0 });
    o.stage.press();
    frames(lines.join('').length / 18 - 1);
    expect(o.onward).not.toHaveBeenCalled();
    frames(3);
    expect(o.onward).toHaveBeenCalledTimes(1);
  });

  it('does nothing once the picture is left, nor for one who asks for less motion', async () => {
    const left = await flowing({ level: 0 });
    left.stage.destroy();
    frames(120);
    expect(left.onward).not.toHaveBeenCalled();
    motion.still = true;
    const still = await flowing({ level: 0 });
    frames(120);
    expect(still.onward).not.toHaveBeenCalled();
  });
});
