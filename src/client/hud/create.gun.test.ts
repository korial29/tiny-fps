// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HUD_CSS } from './css';
import { HEAD_MS, HIT_MS, KILL_MS } from './format';
import { createHud } from './create';
import type { Hud } from './types';

describe('the gun on the HUD', () => {
  let screen: HTMLElement;
  let hud: Hud;
  beforeEach(() => {
    vi.useFakeTimers();
    screen = document.createElement('div');
    hud = createHud(screen);
  });
  afterEach(() => vi.useRealTimers());

  it('shows a red word over the health while a double damage runs', () => {
    const tag = screen.querySelector('bdi')!;
    expect(tag.hidden).toBe(true);
    hud.fury(true);
    expect([tag.hidden, tag.textContent]).toEqual([false, '2× damage']);
    hud.fury(false);
    expect(tag.hidden).toBe(true);
  });

  it("shows the bow's draw on the gauge by the crosshair, green once full", () => {
    const gauge = screen.querySelector<HTMLElement>('i.fg')!;
    const seen = () => [gauge.hidden, gauge.className];
    hud.fling!(0.5, 1);
    expect(seen()).toEqual([false, 'fg bow']);
    hud.fling!(1, 2);
    expect(seen()).toEqual([false, 'fg bow full']);
    hud.fling!(0);
    expect(seen()).toEqual([true, 'fg']);
    hud.fling!(1);
    expect(seen()).toEqual([false, 'fg']);
  });

  it('shows the air left under the water, red when low, and goes once the lungs are full', () => {
    const lungs = screen.querySelector<HTMLElement>('i.o2')!;
    const seen = () => [lungs.hidden, lungs.style.getPropertyValue('--a'), lungs.className];
    expect(lungs.hidden).toBe(true);
    hud.air!(0.6);
    expect(seen()).toEqual([false, '60%', 'o2']);
    hud.air!(0.2);
    expect(seen()).toEqual([false, '20%', 'o2 low']);
    hud.air!(1);
    expect(seen()).toEqual([true, '100%', 'o2']);
  });

  it('shows a kill marker longer than a hit, which a plain hit does not cut short', () => {
    const marker = screen.querySelector<HTMLElement>('s')!;
    hud.hit(true);
    expect([marker.hidden, marker.classList.contains('k')]).toEqual([false, true]);
    // The snapshot's hit told after the frag leaves the kill's marker.
    hud.hit();
    expect(marker.classList.contains('k')).toBe(true);
    vi.advanceTimersByTime(KILL_MS - 10);
    expect(marker.hidden).toBe(false);
    vi.advanceTimersByTime(20);
    expect(marker.hidden).toBe(true);
    // The next plain hit is a plain one again.
    hud.hit();
    expect([marker.hidden, marker.classList.contains('k')]).toEqual([false, false]);
    vi.advanceTimersByTime(HIT_MS + 10);
  });

  it('shows a headshot’s amber marker over a plain hit, under a kill’s', () => {
    const marker = screen.querySelector<HTMLElement>('s')!;
    const shown = () => [
      marker.hidden,
      marker.classList.contains('h'),
      marker.classList.contains('k'),
    ];
    hud.hit(false, true);
    expect(shown()).toEqual([false, true, false]);
    // The snapshot's plain hit after the head's text leaves it.
    hud.hit();
    expect(shown()).toEqual([false, true, false]);
    vi.advanceTimersByTime(HEAD_MS - 10);
    expect(marker.hidden).toBe(false);
    vi.advanceTimersByTime(20);
    expect(marker.hidden).toBe(true);
    // A kill told after it shows the kill's, which a headshot then leaves.
    hud.hit(false, true);
    hud.hit(true);
    hud.hit(false, true);
    expect(shown()).toEqual([false, false, true]);
    vi.advanceTimersByTime(KILL_MS + 10);
    expect(HIT_MS < HEAD_MS && HEAD_MS < KILL_MS).toBe(true);
  });

  it('flashes a hit marker on the crosshair for a moment, and again on the next hit', () => {
    const marker = screen.querySelector<HTMLElement>('s')!;
    expect(marker.hidden).toBe(true);
    hud.hit();
    expect(marker.hidden).toBe(false);
    vi.advanceTimersByTime(HIT_MS - 10);
    expect(marker.hidden).toBe(false);
    // A second hit restarts it.
    hud.hit();
    vi.advanceTimersByTime(HIT_MS - 10);
    expect(marker.hidden).toBe(false);
    vi.advanceTimersByTime(20);
    expect(marker.hidden).toBe(true);
  });

  it('opens four ticks round the crosshair as far as the next shot may stray, hidden at rest (the user, 2026-12-12)', () => {
    const ticks = screen.querySelector<HTMLElement>('i.sp')!;
    const gap = () => parseFloat(ticks.style.getPropertyValue('--g'));
    expect(ticks.hidden).toBe(true);
    hud.spread!(0.02);
    expect(ticks.hidden).toBe(false);
    const half = gap();
    // 0.02 rad of a 70° view high: 1.43 % of the screen's height.
    expect(half).toBeCloseTo(1.43, 2);
    hud.spread!(0.04);
    expect(gap()).toBeCloseTo(2 * half, 1);
    hud.spread!(0);
    expect(ticks.hidden).toBe(true);
  });

  it('greys the screen and says DOWN with the time left while down, and is gone when up', () => {
    const veil = screen.querySelector<HTMLElement>('mark')!;
    expect(veil.hidden).toBe(true);
    hud.down(0.5, 1.46);
    expect(veil.hidden).toBe(false);
    expect(veil.style.opacity).toBe('0.5');
    expect(veil.textContent).toBe('DOWN\nBack in 1.5');
    hud.down(1, 0.04);
    expect(veil.textContent).toBe('DOWN\nBack in 0.0');
    // No count known (the landing's barge held, play/back.ts): the words alone.
    hud.down(1, NaN, 'DOWN\nWaiting for a barge');
    expect(veil.textContent).toBe('DOWN\nWaiting for a barge');
    hud.down(0, 0);
    expect(veil.hidden).toBe(true);
    expect(veil.textContent).toBe('');
  });

  it('is styled: the pips, the counter, the marker and the veil all have rules', () => {
    for (const sel of ['ul{', 'li{', 'dl{', 's{', 'mark{']) {
      expect(HUD_CSS).toContain(sel);
    }
  });
});

describe('the saber lock gauge', () => {
  it('shows the tug of war while locked, the knot at the own lead, and hides after', () => {
    const screen = document.createElement('div');
    const hud = createHud(screen);
    const rope = screen.querySelector('ins')!;
    const knot = screen.querySelector<HTMLElement>('ins i')!;
    expect(rope.hidden).toBe(true);
    hud.duel(0, 4.26);
    expect([rope.hidden, knot.style.left]).toEqual([false, '50%']);
    // What to do, and the time left (the user, 2026-12-04: no one leaves before it is settled).
    expect(rope.textContent).toBe('CLICK! 4.3');
    hud.duel(0.5);
    expect(knot.style.left).toBe('75%');
    hud.duel(-3);
    expect(knot.style.left).toBe('0%');
    hud.duel(undefined);
    expect(rope.hidden).toBe(true);
    // Not a b: the name tags are, and they would be drawn as gauges.
    expect(HUD_CSS).not.toMatch(/(^|[},])b[{ ]/);
  });
});
