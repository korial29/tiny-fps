// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { ROLE } from '../../shared/kit';
import { HIGHLINE } from '../../shared/map';
import { STILL, spawn } from '../../shared/physics';
import { build } from '../../shared/world';
import { createPreview } from './preview';
import type { PreviewDeps } from './preview';

describe('the menu picture in a match', () => {
  it('shows the haircut and the skin the player chose, still and animated', () => {
    const world = build(HIGHLINE);
    const picked = { body: 0, role: ROLE.MARINE, hair: 2, tone: 3 };
    const portrait = vi.fn((..._: unknown[]) => true);
    const avatar = document.createElement('canvas');
    let open = (_: boolean) => {};
    const rd = { portrait } as unknown as NonNullable<PreviewDeps['rd']>;
    const preview = createPreview({
      world,
      rd,
      hud: {
        cast: (_: unknown, active: typeof open) => ((open = active), avatar),
        previewLoading: () => {},
        heads: () => [],
      } as unknown as PreviewDeps['hud'],
      ctl: { locked: () => false } as unknown as PreviewDeps['ctl'],
      pick: () => {},
      picked: () => picked,
      colors: () => new Map([[0, '#e23b3b']]),
      youId: () => 0,
    });
    open(true);
    for (const now of [100, 200]) {
      preview.frame(now, rd, { ...STILL, ...spawn(0, world, 0, 0), id: 0 });
    }
    expect(portrait.mock.calls.map(c => c[4])).toEqual([picked, picked]);
  });
});
