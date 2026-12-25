// @vitest-environment jsdom
// The Dreadnought's bar (hud/boss/): its name, two segments, a line for each act, and where to hit it
// between two.
import { describe, expect, it } from 'vitest';
import { ACT, BARS, PHASE } from '../../../shared/boss/data';
import { BOSSES } from '../../../shared/boss/kinds';
import type { BossState } from '../../../shared/types';
import { modeGoal } from '../text';
import { bossLine } from './logic';
import { createBossBar } from './view';

const dread = (over: Partial<BossState> = {}): BossState => ({
  ...{ phase: PHASE.FORTRESS, wave: 0, left: 0, hp: BARS[PHASE.FORTRESS] },
  ...{ act: ACT.FIGHT, t: 0, foe: -1, strikes: [], stones: 0, bursts: [] },
  dread: { heat: 0, line: 0, arc: 0, twin: false, rings: [] },
  ...over,
});

describe('the Dreadnought’s bar', () => {
  it('has a segment for each of its two phases, under its name', () => {
    expect(bossLine(dread({ hp: BARS[PHASE.FORTRESS] / 4 })).fills).toEqual([0.25, 1]);
    const core = dread({ phase: PHASE.CORE, hp: BARS[PHASE.CORE] / 2 });
    expect(bossLine(core).fills).toEqual([0, 0.5]);
    const bar = createBossBar(document.createElement('div'));
    bar.show(core, 1);
    expect(bar.box.querySelector('b')?.textContent).toBe('The Dreadnought');
    expect([...bar.box.querySelectorAll('i')].filter(i => !i.hidden)).toHaveLength(2);
    expect(modeGoal('boss', false, 'dreadnought')[1]).toBe('The Dreadnought');
  });

  it('says where to hit it between two attacks, hunted or not', () => {
    for (const act of [ACT.FIGHT, ACT.REST]) {
      expect(bossLine(dread({ act, foe: 1 }), 1)).toMatchObject({
        ...{ text: 'ARMOURED · HIT ITS BACK', hunted: true },
      });
      expect(bossLine(dread({ act, phase: PHASE.CORE })).text).toBe(
        'ITS CORE IS BARE · HIT ITS CHEST OR ITS BACK',
      );
    }
  });

  it('has a line of its own for every other act, and never a man’s', () => {
    const plain = bossLine(dread()).text;
    Object.values(ACT)
      .filter(a => BOSSES.dreadnought.plays(a) && a !== ACT.FIGHT && a !== ACT.REST)
      .forEach(act => {
        const { text } = bossLine(dread({ act }));
        expect(text).not.toBe(plain);
        expect(text).not.toMatch(/\bHE\b|\bHIS\b/);
      });
    expect(bossLine(dread({ act: ACT.VENT })).text).toBe('OVERHEATED · STRIKE');
    expect(bossLine(dread({ phase: PHASE.CORE, act: ACT.SLAM })).text).toBe('JUMP THE WAVE');
    expect(bossLine(dread({ phase: PHASE.CORE, act: ACT.BEAM })).text).toBe('GET UNDER THE BEAM');
    expect(bossLine(dread({ act: ACT.WAKE })).shield).toBe(true);
    expect(bossLine(dread({ act: ACT.BROKEN })).broken).toBe(true);
  });
});
