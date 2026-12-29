import { describe, expect, it, vi } from 'vitest';
import { overview } from '../../src/client/play/frame/overview';
import { installView } from './view';

/** installView with stubs for only what it touches while installing and in `overview.seen`. */
const setup = (paused: boolean, on = () => true) => {
  const marks = { draw: vi.fn(), clear: vi.fn() };
  const none = (): never[] => [];
  const side = {
    squads: none,
    points: none,
    vehicles: none,
    team: () => 0,
    types: () => new Map(),
  };
  const control = {
    selected: none,
    vehicles: none,
    ack: () => undefined,
    drag: () => undefined,
    face: () => undefined,
    cursor: () => undefined,
  };
  const view = installView({
    link: { world: { def: {} }, side, shop: { kinds: [] }, foe: [], look: undefined } as never,
    cam: {} as never,
    on,
    control: control as never,
    marks: marks as never,
    covered: () => undefined as never,
    paused: () => paused,
  });
  return { marks, view };
};

describe('tactics markers under the pause menu', () => {
  it('clears the markers instead of drawing them while the game is paused', () => {
    const { marks, view } = setup(true);
    overview.seen?.([], undefined as never);
    expect(marks.clear).toHaveBeenCalledTimes(1);
    expect(marks.draw).not.toHaveBeenCalled();
    view.uninstall();
  });

  it('draws the markers while the game plays', () => {
    const { marks, view } = setup(false);
    overview.at = () => ({ pov: [0, 0, 0] }) as never;
    overview.seen?.([], undefined as never);
    expect(marks.draw).toHaveBeenCalledTimes(1);
    expect(marks.clear).not.toHaveBeenCalled();
    view.uninstall();
  });
});

describe('the racks and the pick-ups', () => {
  it('are left out of the tactics view, drawn in first person and once the page is gone', () => {
    let up = true;
    const { view } = setup(false, () => up);
    expect(overview.bare?.()).toBe(true);
    up = false;
    expect(overview.bare?.()).toBe(false);
    up = true;
    expect(overview.bare?.()).toBe(true);
    view.uninstall();
    expect(overview.bare).toBeUndefined();
  });
});
