// @vitest-environment jsdom
// The Jarl's bar (hud/boss/): his name, two segments, a line for each act, whom he holds, and the
// flash when his claws feed it.
import { describe, expect, it } from 'vitest';
import { ACT, BARS, PHASE } from '../../../shared/boss/data';
import { BOSSES } from '../../../shared/boss/kinds';
import { modeGoal } from '../text';
import type { BossState, JarlState } from '../../../shared/types';
import { bossLine } from './logic';
import { createBossBar } from './view';

const jarl = (over: Partial<BossState> = {}, his: Partial<JarlState> = {}): BossState => ({
  phase: PHASE.HUNT,
  wave: 0,
  left: 0,
  hp: BARS[PHASE.HUNT],
  act: ACT.FIGHT,
  t: 0,
  foe: -1,
  strikes: [],
  stones: 0,
  bursts: [],
  jarl: { back: false, fed: 0, ...his },
  ...over,
});

describe('the Jarl’s bar', () => {
  it('has a segment for each of his two phases', () => {
    expect(bossLine(jarl({ hp: BARS[PHASE.HUNT] / 4 }))).toMatchObject({
      fills: [0.25, 1],
      text: `THE HUNT · ${BARS[PHASE.HUNT] / 4}/${BARS[PHASE.HUNT]}`,
    });
    expect(bossLine(jarl({ phase: PHASE.RAGE, hp: BARS[PHASE.RAGE] / 2 }))).toMatchObject({
      fills: [0, 0.5],
      text: `THE RAGE · ${BARS[PHASE.RAGE] / 2}/${BARS[PHASE.RAGE]}`,
    });
  });

  it('has a line of its own for every act of his but the plain hunt', () => {
    const plain = bossLine(jarl()).text;
    Object.values(ACT)
      .filter(a => BOSSES.jarl.plays(a) && a !== ACT.FIGHT && a !== ACT.HOLD)
      .forEach(act => expect(bossLine(jarl({ act })).text).not.toBe(plain));
    expect(bossLine(jarl({ act: ACT.BARE })).text).toBe('THE AXE IS OUT · STRIKE');
    expect(bossLine(jarl({ act: ACT.REST })).text).toBe('OUT OF BREATH · STRIKE');
    expect(bossLine(jarl({ act: ACT.ROAR })).shield).toBe(true);
  });

  it('says whose guards they are before the fight, he out of reach', () => {
    for (const act of [ACT.INTRO, ACT.ORDER, ACT.WATCH]) {
      const b = jarl({ act, left: 4, wave: 1 });
      expect(bossLine(b)).toMatchObject({ text: 'HE SENDS HIS GUARD · BEAT THEM', shield: true });
      const say = (phase: number) => bossLine({ ...b, phase }).text;
      expect(say(PHASE.FORTRESS)).toBe('IT SENDS ITS GUARD · BEAT THEM');
      expect(say(PHASE.SUMMONING)).toBe('SHE SENDS HER GUARD · BEAT THEM');
    }
  });

  it('names whom he holds, and warns whom he hunts', () => {
    const b = jarl({ act: ACT.HOLD, foe: 3 }, { held: { id: 3, x: 0, y: 0, z: 0 } });
    expect(bossLine(b, 1, id => `Kai${id}`).text).toBe('HE HOLDS KAI3 · FREE THEM');
    expect(bossLine(b, 3).text).toBe('HE HOLDS YOU');
    expect(bossLine(jarl({ foe: 3 }), 3).hunted).toBe(true);
    expect(bossLine(jarl({ phase: PHASE.RAGE, foe: 3 }), 3).hunted).toBe(true);
  });

  it('draws his name, two segments, and a flash each time a cut feeds him', () => {
    const bar = createBossBar(document.createElement('div'));
    bar.show(jarl({ phase: PHASE.RAGE, hp: 200 }), 1);
    expect(bar.box.querySelector('b')?.textContent).toBe('The Jarl');
    expect([...bar.box.querySelectorAll('i')].filter(i => !i.hidden)).toHaveLength(2);
    const flash = () => [bar.box.classList.contains('f1'), bar.box.classList.contains('f2')];
    expect(flash()).toEqual([false, false]);
    bar.show(jarl({ phase: PHASE.RAGE, hp: 206 }, { fed: 6 }), 1);
    expect(flash()).toEqual([true, false]);
    bar.show(jarl({ phase: PHASE.RAGE, hp: 212 }, { fed: 12 }), 1);
    expect(flash()).toEqual([false, true]);
  });

  it('closes in the edges of who his howl slowed, in his fight alone', () => {
    const bar = createBossBar(document.createElement('div'));
    const on = () => bar.dull.classList.contains('on');
    bar.show(jarl({ phase: PHASE.RAGE }), 1);
    expect(on()).toBe(false);
    bar.show(jarl({ phase: PHASE.RAGE }), 1, undefined, true);
    expect(on()).toBe(true);
    bar.show(jarl({ phase: PHASE.RAGE }), 1, undefined, false);
    expect(on()).toBe(false);
    bar.show({ ...jarl(), jarl: undefined }, 1, undefined, true);
    expect(on()).toBe(false);
  });

  it('has his own words on the title screen', () => {
    expect(modeGoal('boss', false, 'jarl')[1]).toBe('The Jarl');
    expect(modeGoal('boss')[1]).toBe('The Dictator');
  });
});
