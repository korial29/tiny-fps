// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { FACTIONS } from '../../../src/client/conquest/data';
import { begin } from '../../../src/client/conquest/state';
import type { Conquest } from '../../../src/client/conquest/types';
import { ROLE } from '../../../src/shared/kit';
import { briefingOf } from '../briefing';
import { flush, frames, stand, stub, unstub } from '../narrator/fake';
import { palaceBriefingOf } from '../palace/briefing';
import { palaceScreen } from '../palace/screens';
import { sample } from '../sample';
import { briefingScreen } from '../screens';
import { factionKey } from '../start';
import { ADVISORS, PORTRAIT } from './data';

beforeEach(stub);
afterEach(unstub);

const fightOf = (role: number): Conquest =>
  ({
    ...begin(role, 2, 5),
    phase: 'fight',
    pending: { territory: 'salt-flats', kind: 'attack', mode: 'ctf' },
  }) as Conquest;

const buttons = (root: HTMLElement) => [...root.querySelectorAll('button')].map(b => b.textContent);

describe('the advisor on a briefing', () => {
  it('puts his portrait and name in the band of every briefing', () => {
    for (const role of FACTIONS) {
      const on = stand('briefing');
      briefingScreen(on.stage, fightOf(role), { fight() {} }, on.narrator);
      const fig = on.stage.root.querySelector('.advisor')!;
      expect(fig.querySelector('figcaption')!.textContent).toBe(ADVISORS[role].name);
      on.stage.destroy();
    }
  });

  it('speaks first at a moment, then the briefing does not repeat his words', async () => {
    const c = fightOf(ROLE.MARINE);
    const advice = briefingOf(c).advice;
    const on = stand('briefing');
    on.narrator.load(...briefingOf(c).read);
    await flush();
    briefingScreen(on.stage, c, { fight() {} }, on.narrator, true);
    expect(buttons(on.stage.actions)).toEqual(['The briefing →']);
    expect(on.stage.root.querySelector('.advisor')).toBeNull();
    frames(30);
    expect(on.shown()).toBe(advice);
    const spoken = on.sources.length;
    on.stage.actions.querySelector<HTMLButtonElement>('[data-on]')!.click();
    expect(buttons(on.stage.actions)).toContain('Fight');
    expect(on.stage.root.querySelector('.advisor')).not.toBeNull();
    expect(on.sources.every(s => s.stopped)).toBe(true);
    frames(60);
    expect(on.shown()).not.toContain(advice);
    expect(on.sources).toHaveLength(spoken);
  });

  it('opens the palace with the advisor, and a retry on the briefing', () => {
    const first = stand('palace');
    const p = sample('palace', 'krigare').c!;
    palaceScreen(first.stage, p, { fight() {}, quit() {} }, first.narrator);
    expect(buttons(first.stage.actions)).toEqual(['The briefing →']);
    first.stage.actions.querySelector<HTMLButtonElement>('[data-on]')!.click();
    expect(buttons(first.stage.actions)).toContain('Quit to title');
    expect(first.stage.root.querySelector('.advisor')).not.toBeNull();
    expect(first.shown()).not.toContain(palaceBriefingOf(p).lines[0]);

    const again = stand('palace');
    const r = sample('retry', 'krigare').c!;
    palaceScreen(again.stage, r, { fight() {}, quit() {} }, again.narrator);
    expect(buttons(again.stage.actions)).not.toContain('The briefing →');
    expect(again.stage.root.querySelector('.advisor')).not.toBeNull();
  });
});

describe('the portraits’ crops', () => {
  it('lie inside their 960 x 360 pictures', () => {
    for (const role of FACTIONS) {
      const [x, y] = ADVISORS[role].at;
      expect(x).toBeGreaterThanOrEqual(0);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(x + PORTRAIT).toBeLessThanOrEqual(960);
      expect(y + PORTRAIT).toBeLessThanOrEqual(360);
    }
    expect(factionKey(ROLE.HUNTER)).toBe('krigare');
  });
});
