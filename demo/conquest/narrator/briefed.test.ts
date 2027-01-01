// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FACTIONS } from '../../../src/client/conquest/data';
import { begin } from '../../../src/client/conquest/state';
import type { Conquest, Pending } from '../../../src/client/conquest/types';
import { ROLE } from '../../../src/shared/kit';
import { briefingOf, readingsOf } from '../briefing';
import { palaceBriefingOf } from '../palace/briefing';
import { palaceScreen } from '../palace/screens';
import { sample } from '../sample';
import { briefingScreen } from '../screens';
import { factionKey } from '../start';
import type { AdviceKey } from '../story';
import { clock, flush, frames, stand, stub, unstub } from './fake';
import type { How } from './fake';
import { sequence, spokenBy } from './reading';

beforeEach(stub);
afterEach(unstub);

const fightOf = (p: Partial<Pending>, role: number = ROLE.MARINE, over: Partial<Conquest> = {}) =>
  ({
    ...begin(role, 2, 5),
    phase: 'fight',
    pending: { territory: 'salt-flats', kind: 'attack', mode: 'ctf', ...p },
    ...over,
  }) as Conquest;

describe('what is read in a briefing', () => {
  const enemy = ROLE.HUNTER;
  it.each<[AdviceKey, Partial<Pending>]>([
    ['neutral', { kind: 'attack' }],
    ['neutral', { kind: 'attack', mode: 'deathmatch' }],
    ['attack', { kind: 'attack', enemy }],
    ['counter', { kind: 'counter', enemy }],
    ['raid', { kind: 'raid', mode: 'survival' }],
    ['uprising', { kind: 'uprising', mode: 'uprising' }],
    ['zone', { kind: 'attack', mode: 'zone', enemy }],
    ['zone', { kind: 'counter', mode: 'zone', enemy }],
    ['assassination', { kind: 'attack', mode: 'assassination', enemy }],
    ['escort', { kind: 'uprising', mode: 'escort' }],
    ['landing', { kind: 'attack', mode: 'assault', enemy }],
    ['counter', { kind: 'counter', mode: 'assault', enemy }],
  ])('%s for %o', (line, p) => {
    expect(FACTIONS.map(role => readingsOf(fightOf(p, role)))).toEqual(
      FACTIONS.map(role => [spokenBy(factionKey(role), line)]),
    );
  });

  it('is the faction’s own line before an offensive', () => {
    for (const role of FACTIONS) {
      const c = fightOf({ mode: 'offensive', enemy: FACTIONS.find(f => f != role) }, role);
      expect(readingsOf(c)).toEqual([`offensive-${factionKey(role)}`]);
    }
  });

  it('adds the streak’s line', () => {
    const at = (streak: number, broke = 0) =>
      readingsOf(fightOf({}, ROLE.MARINE, { streak, broke })).slice(1);
    expect([at(1), at(2), at(4), at(5), at(0, 3), at(0, 2)]).toEqual([
      [],
      ['streak-two-terran'],
      ['streak-three-terran'],
      ['streak-five-terran'],
      ['streak-broke-terran'],
      [],
    ]);
  });

  it('laughs first in the palace after a defeat', () => {
    for (const role of FACTIONS) {
      const key = factionKey(role);
      expect(palaceBriefingOf(sample('palace', key).c!).read).toEqual([`palace-${key}`]);
      expect(palaceBriefingOf(sample('retry', key).c!).read).toEqual(['laugh', `palace-${key}`]);
    }
  });
});

describe('a briefing read', () => {
  const streak = fightOf({ kind: 'counter', enemy: ROLE.HUNTER }, ROLE.MARINE, { streak: 2 });
  const briefing = async (how?: How & { preload?: boolean }) => {
    const on = stand('briefing', how);
    const go = { fight: vi.fn(), back: vi.fn() };
    if (how?.preload ?? true) {
      on.narrator.load(...readingsOf(streak));
      await flush();
    }
    briefingScreen(on.stage, streak, go, on.narrator);
    return { ...on, ...go };
  };
  const { advice, read } = briefingOf(streak);
  const { starts, cues } = sequence(read);

  it('leads the advice and the streak, then the rest types with its blips', async () => {
    const { sources, shown, blip, duck } = await briefing();
    expect(sources.map(s => s.at)).toEqual(starts);
    for (const [to, , end] of cues) {
      frames(end + 0.05 - clock.now());
      expect(shown()).toBe(advice.slice(0, to));
    }
    expect(shown()).toBe(advice);
    expect(blip).not.toHaveBeenCalled();
    sources.at(-1)!.onended!();
    expect(duck.mock.calls).toEqual([[true], [false]]);
    frames(2);
    expect(shown().length).toBeGreaterThan(advice.length + 10);
    expect(blip).toHaveBeenCalled();
  });

  it('goes on from the word of the pause, in the second line', async () => {
    const { sources, hold, duck } = await briefing();
    frames(starts[1] + 1);
    hold(true);
    expect(sources.every(s => s.stopped)).toBe(true);
    frames(3);
    hold(false);
    expect(sources).toHaveLength(3);
    expect(sources[2].from).toBeCloseTo(1, 1);
    expect(duck.mock.calls).toEqual([[true]]);
  });

  it('reads beside the text when not asked for ahead, and stops at a line that is missing', async () => {
    const { sources, blip, shown } = await briefing({
      preload: false,
      missing: id => id == 'streak-two-terran',
    });
    await flush();
    expect(sources).toHaveLength(1);
    frames(1);
    expect(blip).not.toHaveBeenCalled();
    expect(shown().length).toBeGreaterThan(20);
  });

  it('is cut by Fight, Back, the key on, and the end of the scene, not by the first press', async () => {
    const ways: ((b: Awaited<ReturnType<typeof briefing>>) => void)[] = [
      b => b.stage.actions.querySelector<HTMLButtonElement>('[data-go]')!.click(),
      b => b.stage.actions.querySelector<HTMLButtonElement>('[data-back]')!.click(),
      b => b.stage.press(),
      b => b.stage.destroy(),
      b => b.narrator.close(),
    ];
    for (const way of ways) {
      const b = await briefing();
      frames(1);
      b.stage.press();
      expect(b.stage.typed).toBe(true);
      expect(b.sources.some(s => s.stopped)).toBe(false);
      way(b);
      expect(b.sources.every(s => s.stopped)).toBe(true);
      expect(b.duck).toHaveBeenLastCalledWith(false);
    }
  });

  it('never starts once the fight is on', async () => {
    const { stage, sources, fight } = await briefing({ preload: false });
    stage.actions.querySelector<HTMLButtonElement>('[data-go]')!.click();
    expect(fight).toHaveBeenCalledTimes(1);
    await flush();
    expect(sources).toHaveLength(0);
  });

  it('reads the laugh, then the advice in the palace, cut by Quit', async () => {
    const on = stand('palace');
    const quit = vi.fn();
    const { c } = sample('retry', 'krigare');
    on.narrator.load(...palaceBriefingOf(c!).read);
    await flush();
    palaceScreen(on.stage, c!, { fight() {}, quit }, on.narrator);
    expect(on.sources).toHaveLength(2);
    frames(sequence(palaceBriefingOf(c!).read).starts[1]);
    expect(on.shown()).toBe(palaceBriefingOf(c!).lines[0]);
    on.stage.actions.querySelector<HTMLButtonElement>('[data-quit]')!.click();
    expect(quit).toHaveBeenCalledTimes(1);
    expect(on.sources.every(s => s.stopped)).toBe(true);
  });
});
