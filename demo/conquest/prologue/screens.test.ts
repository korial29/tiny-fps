// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CAPITAL, FACTIONS, TERRITORIES } from '../../../src/client/conquest/data';
import { clock, flush, frames, stand, stub, unstub } from '../narrator/fake';
import type { How } from '../narrator/fake';
import { CUES, spokenBy, voiceOf } from '../narrator/reading';
import { factionKey, introScreen } from '../start';
import { chapterScreen, pageOf } from './screens';
import type { Chapter } from './screens';

const CHAPTERS: readonly Chapter[] = ['home', 'game', 'welcome'];

beforeEach(stub);
afterEach(unstub);

/** A chapter shown to `role`. */
const show = (on: ReturnType<typeof stand>, chapter: Chapter, role: number) => {
  const [onward, skip] = [vi.fn(), vi.fn()];
  const may = chapter == 'welcome' ? undefined : skip;
  chapterScreen(on.stage, chapter, role, on.narrator, onward, may);
  return { ...on, onward, skip };
};
/** The same at once, on the fake sound. */
const open = (chapter: Chapter) => show(stand('intro'), chapter, FACTIONS[0]);
/** The same, its recording in before it shows: the screen before asks for it. */
const heard = async (chapter: Chapter, role: number, how?: How) => {
  const on = stand('intro', how);
  on.narrator.load(pageOf(chapter, role).read);
  await flush();
  return show(on, chapter, role);
};

describe('the prologue', () => {
  it('tells each faction its own story, in a few short paragraphs', () => {
    for (const chapter of CHAPTERS) {
      const texts = FACTIONS.map(f => pageOf(chapter, f).lines);
      expect(new Set(texts.map(t => t.join(' '))).size).toBe(FACTIONS.length);
      for (const lines of texts) {
        expect(lines).toHaveLength(3);
        expect(lines.every(l => l.length <= 220)).toBe(true);
      }
    }
  });

  it('has the mentor name the capital to hold and the twelve territories to take', () => {
    expect(TERRITORIES).toHaveLength(12);
    for (const f of FACTIONS) {
      const words = pageOf('welcome', f).lines.join(' ');
      expect(words).toContain(TERRITORIES.find(t => t.id == CAPITAL[f])!.name);
      expect(words).toMatch(/twelve/i);
    }
  });

  it('goes on by its button or a press, and skips to the map only where it may', () => {
    for (const chapter of CHAPTERS) {
      const { stage, onward, skip } = open(chapter);
      stage.actions.querySelector<HTMLButtonElement>('[data-go]')!.click();
      stage.next!();
      expect(onward).toHaveBeenCalledTimes(2);
      stage.actions.querySelector<HTMLButtonElement>('[data-skip]')?.click();
      expect(skip).toHaveBeenCalledTimes(chapter == 'welcome' ? 0 : 1);
      stage.destroy();
    }
  });
});

describe('the prologue read aloud (the user, 2026-12-28)', () => {
  const SCREENS = CHAPTERS.flatMap(chapter => FACTIONS.map(role => [chapter, role] as const));

  it.each(SCREENS)('types %s of class %i in step with its own recording', async (chapter, role) => {
    const { sources, shown, blip } = await heard(chapter, role);
    const { lines, read } = pageOf(chapter, role);
    const text = lines.join('\n');
    expect(read).toBe(`${chapter}-${factionKey(role)}`);
    expect(sources).toHaveLength(1);
    for (const [to, , end] of CUES[read]) {
      frames(end + 0.05 - clock.now());
      expect(shown()).toBe(text.slice(0, to).trimEnd());
    }
    expect(shown()).toBe(text);
    expect(blip).not.toHaveBeenCalled();
  });

  it('is the narrator’s, but for the mentor’s own welcome', () => {
    for (const role of FACTIONS) {
      const voice = (chapter: Chapter) => voiceOf(pageOf(chapter, role).read);
      expect([voice('home'), voice('game')]).toEqual(['prologue', 'prologue']);
      // The folder of his briefings' lines.
      expect(voice('welcome')).toBe(voiceOf(spokenBy(factionKey(role), 'attack')));
    }
  });

  it('is cut by every way out: on, a press, skip, and the scene gone', async () => {
    const click = (o: ReturnType<typeof open>, way: string) =>
      o.stage.actions.querySelector<HTMLButtonElement>(`[data-${way}]`)!.click();
    const ways: ((o: ReturnType<typeof open>) => void)[] = [
      o => click(o, 'go'),
      o => o.stage.next!(),
      o => o.stage.destroy(),
    ];
    for (const chapter of CHAPTERS) {
      const skips = chapter == 'welcome' ? [] : [(o: ReturnType<typeof open>) => click(o, 'skip')];
      for (const way of [...ways, ...skips]) {
        const o = await heard(chapter, FACTIONS[0]);
        frames(1);
        expect(o.sources[0].stopped).toBe(false);
        way(o);
        expect(o.sources[0].stopped).toBe(true);
        expect(o.narrator.speaking()).toBe(false);
      }
    }
  });

  it('never starts once the screen is left before its recording came', async () => {
    const o = open('home');
    o.stage.actions.querySelector<HTMLButtonElement>('[data-go]')!.click();
    await flush();
    expect(o.sources).toEqual([]);
  });

  it('asks for the next screen’s recording ahead, through the arena’s', () => {
    for (const role of FACTIONS) {
      const asked = (screen: (o: ReturnType<typeof stand>) => void) => {
        const o = stand('intro');
        const load = vi.spyOn(o.narrator, 'load');
        screen(o);
        return load.mock.calls.flat();
      };
      const chapter = (at: Chapter) =>
        asked(o => chapterScreen(o.stage, at, role, o.narrator, () => {}));
      const key = factionKey(role);
      expect(chapter('home')).toContain(`game-${key}`);
      expect(chapter('game')).toContain(`intro-${key}`);
      expect(asked(o => introScreen(o.stage, role, () => {}, o.narrator))).toContain(
        `welcome-${key}`,
      );
    }
  });

  it.each([
    ['muted', { level: 0 }],
    ['missing', { missing: () => true }],
    ['blocked', { state: 'suspended' }],
  ])('types by itself when the sound is %s', async (_, how) => {
    for (const chapter of CHAPTERS) {
      const { sources, shown } = await heard(chapter, FACTIONS[0], how);
      frames(60);
      await flush();
      frames(60);
      expect(sources).toEqual([]);
      expect(shown()).toBe(pageOf(chapter, FACTIONS[0]).lines.join('\n'));
    }
  });
});
