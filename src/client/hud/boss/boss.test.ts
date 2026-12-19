// @vitest-environment jsdom
// The Dictator's bar (hud/boss/): its line on each phase, the bunker's mark, the shield on his
// throne, and the view hidden with no Dictator and written only on a change.
import { describe, expect, it } from 'vitest';
import { BUNKER_HP } from '../../../shared/boss';
import { BOSS_HP, BUNKER_AT, PHASE } from '../../../shared/boss/data';
import { BUNKER_MARK, bossLine } from './logic';
import { createBossBar } from './view';

describe('the Dictator’s bar', () => {
  it('tells the wave and the guards left on his throne, shielded, his health whole', () => {
    expect(bossLine({ phase: PHASE.THRONE, wave: 2, left: 3, hp: BOSS_HP })).toEqual({
      fill: 1,
      mark: BUNKER_MARK,
      shield: true,
      text: 'ON HIS THRONE · WAVE 2/3 · 3 GUARDS LEFT',
    });
    expect(bossLine({ phase: PHASE.THRONE, wave: 3, left: 1, hp: BOSS_HP }).text).toBe(
      'ON HIS THRONE · WAVE 3/3 · 1 GUARD LEFT',
    );
  });

  it('drains with his health after, marked where he falls back to his bunker', () => {
    expect(BUNKER_MARK).toBeCloseTo(BUNKER_AT, 2);
    expect(bossLine({ phase: PHASE.SABER, wave: 3, left: 0, hp: 90 })).toEqual({
      fill: 90 / BOSS_HP,
      mark: BUNKER_MARK,
      shield: false,
      text: `THE SABER · 90/${BOSS_HP}`,
    });
    expect(bossLine({ phase: PHASE.BUNKER, wave: 3, left: 0, hp: BUNKER_HP }).text).toBe(
      `THE BUNKER · ${BUNKER_HP}/${BOSS_HP}`,
    );
    expect(bossLine({ phase: PHASE.BUNKER, wave: 3, left: 0, hp: 0 }).fill).toBe(0);
  });

  it('shows under the score bar with a Dictator, hides without one', () => {
    const screen = document.createElement('div');
    const bar = createBossBar(screen);
    expect(screen.querySelector('div.bb')).toBe(bar.box);
    expect(bar.box.hidden).toBe(true);
    bar.show({ phase: PHASE.THRONE, wave: 1, left: 3, hp: BOSS_HP });
    expect(bar.box.hidden).toBe(false);
    expect(bar.box.querySelector('b')?.textContent).toBe('The Dictator');
    expect(bar.box.classList.contains('sh')).toBe(true);
    expect(bar.box.querySelector('small')?.textContent).toContain('WAVE 1/3');
    bar.show({ phase: PHASE.SABER, wave: 3, left: 0, hp: 60 });
    expect(bar.box.classList.contains('sh')).toBe(false);
    expect(bar.box.querySelector('i')?.style.getPropertyValue('--f')).toBe(`${60 / BOSS_HP}`);
    bar.show(undefined);
    expect(bar.box.hidden).toBe(true);
  });
});
