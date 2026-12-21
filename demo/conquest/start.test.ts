// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FACTIONS } from '../../src/client/conquest/data';
import { createNarrator } from './narrator/narrator';
import { createStage } from './cinema/stage';
import { factionScreen } from './start';

let queue: FrameRequestCallback[] = [];
let now = 0;

beforeEach(() => {
  queue = [];
  now = 0;
  vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => queue.push(f));
  vi.stubGlobal('cancelAnimationFrame', () => {});
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
      unobserve() {}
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

const make = () => {
  const stage = createStage(document.body, {
    caption: 'Faction',
    scene: 'briefing',
    held: () => false,
    blip: () => {},
  });
  const lock = vi.fn();
  factionScreen(stage, lock, createNarrator({ level: () => 0 }));
  return { stage, lock };
};
const buttons = (stage: ReturnType<typeof make>['stage']) => ({
  tiles: [...stage.root.querySelectorAll<HTMLButtonElement>('.factions button')],
  back: stage.actions.querySelector<HTMLButtonElement>('[data-back]'),
  go: stage.actions.querySelector<HTMLButtonElement>('[data-go]'),
});

describe('the faction screen', () => {
  it('plays a pick, then offers the world, back and lock-in', () => {
    const { stage, lock } = make();
    const { tiles } = buttons(stage);
    expect(tiles).toHaveLength(FACTIONS.length);
    tiles[1].click();
    expect(lock).not.toHaveBeenCalled();
    expect(buttons(stage).go).toBeNull();
    stage.next!();
    expect(lock).not.toHaveBeenCalled();
    const shown = buttons(stage);
    expect(shown.go!.textContent).toContain('Lead the');
    expect(shown.back).not.toBeNull();

    shown.back!.click();
    stage.next!();
    expect(lock).not.toHaveBeenCalled();
    expect(buttons(stage).go).toBeNull();

    buttons(stage).tiles[2].click();
    stage.next!();
    buttons(stage).go!.click();
    expect(lock).toHaveBeenCalledTimes(1);
    expect(lock).toHaveBeenCalledWith(FACTIONS[2]);
  });
});
