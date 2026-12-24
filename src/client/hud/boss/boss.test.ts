// @vitest-environment jsdom
// The Dictator's bar (hud/boss/): a segment for each phase's bar, its line on each act, the shield
// while nothing hurts him, the warning to the player he hunts, and the view hidden with no Dictator.
import { describe, expect, it } from 'vitest';
import { ACT, BARS, PHASE } from '../../../shared/boss/data';
import type { BossState } from '../../../shared/types';
import { bossLine } from './logic';
import { createBossBar } from './view';

const him = (over: Partial<BossState> = {}): BossState => ({
  phase: PHASE.SABER,
  wave: 3,
  left: 0,
  hp: BARS[PHASE.SABER],
  act: ACT.FIGHT,
  t: 0,
  foe: -1,
  strikes: [],
  ...over,
});
const throne = (wave: number, left: number) => him({ phase: PHASE.THRONE, wave, left });

describe('the Dictator’s bar', () => {
  it('tells the wave and the guards left on his throne, shielded, his three bars whole', () => {
    expect(bossLine(throne(2, 3), 1)).toEqual({
      fills: [1, 1, 1],
      shield: true,
      broken: false,
      hunted: false,
      text: 'ON HIS THRONE · WAVE 2/3 · 3 GUARDS LEFT',
    });
    expect(bossLine(throne(3, 1)).text).toBe('ON HIS THRONE · WAVE 3/3 · 1 GUARD LEFT');
  });

  it('empties a segment a phase: the past ones empty, his own draining, the next ones full', () => {
    expect(bossLine(him({ hp: 105 }))).toMatchObject({
      fills: [105 / BARS[PHASE.SABER], 1, 1],
      text: `THE SABER · 105/${BARS[PHASE.SABER]}`,
    });
    expect(bossLine(him({ phase: PHASE.STORM, hp: 150 })).fills).toEqual([
      0,
      150 / BARS[PHASE.STORM],
      1,
    ]);
    expect(bossLine(him({ phase: PHASE.BUNKER, hp: 0 })).fills).toEqual([0, 0, 0]);
  });

  it('says what he does: on his knee, stunned, rising, his launcher too hot', () => {
    expect(bossLine(him({ act: ACT.KNEEL })).text).toBe('ON HIS KNEE · STRIKE');
    expect(bossLine(him({ act: ACT.BROKEN, hp: 0 }))).toMatchObject({
      broken: true,
      text: 'BROKEN · E TO EXECUTE',
    });
    // Each blow's own tell, the charge's (AIM) and the heavy blow's (WINDUP).
    expect(bossLine(him({ act: ACT.AIM })).text).toContain('CHARGE');
    expect(bossLine(him({ act: ACT.WINDUP })).text).not.toContain('CHARGE');
    expect(bossLine(him({ act: ACT.RISE })).shield).toBe(true);
    const [duel, bunker] = [PHASE.SABER, PHASE.BUNKER].map(
      phase => bossLine(him({ phase, act: ACT.REST })).text,
    );
    expect(duel).not.toBe(bunker);
    expect(bossLine(him({ phase: PHASE.BUNKER, left: 2 })).text).toContain('2 GUARDS LEFT');
  });

  it('warns the player he hunts, and him alone, till he kneels', () => {
    expect(bossLine(him({ foe: 4 }), 4)).toMatchObject({
      hunted: true,
      text: 'HE HUNTS YOU · BREAK HIS SIGHT',
    });
    expect(bossLine(him({ foe: 4 }), 5).hunted).toBe(false);
    expect(bossLine(him(), -1).hunted).toBe(false);
    expect(bossLine(him({ foe: 4, act: ACT.KNEEL }), 4).hunted).toBe(false);
  });

  it('shows under the score bar with a Dictator, hides without one', () => {
    const screen = document.createElement('div');
    const bar = createBossBar(screen);
    expect(screen.querySelector('div.bb')).toBe(bar.box);
    expect(bar.box.hidden).toBe(true);
    bar.show(throne(1, 3), 4);
    expect(bar.box.hidden).toBe(false);
    expect(bar.box.querySelector('b')?.textContent).toBe('The Dictator');
    expect(bar.box.classList.contains('sh')).toBe(true);
    expect(bar.box.querySelector('small')?.textContent).toContain('WAVE 1/3');
    expect(bar.edge.hidden).toBe(true);
    bar.show(him({ hp: BARS[PHASE.SABER] / 2, foe: 4 }), 4);
    expect(bar.box.classList.contains('sh')).toBe(false);
    expect([...bar.box.querySelectorAll('i')].map(i => i.style.getPropertyValue('--f'))).toEqual([
      '0.5',
      '1',
      '1',
    ]);
    expect(bar.box.querySelector('b')?.textContent).toBe('Hunting you');
    expect(bar.edge.hidden).toBe(false);
    bar.show(undefined, 4);
    expect([bar.box.hidden, bar.edge.hidden]).toEqual([true, true]);
  });
});
