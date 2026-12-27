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
  it("writes a zombie's name in the xenos' red, the others' in their own colour", () => {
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

  // The Dictator's first screenshot (2026-12-19): two tags far away drawn over each other. One with
  // a health bar keeps its place, the others stack over it, and those past the pile hide. A boss, whose
  // bar at the top names him, has none (2026-12-25: the Jarl's ran into it), and takes no room.
  it('unpiles tags drawn over each other, one with a bar first, and draws no boss’s', () => {
    const at = (id: number) => ({ ...STILL, id, x: 0, y: 0, z: -60 - id }) as PlayerState;
    const names = new Map([2, 3, 4, 5, 6, 7, 8].map(id => [id, `P${id}`] as [number, string]));
    const screen = document.createElement('div');
    Object.defineProperty(screen, 'clientWidth', { value: 1280 });
    Object.defineProperty(screen, 'clientHeight', { value: 720 });
    const { tags, frame } = createTags(
      screen,
      () => names,
      () => new Map(),
      () => new Map(),
      () => new Map([[3, 16]]),
      () => undefined,
      () => 8,
    );
    const size = (el: HTMLElement, w: number, h: number) => {
      Object.defineProperty(el, 'offsetWidth', { value: w });
      Object.defineProperty(el, 'offsetHeight', { value: h });
    };
    const rd = { project: () => [0.5, 0.5] } as unknown as Renderer;
    const draw = (ids: number[]) => frame(at(1), ids.map(at), [0, 2, 0], rd, land(), () => false);
    draw([2, 3, 4, 5, 6, 7]);
    tags.forEach(el => size(el, 60, 14));
    draw([8, 2, 3, 4, 5, 6, 7]);
    expect(tags.get(8)!.hasAttribute('hidden')).toBe(true);
    const top = (id: number) => tags.get(id)!.style.translate.split(' ')[1];
    expect(top(3)).toBe('360px');
    expect(top(2)).toBe('344px');
    expect(top(4)).toBe('328px');
    expect(top(5)).toBe('312px');
    expect([6, 7].map(id => tags.get(id)!.hasAttribute('hidden'))).toEqual([true, true]);
    // Apart, every tag stands at its own anchor again.
    let x = 0;
    const apart = { project: () => [(x += 0.15), 0.5] } as unknown as Renderer;
    frame(at(1), [2, 3].map(at), [0, 2, 0], apart, land(), () => false);
    expect([top(2), top(3)]).toEqual(['360px', '360px']);
    // Off the screen a tag hides rather than move about out of sight, each move a style to work out.
    const past = { project: () => [1.2, 0.5] } as unknown as Renderer;
    frame(at(1), [at(2)], [0, 2, 0], past, land(), () => false);
    expect(tags.get(2)!.hasAttribute('hidden')).toBe(true);
  });
});
