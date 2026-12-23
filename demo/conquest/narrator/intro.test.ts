// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FACTIONS } from '../../../src/client/conquest/data';
import { ROLE } from '../../../src/shared/kit';
import { factionKey, introScreen } from '../start';
import { FACTION_INTRO } from '../story';
import { clock, flush, frames, stand, stub, unstub } from './fake';
import type { How } from './fake';
import { CUES } from './reading';

beforeEach(stub);
afterEach(unstub);

const intro = async (role: number, how?: How) => {
  const on = stand('intro', how);
  const next = vi.fn();
  // The faction screen asks for it ahead.
  on.narrator.load(`intro-${factionKey(role)}`);
  await flush();
  introScreen(on.stage, role, next, on.narrator);
  return { ...on, next };
};

describe('the story’s opening read by the narrator (the user, 2026-12-23)', () => {
  it.each(FACTIONS)('is typed in step with her, class %i', async role => {
    const { sources, shown, blip } = await intro(role);
    const text = FACTION_INTRO[role].join('\n');
    expect(sources).toHaveLength(1);
    for (const [to, , end] of CUES[`intro-${factionKey(role)}`]) {
      frames(end + 0.05 - clock.now());
      expect(shown()).toBe(text.slice(0, to).trimEnd());
    }
    expect(shown()).toBe(text);
    expect(blip).not.toHaveBeenCalled();
  });

  it('is cut on the way to the map, by the button and by a press', async () => {
    const byButton = await intro(ROLE.MARINE);
    frames(1);
    byButton.stage.actions.querySelector<HTMLButtonElement>('[data-go]')!.click();
    expect(byButton.sources[0].stopped).toBe(true);
    expect(byButton.next).toHaveBeenCalledOnce();

    const byPress = await intro(ROLE.MARINE);
    frames(1);
    byPress.stage.next!();
    expect(byPress.sources[0].stopped).toBe(true);
    expect(byPress.next).toHaveBeenCalledOnce();
  });

  it('is cut when the scene goes, and held by the pause menu', async () => {
    const { sources, hold, stage } = await intro(ROLE.NINJA);
    frames(1);
    hold(true);
    expect(sources[0].stopped).toBe(true);
    frames(3);
    hold(false);
    expect(sources[1].from).toBeCloseTo(1, 1);
    stage.destroy();
    expect(sources[1].stopped).toBe(true);
  });

  it('types by itself without sound', async () => {
    const { sources, shown, blip } = await intro(ROLE.HUNTER, { level: 0 });
    frames(60);
    expect(sources).toEqual([]);
    expect(shown()).toBe(FACTION_INTRO[ROLE.HUNTER].join('\n'));
    expect(blip).toHaveBeenCalled();
  });
});
