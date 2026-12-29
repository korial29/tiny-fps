// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { keep, offer, screenKey, setAuto } from '../auto/state';
import { MEASURE_VERSION } from '../auto/data';
import type { Saved } from '../auto/types';
import { detail, DETAIL } from '../options/detail';
import { pixelSize, QUALITY, setLook } from '../options/pixel';
import { SHADOWS } from '../options/shadows';
import { createDisplay } from './display';
import { MARKUP } from './markup';

const saved = (over: Partial<Saved> = {}): Saved => ({
  ...{ version: MEASURE_VERSION, screen: screenKey(), gpu: 'M2', why: 'measured' },
  picks: { quality: 1.5, shadows: 'standard', details: 'low' },
  costs: { ms: { high: 18 }, px: { low: 1, medium: 2, high: 4 } },
  ...over,
});

let form: HTMLElement;
let playing: (on: boolean) => void;
const list = (name: string) => form.querySelector<HTMLSelectElement>(`[aria-label=${name}]`)!;
const names = (name: string) => [...list(name).options].map(o => o.textContent);
const button = () => form.querySelector<HTMLButtonElement>('.at button')!;
const line = () => form.querySelector('.at small')!.textContent;
const show = () => {
  const box = document.createElement('div');
  box.innerHTML = MARKUP;
  form = box.querySelectorAll<HTMLElement>('.mx form')[1];
  playing = createDisplay(form);
};

beforeEach(() => {
  localStorage.clear();
  [QUALITY, SHADOWS, DETAIL].forEach(s => s.release());
  setAuto(true);
});
afterEach(() => {
  offer(undefined);
  setAuto(false);
  vi.unstubAllGlobals();
});

describe('Auto under Display', () => {
  it('is on for a new player, and tells what it picked in each list and why', () => {
    show();
    expect(['Quality', 'Shadows', 'Details'].map(n => list(n).value)).toEqual(
      Array(3).fill('auto'),
    );
    expect(names('Quality')[0]).toBe('Auto: High');
    keep(saved());
    expect(['Quality', 'Shadows', 'Details'].map(n => names(n)[0])).toEqual([
      'Auto: Medium',
      'Auto: Standard',
      'Auto: Low',
    ]);
    expect(line()).toBe(
      'Medium quality, Standard shadows, Low details: High takes 18 ms a frame, 60 fps allows 16.',
    );
    keep(saved({ why: 'late' }));
    expect(line()).toContain('lowered after a match that lagged');
  });

  it('leaves a setting chosen by hand, and takes it back on Auto', () => {
    show();
    keep(saved());
    const details = list('Details');
    details.value = 'high';
    details.dispatchEvent(new Event('change'));
    expect([detail(), names('Details')[0], list('Quality').value]).toEqual([
      'high',
      'Auto',
      'auto',
    ]);
    details.value = 'auto';
    details.dispatchEvent(new Event('change'));
    expect([detail(), names('Details')[0]]).toEqual(['low', 'Auto: Low']);
    expect(localStorage.getItem('tiny-fps:detail')).toBeNull();
    expect(pixelSize()).toBe(1.5);
  });

  it('tests the machine at once, but never during a match nor in Classic', async () => {
    show();
    expect(button().disabled).toBe(true);
    let tests = 0;
    offer(() => void tests++);
    expect(button().disabled).toBe(false);
    playing(true);
    expect([button().disabled, line()]).toEqual([true, 'Not during a match.']);
    playing(false);
    setLook('classic');
    expect(button().disabled).toBe(true);
    setLook('pixel');
    button().click();
    expect([button().disabled, line()]).toEqual([true, 'Testing...']);
    await vi.waitFor(() => expect(tests).toBe(1));
    keep(saved());
    expect([button().disabled, line()!.startsWith('Medium quality')]).toEqual([false, true]);
  });

  it('is not shown where the page does not ask for it', () => {
    setAuto(false);
    show();
    expect(names('Quality')).not.toContain('Auto: High');
    expect(list('Quality').value).toBe('1');
    expect(form.querySelector<HTMLElement>('.at')!.hidden).toBe(true);
  });
});
