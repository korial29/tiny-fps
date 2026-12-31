// @vitest-environment jsdom
// The yellow bar of the chief of the Dictator's guards (docs/CAVES.md "The chief"; the user, 2026-12-30).
import { expect, it } from 'vitest';
import { PHASE } from '../../../shared/boss/data';
import type { BossState } from '../../../shared/types';
import { GOLD, GUARD_BAR, NAMES } from './data';
import { createBossBar } from './view';

const shown = (bar: ReturnType<typeof createBossBar>) => {
  const all = [...bar.box.querySelectorAll('i')].filter(i => !i.hidden);
  return {
    hidden: bar.box.hidden,
    name: bar.box.querySelector('b')!.textContent,
    line: bar.box.querySelector('small')!.textContent,
    fills: all.map(i => i.style.getPropertyValue('--f')),
    color: bar.box.style.getPropertyValue('--bb'),
  };
};

it('is one bar in yellow with his name and no line, and goes with his fight', () => {
  const screen = document.createElement('div');
  const bar = createBossBar(screen);
  // Every snapshot of the caves: no boss, and he hangs back.
  bar.show(undefined, 1);
  bar.alone(undefined);
  expect(bar.box.hidden).toBe(true);
  bar.alone({ ...GUARD_BAR, hp: 90, of: 120 });
  bar.show(undefined, 1);
  expect(shown(bar)).toEqual({
    ...{ hidden: false, name: 'Captain of the Guard', line: '' },
    ...{ fills: ['0.75'], color: GUARD_BAR.color },
  });
  expect(screen.matches('div.duel')).toBe(true);
  bar.alone(undefined);
  expect(bar.box.hidden).toBe(true);
  expect(screen.matches('div.duel')).toBe(false);
});

it('takes the place of the Dictator’s in the palace while he fights alone, and gives it back', () => {
  const screen = document.createElement('div');
  const bar = createBossBar(screen);
  const boss = { phase: PHASE.THRONE, wave: 3, left: 1, hp: 90, act: 0, foe: -1 } as BossState;
  // As the page does at each snapshot (play/net.ts).
  const told = (hp?: number) => {
    bar.alone(hp === undefined ? undefined : { ...GUARD_BAR, hp, of: 120 });
    bar.show(hp === undefined ? boss : undefined, 1);
  };
  told();
  const his = shown(bar);
  expect(his).toMatchObject({ hidden: false, name: NAMES.dictator });
  expect(bar.box.classList.contains('sh')).toBe(true);
  for (const hp of [120, 60, 60]) {
    told(hp);
    expect(shown(bar)).toEqual({
      ...{ hidden: false, name: GUARD_BAR.name, line: '' },
      ...{ fills: [`${hp / 120}`], color: GUARD_BAR.color },
    });
    expect(bar.box.className).toBe('bb');
    expect(screen.querySelectorAll('.bb')).toHaveLength(1);
  }
  told();
  expect(shown(bar)).toEqual(his);
  expect(screen.matches('div.duel')).toBe(true);
});

it('leaves the bosses theirs, in gold', () => {
  const bar = createBossBar(document.createElement('div'));
  bar.show({ phase: PHASE.THRONE, wave: 1, left: 3, hp: 1, act: 0, foe: -1 } as BossState, 1);
  bar.alone(undefined);
  expect(shown(bar)).toMatchObject({ hidden: false, name: NAMES.dictator, color: '' });
  expect(bar.box.parentElement!.querySelector('style')!.textContent).toContain(`var(--bb,${GOLD})`);
});
