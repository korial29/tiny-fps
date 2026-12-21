import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { decode } from '../art';
import { PAINTED_OURS, PAINTED_THEIRS } from './recolour';
import { STORY_KEYS } from './story/keys';
import { STORY_NAMES, loadStory, prefetchStory } from './story/load';

describe("the conquest's story pictures", () => {
  it('come one a chunk, every shipped picture (the user, 2026-12-20)', () => {
    expect(STORY_NAMES).toEqual([
      'intro-terran',
      'intro-hyoko',
      'intro-krigare',
      'advisor-terran',
      'advisor-hyoko',
      'advisor-krigare',
      'briefing-assault',
      'briefing-frontier',
      'briefing-defence',
      'briefing-uprising',
      'briefing-raid',
      'conquest-lost',
      'the-palace',
      'victory-terran',
      'victory-hyoko',
      'victory-krigare',
    ]);
  });

  it('load each picture once, a prefetch included', async () => {
    prefetchStory('briefing-raid');
    expect(await loadStory('briefing-raid')).toBe(await loadStory('briefing-raid'));
  });

  it('keep 8:3, the intros, batch 2 and the advisors redrawn at 960 x 360 (the user, 2026-12-19, 2026-12-20)', async () => {
    for (const name of STORY_NAMES) {
      const [w, h] = (await loadStory(name)).size;
      expect(w * 3).toBe(h * 8);
    }
    for (const name of [
      'intro-terran',
      'intro-hyoko',
      'intro-krigare',
      'advisor-terran',
      'advisor-hyoko',
      'advisor-krigare',
      'conquest-lost',
      'the-palace',
      'briefing-uprising',
      'briefing-assault',
      'briefing-frontier',
      'briefing-defence',
      'briefing-raid',
      'victory-terran',
      'victory-hyoko',
      'victory-krigare',
    ] as const) {
      expect((await loadStory(name)).size).toEqual([960, 360]);
    }
  });

  it.each(STORY_NAMES)('%s fills its size, every pixel in its palette', async name => {
    const art = await loadStory(name);
    expect(art.STORY_KEYS).toBe(STORY_KEYS);
    const [w, h] = art.size;
    const [palette, pixels] = art.pick;
    expect(palette).toMatch(/^([0-9a-f]{6})+$/);
    expect(pixels).toHaveLength(w * h);
    for (const ch of new Set(pixels)) {
      expect(STORY_KEYS.indexOf(ch)).toBeGreaterThanOrEqual(0);
      expect(STORY_KEYS.indexOf(ch)).toBeLessThan(palette.length / 6);
    }
    const data = decode(art.pick, STORY_KEYS);
    expect(data).toHaveLength(w * h * 4);
    const last = STORY_KEYS.indexOf(pixels[pixels.length - 1]) * 6;
    const hex = [...data.slice(-4, -1)].map(n => n.toString(16).padStart(2, '0')).join('');
    expect(hex).toBe(palette.slice(last, last + 6));
  });

  it('pin the Terran advisor with both forearms on the table, hands joined (the user, 2026-12-21)', async () => {
    const [palette, pixels] = (await loadStory('advisor-terran')).pick;
    expect(palette.length / 6).toBe(88);
    const hash = createHash('sha256').update(palette).update(pixels).digest('hex');
    expect(hash).toBe('116035032d8aa7bbef87bb3551e46a28a127b5a61e33167588987fe657a13c40');
  });

  it('pin the Hyoko advisor with her hand flat on the scroll and a larger head (the user, 2026-12-21)', async () => {
    const [palette, pixels] = (await loadStory('advisor-hyoko')).pick;
    expect(palette.length / 6).toBe(88);
    const hash = createHash('sha256').update(palette).update(pixels).digest('hex');
    expect(hash).toBe('48eb9e983d27a8c26bfda2fd90818b84af44b509c292c3840f5efba167732a7f');
  });

  it('give each faction its own advisor', async () => {
    const all = await Promise.all(
      (['advisor-terran', 'advisor-hyoko', 'advisor-krigare'] as const).map(
        async n => (await loadStory(n)).pick[1],
      ),
    );
    expect(new Set(all).size).toBe(3);
  });

  it.each([
    ['assault', true],
    ['frontier', false],
    ['defence', true],
    ['uprising', false],
    ['raid', false],
  ] as const)(
    'paint the %s scene’s banners in the colours the game swaps',
    async (scene, rival) => {
      const [palette] = (await loadStory(`briefing-${scene}`)).pick;
      const colours = palette.match(/.{6}/g)!;
      expect(colours).toContain(PAINTED_OURS[2]);
      expect(colours.some(c => PAINTED_THEIRS.includes(c))).toBe(rival);
    },
  );
});
