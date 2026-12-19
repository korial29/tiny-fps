// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { NEUTRAL_COLOR, XENO_COLOR } from '../../shared/survival';
import { KIND } from '../../shared/survival/crawler/data';
import type { PlayerInfo } from '../../shared/types';
import { setKin } from '../survival/crawler/kin';
import { createTags, tagColor } from './tags';
import { land } from '../../../test/slope';
import { STILL } from '../../shared/physics';
import type { PlayerState } from '../../shared/types';
import type { Renderer } from '../render';

describe('name tags', () => {
  // The user, 2026-12-12, round 5: a zombie wears its victim's colours, its name alone is red.
  it("writes a zombie's name in the xenomorphs' red, the others' in their own colour", () => {
    setKin([
      { id: 1, kind: KIND.ZOMBIE, of: 2 },
      { id: 3, kind: KIND.CRAWLER },
    ] as PlayerInfo[]);
    const colors = new Map([
      [1, NEUTRAL_COLOR],
      [2, NEUTRAL_COLOR],
      [3, XENO_COLOR],
    ]);
    expect(tagColor(1, colors)).toBe(XENO_COLOR);
    expect(tagColor(2, colors)).toBe(NEUTRAL_COLOR);
    expect(tagColor(3, colors)).toBe(XENO_COLOR);
    expect(tagColor(9, colors)).toBe('');
    setKin([]);
  });

  it("leaves out the own body's zombie alone, watched from outside", () => {
    const at = (id: number) => ({ ...STILL, id, x: id, y: 0, z: 0 }) as PlayerState;
    const names = new Map([2, 3].map(id => [id, 'Zombie'] as [number, string]));
    const { tags, frame } = createTags(
      document.createElement('div'),
      () => names,
      () => new Map(),
    );
    const rd = { project: () => [0.5, 0.5] } as unknown as Renderer;
    const shown = (own?: number) => {
      frame(at(1), [at(2), at(3)], [0, 2, 5], rd, land(), () => false, own);
      return [2, 3].map(id => !tags.get(id)!.hasAttribute('hidden'));
    };
    expect(shown()).toEqual([true, true]);
    expect(shown(2)).toEqual([false, true]);
  });

  it("shows a champion's health under his name alone, in a bar (the user, 2026-12-18)", () => {
    const at = (id: number, hp: number) => ({ ...STILL, id, x: id, y: 0, z: 0, hp }) as PlayerState;
    const names = new Map([2, 3].map(id => [id, `P${id}`] as [number, string]));
    const { tags, frame } = createTags(
      document.createElement('div'),
      () => names,
      () => new Map(),
      () => new Map(),
      () => new Map([[2, 20]]),
    );
    const rd = { project: () => [0.5, 0.5] } as unknown as Renderer;
    frame(at(1, 10), [at(2, 15), at(3, 4)], [0, 2, 5], rd, land(), () => false);
    const fill = tags.get(2)!.querySelector<HTMLElement>('.cb > span')!;
    expect(fill.style.width).toBe('75%');
    expect(tags.get(3)!.querySelector('.cb')).toBeNull();
    frame(at(1, 10), [{ ...at(2, 0), down: 1 }], [0, 2, 5], rd, land(), () => false);
    expect(fill.style.width).toBe('0%');
  });

  it("tags escort's VIP and shows his bar in his colour, not gold", () => {
    const at = (id: number, hp: number) => ({ ...STILL, id, x: id, y: 0, z: 0, hp }) as PlayerState;
    const names = new Map([2, 3].map(id => [id, `P${id}`] as [number, string]));
    const { tags, frame } = createTags(
      document.createElement('div'),
      () => names,
      () => new Map(),
      () => new Map(),
      () => new Map([[2, 16]]),
      () => 2,
    );
    const rd = { project: () => [0.5, 0.5] } as unknown as Renderer;
    frame(at(1, 10), [at(2, 8), at(3, 4)], [0, 2, 5], rd, land(), () => false);
    const vip = tags.get(2)!;
    expect(vip.querySelector('.vt')!.textContent).toBe('VIP');
    expect(vip.textContent).toBe('VIPP2');
    expect(vip.querySelector('.cb')!.classList.contains('vb')).toBe(true);
    expect(vip.querySelector<HTMLElement>('.cb > span')!.style.width).toBe('50%');
    expect(tags.get(3)!.querySelector('.vt')).toBeNull();
  });
});
