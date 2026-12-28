// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { CAPITAL, FACTIONS, TERRITORIES } from '../../../src/client/conquest/data';
import { createStage } from '../cinema/stage';
import { chapterScreen, pageOf } from './screens';
import type { Chapter } from './screens';

const CHAPTERS: readonly Chapter[] = ['home', 'game', 'welcome'];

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
    HTMLCanvasElement.prototype.getContext = (() => null) as never;
    for (const chapter of CHAPTERS) {
      const stage = createStage(document.body, {
        caption: '',
        scene: 'intro',
        held: () => false,
        blip: () => {},
      });
      const [onward, skip] = [vi.fn(), vi.fn()];
      chapterScreen(stage, chapter, FACTIONS[0], onward, chapter == 'welcome' ? undefined : skip);
      stage.actions.querySelector<HTMLButtonElement>('[data-go]')!.click();
      stage.next!();
      expect(onward).toHaveBeenCalledTimes(2);
      stage.actions.querySelector<HTMLButtonElement>('[data-skip]')?.click();
      expect(skip).toHaveBeenCalledTimes(chapter == 'welcome' ? 0 : 1);
      stage.destroy();
    }
  });
});
