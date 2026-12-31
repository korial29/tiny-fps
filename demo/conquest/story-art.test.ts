import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { decode } from '../art';
import { ROLE } from '../../src/shared/kit';
import { PAINTED_OURS, PAINTED_THEIRS, recolour } from './recolour';
import { STORY_KEYS } from './story/keys';
import { STORY_NAMES, briefingArt, loadStory, prefetchStory } from './story/load';

describe("the conquest's story pictures", () => {
  it('come one a chunk, every shipped picture (the user, 2026-12-20)', () => {
    expect(STORY_NAMES).toEqual([
      'intro-terran',
      'intro-hyoko',
      'intro-krigare',
      'exile-terran',
      'exile-hyoko',
      'exile-krigare',
      'home-terran',
      'home-hyoko',
      'home-krigare',
      'dictator-game',
      'welcome-terran',
      'welcome-hyoko',
      'welcome-krigare',
      'advisor-terran',
      'advisor-hyoko',
      'advisor-krigare',
      'briefing-assault',
      'briefing-assault-krigare',
      'briefing-assault-hyoko',
      'briefing-frontier',
      'briefing-frontier-krigare',
      'briefing-frontier-hyoko',
      'briefing-defence',
      'briefing-defence-krigare',
      'briefing-defence-hyoko',
      'briefing-uprising',
      'briefing-raid',
      'briefing-raid-krigare',
      'briefing-raid-hyoko',
      'briefing-infiltration',
      'briefing-infiltration-krigare',
      'briefing-infiltration-hyoko',
      'briefing-landing',
      'briefing-landing-krigare',
      'briefing-landing-hyoko',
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
      'exile-terran',
      'exile-hyoko',
      'exile-krigare',
      'home-terran',
      'dictator-game',
      'welcome-terran',
      'welcome-hyoko',
      'welcome-krigare',
      'advisor-terran',
      'advisor-hyoko',
      'advisor-krigare',
      'conquest-lost',
      'the-palace',
      'briefing-uprising',
      'briefing-assault',
      'briefing-assault-krigare',
      'briefing-assault-hyoko',
      'briefing-defence',
      'briefing-defence-krigare',
      'briefing-defence-hyoko',
      'briefing-raid',
      'briefing-raid-krigare',
      'briefing-raid-hyoko',
      'briefing-infiltration',
      'briefing-infiltration-krigare',
      'briefing-infiltration-hyoko',
      'briefing-landing',
      'briefing-landing-krigare',
      'briefing-landing-hyoko',
      'victory-terran',
      'victory-hyoko',
      'victory-krigare',
    ] as const) {
      expect((await loadStory(name)).size).toEqual([960, 360]);
    }
    // The user's own pictures, at their own size: halved, they looked blurred (the user, 2026-12-24).
    expect((await loadStory('home-hyoko')).size).toEqual([1920, 720]);
    expect((await loadStory('home-krigare')).size).toEqual([1920, 720]);
    // Its figures are 640 wide and its sky 960: the size both fall whole on.
    for (const own of ['', '-krigare', '-hyoko'] as const) {
      expect((await loadStory(`briefing-frontier${own}`)).size).toEqual([1920, 720]);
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

  it('pin the Terran intro the user made (the user, 2026-12-24, redone 2026-12-28)', async () => {
    const [palette, pixels] = (await loadStory('intro-terran')).pick;
    expect(palette.length / 6).toBe(90);
    const hash = createHash('sha256').update(palette).update(pixels).digest('hex');
    expect(hash).toBe('012abd744b94979c109e2f89a431027597dd27cb3cf842766cc1c8f9ea9fd8f0');
  });

  it('pin the Hyoko intro the user made (the user, 2026-12-24, redone 2026-12-28)', async () => {
    const [palette, pixels] = (await loadStory('intro-hyoko')).pick;
    expect(palette.length / 6).toBe(90);
    const hash = createHash('sha256').update(palette).update(pixels).digest('hex');
    expect(hash).toBe('aea69848ac8f07d9575689bd78cb34c9e4368ec9a6eca2131aacf6c4a5d05326');
  });

  it('pin the Krigare intro the user made (the user, 2026-12-24, redone 2026-12-28)', async () => {
    const [palette, pixels] = (await loadStory('intro-krigare')).pick;
    expect(palette.length / 6).toBe(90);
    const hash = createHash('sha256').update(palette).update(pixels).digest('hex');
    expect(hash).toBe('87572d96c32402fb6077c8c49bcc246bf06906d582a0864e47da8001b64cc816');
  });

  it('pin the raid the user made, on its own 960 x 360 grid (the user, 2026-12-24)', async () => {
    const [palette, pixels] = (await loadStory('briefing-raid')).pick;
    expect(palette.length / 6).toBe(90);
    const hash = createHash('sha256').update(palette).update(pixels).digest('hex');
    expect(hash).toBe('68b40cad2906ece4698592c817037c6fa38e3b710dfde91bd852561a262a2281');
  });

  it('pin the assault the user made, on its own 960 x 360 grid (the user, 2026-12-24)', async () => {
    const [palette, pixels] = (await loadStory('briefing-assault')).pick;
    expect(palette.length / 6).toBe(90);
    const hash = createHash('sha256').update(palette).update(pixels).digest('hex');
    expect(hash).toBe('412e7f2947f6d12c88f6d15a0b63774f5107219f69e581793e4b06b0f5a02889');
  });

  it('pin the defence the user made, on its own 960 x 360 grid (the user, 2026-12-24)', async () => {
    const [palette, pixels] = (await loadStory('briefing-defence')).pick;
    expect(palette.length / 6).toBe(90);
    const hash = createHash('sha256').update(palette).update(pixels).digest('hex');
    expect(hash).toBe('190379e91867101fb272ac5e315fd2795474ecd116a304725d31f836634e29cd');
  });

  it('pin the frontier the user made, on its own two grids (the user, 2026-12-24)', async () => {
    const [palette, pixels] = (await loadStory('briefing-frontier')).pick;
    expect(palette.length / 6).toBe(90);
    const hash = createHash('sha256').update(palette).update(pixels).digest('hex');
    expect(hash).toBe('a9ef5cb330a9b17c3e57a506da183fc2d514199c7ca9c58e7fc49af4fb16b59d');
  });

  it('pin the Terran advisor the user made (the user, 2026-12-24)', async () => {
    const [palette, pixels] = (await loadStory('advisor-terran')).pick;
    expect(palette.length / 6).toBe(90);
    const hash = createHash('sha256').update(palette).update(pixels).digest('hex');
    expect(hash).toBe('cb8f23e52e92fdd2de97e0d7d286104bce82e9a46be96345d127cd86fada8c47');
  });

  it('pin the Hyoko advisor the user made (the user, 2026-12-24)', async () => {
    const [palette, pixels] = (await loadStory('advisor-hyoko')).pick;
    expect(palette.length / 6).toBe(90);
    const hash = createHash('sha256').update(palette).update(pixels).digest('hex');
    expect(hash).toBe('081b6bcf8c09e52dea2f9587373f8f5f33b9d07f65dfebcddddfba656dd69732');
  });

  it('pin the Krigare advisor the user made (the user, 2026-12-24)', async () => {
    const [palette, pixels] = (await loadStory('advisor-krigare')).pick;
    expect(palette.length / 6).toBe(90);
    const hash = createHash('sha256').update(palette).update(pixels).digest('hex');
    expect(hash).toBe('85a9164900e2c894930526f15e907c58e2e3604042e10ed33dae4af294198643');
  });

  it('pin the palace opening the user made (the user, 2026-12-24)', async () => {
    const [palette, pixels] = (await loadStory('the-palace')).pick;
    expect(palette.length / 6).toBe(90);
    const hash = createHash('sha256').update(palette).update(pixels).digest('hex');
    expect(hash).toBe('8c37245ecf0a65f9bdad50acb32d76f20cab976064f4e95e5c0473a4efe16704');
  });

  it('pin the lost conquest the user made (the user, 2026-12-24)', async () => {
    const [palette, pixels] = (await loadStory('conquest-lost')).pick;
    expect(palette.length / 6).toBe(90);
    const hash = createHash('sha256').update(palette).update(pixels).digest('hex');
    expect(hash).toBe('21716e164968cebfbbb82d53340fbb9bd661474ddc3802dacd6f914ab7c3338f');
  });

  it('pin the Terran victory the user made (the user, 2026-12-24)', async () => {
    const [palette, pixels] = (await loadStory('victory-terran')).pick;
    expect(palette.length / 6).toBe(90);
    const hash = createHash('sha256').update(palette).update(pixels).digest('hex');
    expect(hash).toBe('e445e019a811572805b4f0aae643c6c53d61d802936114413962be6a6e267cae');
  });

  it('pin the Krigare victory the user made (the user, 2026-12-24)', async () => {
    const [palette, pixels] = (await loadStory('victory-krigare')).pick;
    expect(palette.length / 6).toBe(90);
    const hash = createHash('sha256').update(palette).update(pixels).digest('hex');
    expect(hash).toBe('b10e32c694093c082551038ea57aca3ee37ec93a56d0696e59ba614dc83fb72b');
  });

  it('pin the Hyoko victory the user made (the user, 2026-12-24)', async () => {
    const [palette, pixels] = (await loadStory('victory-hyoko')).pick;
    expect(palette.length / 6).toBe(90);
    const hash = createHash('sha256').update(palette).update(pixels).digest('hex');
    expect(hash).toBe('8ae1ecfc5bec20eee94bb470cc42d9bcc836be08c63581d38569a4aea8df0e29');
  });

  it('pin the uprising the user made (the user, 2026-12-24)', async () => {
    const [palette, pixels] = (await loadStory('briefing-uprising')).pick;
    expect(palette.length / 6).toBe(90);
    const hash = createHash('sha256').update(palette).update(pixels).digest('hex');
    expect(hash).toBe('32eb3e5755bf8eba37c9ad2f4f16be8188db44a6ec6459873e3d0b593d96d3e3');
  });

  it('show a faction its own fighters where the scene has them, else the shared picture (the user, 2026-12-25)', () => {
    for (const scene of [
      'assault',
      'defence',
      'frontier',
      'raid',
      'infiltration',
      'landing',
    ] as const) {
      expect(briefingArt(scene, 'krigare')).toBe(`briefing-${scene}-krigare`);
      expect(briefingArt(scene, 'hyoko')).toBe(`briefing-${scene}-hyoko`);
      expect(briefingArt(scene, 'terran')).toBe(`briefing-${scene}`);
    }
    // None of our soldiers is in the uprising.
    for (const faction of ['terran', 'krigare', 'hyoko']) {
      expect(briefingArt('uprising', faction)).toBe('briefing-uprising');
    }
  });

  it('pin the Terrans’ night as the user approved it (the user, 2026-12-28)', async () => {
    const { pick } = await loadStory('briefing-infiltration');
    const hash = createHash('sha256').update(decode(pick, STORY_KEYS)).digest('hex');
    expect(hash).toBe('8b421ae3f93d775f01cf0d06e1a3a712e24b44da55751713086da591355bca4d');
  });

  it('share the infiltration’s night between the factions, the fighter behind the rock apart', async () => {
    const names = ['', '-krigare', '-hyoko'] as const;
    const all = await Promise.all(names.map(n => loadStory(`briefing-infiltration${n}`)));
    const [w] = all[0].size;
    for (const { pick } of all.slice(1)) {
      expect(pick[0]).toBe(all[0].pick[0]);
      let own = 0;
      for (let i = 0; i < pick[1].length; i++) {
        if (pick[1][i] != all[0].pick[1][i]) {
          own++;
          // Left of the searchlight's pool.
          expect(i % w).toBeLessThan(320);
        }
      }
      expect(own).toBeGreaterThan(8000);
    }
    // The fort is the rival's, none of it ours, whoever plays.
    const colours = all[0].pick[0].match(/.{6}/g)!;
    expect(colours.filter(c => PAINTED_THEIRS.includes(c)).length).toBeGreaterThan(3);
    expect(colours.some(c => PAINTED_OURS.includes(c))).toBe(false);
  });

  // Where nothing of ours reaches, and where our colours may be: our flag alone.
  it.each([
    ['assault', [645, 0, 960, 360], [0, 0, 146, 360]],
    ['defence', [0, 296, 960, 360], [284, 70, 412, 166]],
    ['raid', [0, 230, 960, 360], [836, 0, 912, 56]],
    ['frontier', [300, 0, 960, 360], [64, 125, 142, 190]],
  ] as const)(
    'keep the scenery of the %s round a faction’s fighters, and recolour none of them',
    async (scene, still, flag) => {
      const was = decode((await loadStory(`briefing-${scene}`)).pick, STORY_KEYS);
      for (const [faction, role, rival] of [
        ['krigare', ROLE.HUNTER, ROLE.NINJA],
        ['hyoko', ROLE.NINJA, ROLE.HUNTER],
      ] as const) {
        const { pick, size } = await loadStory(`briefing-${scene}-${faction}`);
        const own = decode(pick, STORY_KEYS);
        const worn = decode(recolour(pick, role, rival), STORY_KEYS);
        const hex = (d: Uint8ClampedArray, i: number) =>
          [d[i], d[i + 1], d[i + 2]].map(v => v.toString(16).padStart(2, '0')).join('');
        const k = size[0] / 960;
        let moved = 0;
        let strays = 0;
        let swapped = 0;
        for (let i = 0; i < own.length; i += 4) {
          const [x, y] = [((i / 4) % size[0]) / k, Math.floor(i / 4 / size[0]) / k];
          const inside = ([a, b, c, d]: readonly [number, number, number, number]) =>
            x >= a && x < c && y >= b && y < d;
          // A few rare tones apart, the same picture.
          if (inside(still)) {
            moved +=
              Math.max(...[0, 1, 2].map(c => Math.abs(was[i + c] - own[i + c]))) > 32 ? 1 : 0;
          }
          strays += !inside(flag) && PAINTED_OURS.includes(hex(own, i)) ? 1 : 0;
          swapped += hex(own, i) == hex(worn, i) ? 0 : 1;
        }
        // A glint or two on a crate, whose colour gave way to a fighter's in the 90.
        expect(moved).toBeLessThan(20);
        expect(strays).toBe(0);
        expect(swapped).toBeGreaterThan(2000);
      }
    },
  );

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
