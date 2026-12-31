import { describe, expect, it } from 'vitest';
import { FACTIONS } from '../../../src/client/conquest/data';
import { factionKey } from '../start';
import { WORLDS } from '../origins/data';
import {
  ADVICE,
  FACTION_INTRO,
  DREADNOUGHT_ADVICE,
  JARL_ADVICE,
  KAZEHIME_ADVICE,
  LAUGH_TEXT,
  OFFENSIVE_ADVICE,
  PALACE_ADVICE,
  STREAK_ADVICE,
} from '../story';
import { EXILE_TEXT } from '../caves/words';
import { HOME_TEXT, WELCOME_TEXT, gameText } from '../prologue/words';
import { CUES, REST, filesOf, sequence, shownAt, spokenBy, voiceOf } from './reading';
import type { Reading } from './reading';
import type { AdviceKey, FactionKey } from '../story';

/** The lines each faction's advisor has a version of. */
const SHARED = [
  ...Object.keys(ADVICE.terran),
  ...Object.keys(STREAK_ADVICE.terran).map(k => `streak-${k}`),
] as Parameters<typeof spokenBy>[1][];
const textOf = (faction: FactionKey, line: (typeof SHARED)[number]): string =>
  ({
    ...ADVICE[faction],
    ...Object.fromEntries(
      Object.entries(STREAK_ADVICE[faction]).map(([k, text]) => [`streak-${k}`, text]),
    ),
  })[line as AdviceKey];
/** Every line to read, by its name. */
const WRITTEN = Object.fromEntries([
  ...FACTIONS.flatMap(r => [
    [factionKey(r), WORLDS[r].lines.join('\n')],
    [`intro-${factionKey(r)}`, FACTION_INTRO[r].join('\n')],
    [`home-${factionKey(r)}`, HOME_TEXT[r].join('\n')],
    [`game-${factionKey(r)}`, gameText(r).join('\n')],
    [`exile-${factionKey(r)}`, EXILE_TEXT[r].join('\n')],
    [`welcome-${factionKey(r)}`, WELCOME_TEXT[r].join('\n')],
    [`offensive-${factionKey(r)}`, OFFENSIVE_ADVICE[r]],
    [`palace-${factionKey(r)}`, PALACE_ADVICE[r]],
    ...SHARED.map(line => [spokenBy(factionKey(r), line), textOf(factionKey(r), line)]),
  ]),
  // The two factions that attack each capital with a boss.
  ...Object.entries({
    jarl: JARL_ADVICE,
    dreadnought: DREADNOUGHT_ADVICE,
    kazehime: KAZEHIME_ADVICE,
  }).flatMap(([boss, say]) =>
    FACTIONS.filter(r => say[r]).map(r => [`${boss}-${factionKey(r)}`, say[r]]),
  ),
  ['laugh', LAUGH_TEXT],
]) as Record<Reading, string>;
const IDS = Object.keys(WRITTEN) as Reading[];

describe('the text in step with the reading', () => {
  it('has a file in both formats and the cues of every line', async () => {
    expect(new Set(IDS)).toEqual(new Set(Object.keys(CUES)));
    for (const id of IDS) {
      const [opus, mp3] = await Promise.all(filesOf(id).map(load => load()));
      // The files' own first bytes: OggS, then an MPEG frame's sync (or its ID3 tag).
      expect(atob(opus.slice(0, 8)), id).toMatch(/^OggS/);
      expect(atob(mp3.slice(0, 8)), id).toMatch(/^(ID3|\xff[\xe0-\xff])/);
    }
  });

  it('has each faction’s words in its own advisor’s voice, the rest in the narrator’s', () => {
    for (const faction of FACTIONS.map(factionKey)) {
      const voice = faction == 'hyoko' ? 'briefings' : faction;
      const own = [`offensive-${faction}`, `palace-${faction}`, `welcome-${faction}`] as const;
      for (const id of [...own, ...SHARED.map(line => spokenBy(faction, line))]) {
        expect(voiceOf(id), id).toBe(voice);
      }
      expect(voiceOf(faction)).toBe('origins');
      expect(voiceOf(`intro-${faction}`)).toBe('intros');
      expect(voiceOf(`home-${faction}`)).toBe('prologue');
      expect(voiceOf(`game-${faction}`)).toBe('prologue');
      expect(voiceOf(`exile-${faction}`)).toBe('prologue');
    }
    expect(voiceOf('laugh')).toBe('briefings');
  });

  it('ends each phrase of the written text with the voice', () => {
    for (const id of IDS) {
      for (const [to, start, end] of CUES[id]) {
        expect(end).toBeGreaterThan(start);
        expect(WRITTEN[id].slice(0, to), id).toMatch(/[.,:!?]”?$/);
        expect(shownAt(CUES[id], end)).toBe(to);
      }
      expect(shownAt(CUES[id], Infinity), id).toBe(WRITTEN[id].length);
    }
  });

  it('reads two lines one after the other as one text', () => {
    const { starts, cues } = sequence(['counter', 'streak-two']);
    expect(starts).toEqual([0, CUES.counter.at(-1)![2] + REST]);
    expect(cues.slice(0, CUES.counter.length)).toEqual(CUES.counter);
    expect(shownAt(cues, starts[1])).toBe(ADVICE.hyoko.counter.length);
    expect(shownAt(cues, Infinity)).toBe(
      `${ADVICE.hyoko.counter} ${STREAK_ADVICE.hyoko.two}`.length,
    );
  });

  it('goes evenly through a phrase and waits in a silence', () => {
    const cues = [
      [10, 0, 1],
      [30, 2, 4],
    ] as const;
    expect([0, 0.5, 1, 1.9, 3, 9].map(t => shownAt(cues, t))).toEqual([0, 5, 10, 10, 20, 30]);
  });
});
