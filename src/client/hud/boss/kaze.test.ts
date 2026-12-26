// @vitest-environment jsdom
// Kazehime's bar (hud/boss/): her name, two segments, a line for each act, and what to do between two.
import { describe, expect, it } from 'vitest';
import { ACT, BARS, PHASE } from '../../../shared/boss/data';
import { BOSSES } from '../../../shared/boss/kinds';
import type { BossState } from '../../../shared/types';
import { modeGoal } from '../text';
import { bossLine } from './logic';
import { createBossBar } from './view';

const wind = (over: Partial<BossState> = {}): BossState => ({
  ...{ phase: PHASE.EYE, wave: 0, left: 0, hp: BARS[PHASE.EYE] },
  ...{ act: ACT.FIGHT, t: 0, foe: -1, strikes: [], stones: 0, bursts: [] },
  kaze: { round: 3, shrines: [], gales: [], drafts: [] },
  ...over,
});

describe('Kazehime’s bar', () => {
  it('has a segment for each of her two phases, under her name', () => {
    expect(bossLine(wind({ hp: BARS[PHASE.EYE] / 2 })).fills).toEqual([0, 0.5]);
    const bar = createBossBar(document.createElement('div'));
    bar.show(wind(), 1);
    expect(bar.box.querySelector('b')?.textContent).toBe('Kazehime');
    expect([...bar.box.querySelectorAll('i')].filter(i => !i.hidden)).toHaveLength(2);
    expect(modeGoal('boss', false, 'kazehime')[1]).toBe('Kazehime');
  });

  it('has a line for every act of hers, none a man’s, and another while an updraft blows', () => {
    const plain = bossLine(wind()).text;
    Object.values(ACT)
      .filter(a => a >= ACT.SUMMON && BOSSES.kazehime.plays(a))
      .forEach(act => {
        const { text } = bossLine(wind({ act }));
        expect(text).not.toBe(plain);
        expect(text).not.toMatch(/\bHE\b|\bHIS\b|\bHIM\b/);
      });
    const up = { round: 3, shrines: [], gales: [], drafts: [{ x: 0, z: 0, t: 100 }] };
    expect(bossLine(wind({ kaze: up })).text).not.toBe(plain);
  });
});
