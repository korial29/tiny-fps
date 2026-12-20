import { beforeEach, describe, expect, it, vi } from 'vitest';

const added = vi.hoisted(() => vi.fn());
const pictureSteps = vi.hoisted(() => vi.fn(() => [() => {}, () => {}]));

vi.mock('../../render', () => ({
  decor: () => Promise.resolve({ city: undefined }),
  loadPixel: () => Promise.resolve(),
  pictureSteps,
}));
vi.mock('../../render/tasks', () => ({ createQueue: () => ({ add: added }) }));
vi.mock('../../classes/kit', () => ({ loadClasses: () => Promise.resolve() }));
vi.mock('../../weapons/kit', () => ({ loadWeapons: () => Promise.resolve() }));
vi.mock('../../options/pixel', () => ({ pixelOn: () => true }));

const settle = () => new Promise(r => setTimeout(r, 0));

describe('warmLobby', () => {
  beforeEach(() => {
    vi.resetModules();
    added.mockClear();
    pictureSteps.mockClear();
    vi.stubGlobal('localStorage', { getItem: () => null });
  });

  it('queues the saved class’s picture steps once', async () => {
    const { warmLobby } = await import('./warm');
    warmLobby('highline');
    warmLobby('highline');
    await settle();
    expect(pictureSteps).toHaveBeenCalledTimes(1);
    expect(added).toHaveBeenCalledTimes(1);
    expect(added.mock.calls[0][0].length).toBeGreaterThanOrEqual(2);
  });

  it('does nothing for a map that is gone', async () => {
    const { warmLobby } = await import('./warm');
    warmLobby('nowhere');
    await settle();
    expect(pictureSteps).not.toHaveBeenCalled();
    expect(added).not.toHaveBeenCalled();
  });
});
