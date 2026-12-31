// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BODY } from '../../shared/types';
import { ROLE } from '../../shared/kit';
import { ARM } from '../../shared/protocol/arm';
import { GLYPHS as SHAPES } from './glyphs/data';
import { GUN_MAG, RIFLE_CLIP } from '../../shared/constants/guns';
import { HP_MAX, SUPER_ARMOR, XENO_HP } from '../../shared/constants/health';
import { HUD_CSS } from './css';
import { createHud } from './create';
import type { Hud } from './types';
import { GLYPHS } from './vitals';

describe('the vitals on the HUD', () => {
  let screen: HTMLElement;
  let hud: Hud;
  beforeEach(() => {
    vi.useFakeTimers();
    screen = document.createElement('div');
    hud = createHud(screen);
  });
  afterEach(() => vi.useRealTimers());
  const pips = () =>
    [...screen.querySelectorAll('li:not(.a)')].map(li => !li.classList.contains('e'));
  const ammo = () => screen.querySelector<HTMLElement>('dl')!;
  const count = () => screen.querySelector<HTMLElement>('data')!;

  // 2026-12-24: the first layout of these glyphs, some 60 to 90 ms, was the tactics' first Tab's.
  it('lays every glyph of the counter out as it is made, unseen, and leaves it hidden and empty', () => {
    const laid: [string, boolean, string][] = [];
    const rect = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockImplementation(function (this: HTMLElement) {
        laid.push([this.textContent ?? '', !!this.hidden, this.style.visibility]);
        return {} as DOMRect;
      });
    hud = createHud((screen = document.createElement('div')));
    rect.mockRestore();
    const [text, hidden, visibility] = laid.find(([t]) => t.includes(GLYPHS))!;
    expect([hidden, visibility]).toEqual([false, 'hidden']);
    expect([ammo().hidden, ammo().style.visibility, count().textContent]).toEqual([true, '', '']);
    // Every weapon's counts, whole and spent: no glyph out of ASCII that was not laid out.
    hud.vitals(HP_MAX, 40, false, false, -1, false, 7);
    hud.vitals(HP_MAX, 40, false, false, -1, false, RIFLE_CLIP, false, RIFLE_CLIP + 30, true, 2);
    for (const c of ammo().textContent!.replace(/[\x00-\x7f]/g, '')) {
      expect(text).toContain(c);
    }
  });

  it('pulses the count and clicks dry once per shot when the magazine is low', () => {
    const low = Math.floor(GUN_MAG / 4);
    hud.vitals(HP_MAX, 40, false, false, -1, false, low + 1);
    expect(ammo().classList.contains('z')).toBe(false);
    expect(hud.dry?.()).toBe(false);
    hud.vitals(HP_MAX, 39, false, false, -1, false, low);
    expect(ammo().classList.contains('z')).toBe(true);
    expect(hud.dry?.()).toBe(true);
    expect(hud.dry?.()).toBe(false);
    // A reload fills it again: no cue, no pulse.
    hud.vitals(HP_MAX, 39, false, false, -1, false, GUN_MAG);
    expect(ammo().classList.contains('z')).toBe(false);
    expect(hud.dry?.()).toBe(false);
    // The last round clicks too, and an empty magazine shows its own red instead of the pulse.
    hud.vitals(HP_MAX, 1, false, false, -1, false, 1);
    hud.dry?.();
    hud.vitals(HP_MAX, 0, false, false, -1, false, 0);
    expect(hud.dry?.()).toBe(true);
    expect(ammo().classList.contains('z')).toBe(false);
  });

  it('shows the health as HP_MAX pips, the empty ones outlined', () => {
    expect(pips()).toHaveLength(HP_MAX);
    hud.vitals(HP_MAX, -1);
    expect(pips()).toEqual(Array(HP_MAX).fill(true));
    hud.vitals(3, -1);
    expect(pips()).toEqual(pips().map((_, i) => i < 3));
    hud.vitals(0, -1);
    expect(pips()).toEqual(Array(HP_MAX).fill(false));
  });

  it('shows as many pips as the class has health, the xeno’s XENO_HP, before the armour’s', () => {
    hud.life(XENO_HP);
    expect(pips()).toHaveLength(XENO_HP);
    hud.vitals(10, -1);
    expect(pips()).toEqual(pips().map((_, i) => i < 10));
    expect(screen.querySelector('ul')!.lastElementChild!.classList.contains('a')).toBe(true);
    hud.life(HP_MAX);
    expect(pips()).toHaveLength(HP_MAX);
  });

  it('shows the armour as gold pips after the health, up to SUPER_ARMOR, the empty ones hidden', () => {
    const plates = () =>
      [...screen.querySelectorAll('li.a')].map(li => !li.classList.contains('e'));
    expect(plates()).toHaveLength(SUPER_ARMOR);
    hud.vitals(HP_MAX, -1);
    expect(plates()).toEqual(Array(SUPER_ARMOR).fill(false));
    hud.vitals(HP_MAX, -1, false, false, -1, false, undefined, false, -1, false, 0, 2);
    expect(plates()).toEqual([true, true, ...Array(SUPER_ARMOR - 2).fill(false)]);
    hud.vitals(HP_MAX, -1, false, false, -1, false, undefined, false, -1, false, 0, SUPER_ARMOR);
    expect(plates()).toEqual(Array(SUPER_ARMOR).fill(true));
    expect(pips()).toEqual(Array(HP_MAX).fill(true));
  });

  it('turns the pips red on the last one', () => {
    const ul = screen.querySelector('ul')!;
    hud.vitals(2, -1);
    expect(ul.classList.contains('low')).toBe(false);
    hud.vitals(1, -1);
    expect(ul.classList.contains('low')).toBe(true);
    hud.vitals(4, -1);
    expect(ul.classList.contains('low')).toBe(false);
  });

  it('shows the ammo counter, with the gun glyph, only while holding the gun', () => {
    expect(ammo().hidden).toBe(true);
    hud.vitals(5, 60);
    expect(ammo().hidden).toBe(false);
    expect(count().textContent).toBe('60');
    expect(ammo().querySelector('svg')).not.toBeNull();
    hud.vitals(5, 41);
    expect(count().textContent).toBe('41');
    hud.vitals(5, -1);
    expect(ammo().hidden).toBe(true);
  });

  it('draws the rest as magazines, an open one for a part, over its count', () => {
    const rest = () => screen.querySelector('dl span')!.textContent;
    hud.vitals(5, 12 + 2 * GUN_MAG + 3, false, false, -1, false, 12);
    expect([count().textContent, rest()]).toEqual(['12', '▮▮▯\n33']);
    hud.vitals(5, 12 + GUN_MAG, false, false, -1, false, 12);
    expect(rest()).toBe(`▮\n${GUN_MAG}`);
    hud.vitals(5, 12, false, false, -1, false, 12);
    expect(rest()).toBe('\n0');
    // The laser rifle counts in its own power cells.
    hud.vitals(5, -1, false, false, -1, false, 50, false, 50 + RIFLE_CLIP + 30, true);
    expect(rest()).toBe(`▮▯\n${RIFLE_CLIP + 30}  ○○○`);
    // With the grenades left in its launcher as dots, hollow once spent.
    hud.vitals(5, -1, false, false, -1, false, 50, false, 50 + RIFLE_CLIP + 30, true, 2);
    expect(rest()).toBe(`▮▯\n${RIFLE_CLIP + 30}  ●●○`);
    // Not the crosshair's dot, nor anything else, over the big count.
    expect(screen.querySelector('dl i')).toBeNull();
  });

  it('marks an empty gun, and reads 0', () => {
    hud.vitals(5, 0);
    expect(ammo().hidden).toBe(false);
    expect(count().textContent).toBe('0');
    expect(ammo().classList.contains('e')).toBe(true);
    hud.vitals(5, 3);
    expect(ammo().classList.contains('e')).toBe(false);
  });

  describe('the weapon in hand', () => {
    const glyphs = () => [...ammo().querySelectorAll('svg')];
    const slots = () => screen.querySelector<HTMLElement>('dl small')!;
    const shown = () =>
      [...slots().querySelectorAll<HTMLElement>('kbd')]
        .filter(k => !k.hidden)
        .map(k => k.textContent);
    const lit = () =>
      [...slots().children].filter(k => k.classList.contains('a')).map(k => k.textContent);

    it('has a gun glyph, a sabre glyph, the Hunter’s, the flak shotgun’s, the rocket launcher’s and the crossbow’s, in the same place', () => {
      expect(glyphs()).toHaveLength(6);
      expect(ammo().querySelector('data')).not.toBeNull();
    });

    it('shows the sabre in hand with no counter, and the gun with it', () => {
      hud.vitals(5, 30, true, true);
      expect(ammo().hidden).toBe(false);
      expect(ammo().classList.contains('k')).toBe(true);
      hud.vitals(5, 30, true, false);
      expect(ammo().classList.contains('k')).toBe(false);
      expect(count().textContent).toBe('30');
    });

    it('draws the katana for the ninja alone (the user, 2026-12-31)', () => {
      const shape = () => ammo().querySelector('svg+svg path')!.getAttribute('d');
      hud.vitals(5, 30, true, true);
      expect(shape()).toBe(SHAPES[ARM.SABRE][1]);
      screen.querySelectorAll<HTMLElement>('[aria-label="Class"] [role=radio]')[ROLE.NINJA].click();
      hud.vitals(5, 30, true, true);
      expect(shape()).toBe(SHAPES[ARM.KATANA][1]);
    });

    it('shows the sabre alone whatever `wield` says: it is all there is', () => {
      hud.vitals(5, -1, true, false);
      expect(ammo().hidden).toBe(false);
      expect(ammo().classList.contains('k')).toBe(true);
      hud.vitals(5, -1, true, true);
      expect(ammo().classList.contains('k')).toBe(true);
    });

    it('hides the whole block with neither, and for the gun alone as before', () => {
      hud.vitals(5, -1, false, false);
      expect(ammo().hidden).toBe(true);
      hud.vitals(5, 12, false, false);
      expect(ammo().hidden).toBe(false);
      expect(ammo().classList.contains('k')).toBe(false);
    });

    it('does not mark the sabre in hand as an empty gun', () => {
      hud.vitals(5, 0, true, true);
      expect(ammo().classList.contains('e')).toBe(false);
      hud.vitals(5, 0, true, false);
      expect(ammo().classList.contains('e')).toBe(true);
    });

    it('lists carried weapons alongside fists and highlights the choice', () => {
      hud.vitals(5, 30, false, false);
      expect(shown()).toEqual(['1 fists', '3 gun']);
      hud.vitals(5, -1, true, true);
      expect(shown()).toEqual(['1 fists', '2 sabre']);
      hud.vitals(5, 30, true, false);
      expect(slots().hidden).toBe(false);
      expect(shown()).toEqual(['1 fists', '2 sabre', '3 gun']);
      expect(lit()).toEqual(['3 gun']);
      hud.vitals(5, 30, true, true);
      expect(lit()).toEqual(['2 sabre']);
      hud.vitals(5, 30, true, false, -1, false, 6, false, -1, false, 0, 0, true);
      expect(lit()).toEqual(['1 fists']);
      expect(ammo().classList.contains('b')).toBe(true);
    });

    it('labels the Hunter weapon slots by their loadout', () => {
      const vitals = () =>
        hud.vitals(5, 30, true, false, 7, false, 6, false, 30, false, 0, 0, false, false, 44);
      vitals();
      expect(shown()).toEqual(['1 fists', '2 sabre', '3 gun', '4 rifle', '5 rail']);
      hud.wear(BODY.MALE, { role: ROLE.HUNTER });
      vitals();
      // Five slots, his pistol on 2, the disc on 5, and no fists (the user, 2026-11-26).
      expect(shown()).toEqual(['1 blades', '2 pistol', '4 cannon', '5 disc', '6 harpoon']);
      // The harpoon in hand lights slot 6, the blades slot 1, the pistol slot 2.
      expect(lit()).toEqual(['6 harpoon']);
      hud.vitals(5, 30, true, true, 7, false, 6, false, 30);
      expect(lit()).toEqual(['1 blades']);
      hud.vitals(5, 44, true, false, 7, false, 9, false, 30, false, 0, 0, false, true, 30);
      expect(shown()).toEqual(['1 blades', '2 pistol', '4 cannon', '5 disc', '6 harpoon']);
      expect(lit()).toEqual(['2 pistol']);
      // His pistol counts as the marine's gun: its shots, and the gun's glyph, not his own.
      expect(count().textContent).toBe('9');
      expect(ammo().classList.contains('h')).toBe(false);
    });

    it('shows the Hunter only the weapons he has found (the user, 2026-11-26)', () => {
      hud.wear(BODY.MALE, { role: ROLE.HUNTER });
      // As he spawns: his blades alone.
      hud.vitals(5, -1, true, true);
      expect(shown()).toEqual(['1 blades']);
      // The cannon found, then the disc.
      hud.vitals(5, -1, true, true, 0);
      expect(shown()).toEqual(['1 blades', '4 cannon']);
      hud.vitals(5, -1, true, true, 0, false, 0, false, 0);
      expect(shown()).toEqual(['1 blades', '4 cannon', '5 disc']);
      // The pistol alone, out of hand and then in hand with no harpoon behind it.
      hud.vitals(5, -1, true, true, -1, false, 0, false, -1, false, 0, 0, false, false, 44);
      expect(shown()).toEqual(['1 blades', '2 pistol']);
      hud.vitals(5, 44, true, false, -1, false, 9, false, -1, false, 0, 0, false, true, -1);
      expect(shown()).toEqual(['1 blades', '2 pistol']);
      // The harpoon alone.
      hud.vitals(5, 4, true, false);
      expect(shown()).toEqual(['1 blades', '6 harpoon']);
    });

    it('shows the Hunter’s own glyph of the weapon in hand, and none of his on a marine', () => {
      const glyph = () => [0, 1, 2, 3, 4].filter(i => ammo().classList.contains(`h${i}`));
      hud.vitals(5, 30, true, true, 7, false, 6);
      expect([ammo().classList.contains('h'), glyph()]).toEqual([false, []]);
      hud.wear(BODY.MALE, { role: ROLE.HUNTER });
      // The blades, the harpoon, the cannon and the disc, in his slots' order (the user, 2026-11-24).
      for (const [args, i] of [
        [[5, 30, true, true, 0, false, 6], 0],
        [[5, 30, true, false, 0, false, 6], 1],
        [[5, 30, true, false, 0, true, 6], 2],
        [[5, 30, true, false, 0, false, 6, false, 0, true], 3],
      ] as const) {
        hud.vitals(...(args as unknown as Parameters<typeof hud.vitals>));
        expect([ammo().classList.contains('h'), glyph()]).toEqual([true, [i]]);
      }
      expect(ammo().querySelectorAll('svg.h path')).toHaveLength(5);
    });

    it('counts the Hunter’s wrist laser in rounds and rockets, not in shells, under his key 3', () => {
      hud.wear(BODY.MALE, { role: ROLE.HUNTER });
      const laser = (left: number) =>
        hud.vitals(
          ...([5, -1, true, false, -1, false, left, false, -1, false, 2, 0] as const),
          ...([false, false, -1, left, true] as const),
        );
      laser(87);
      expect(ammo().querySelector('data')!.textContent).toBe('87');
      expect(ammo().querySelector('span')!.textContent).toBe('●●○\nrockets');
      expect(['h4', 's', 'e'].map(c => ammo().classList.contains(c))).toEqual([true, false, false]);
      expect(ammo().querySelector('kbd.a')!.textContent).toBe('3 laser');
      laser(0);
      expect(ammo().classList.contains('e')).toBe(true);
      // Under the rank of its rockets it shows none (the user, 2026-12-30).
      hud.magazines([1, 15, 20, 0]);
      laser(86);
      expect(ammo().querySelector('data')!.textContent).toBe('86');
      expect(ammo().querySelector('span')!.textContent).toBe('');
    });

    it('counts nothing for the Hunter’s shoulder cannon, which spends nothing and is never empty', () => {
      hud.wear(BODY.MALE, { role: ROLE.HUNTER });
      hud.vitals(5, 12, true, false, 0, true, 0);
      expect(lit()).toEqual(['4 cannon']);
      expect(count().textContent).toBe('∞');
      expect(ammo().classList.contains('e')).toBe(false);
    });

    it('shows the rail gun’s lightning left in violet with the gun glyph, and its slot 5 when it is carried', () => {
      hud.vitals(5, -1, false, false, 7, true);
      expect([
        ammo().hidden,
        ammo().classList.contains('r'),
        ammo().classList.contains('k'),
      ]).toEqual([false, true, false]);
      expect(count().textContent).toBe('7');
      expect(shown()).toEqual(['1 fists', '5 rail']);
      hud.vitals(5, 30, true, false, 0, true);
      expect(shown()).toEqual(['1 fists', '2 sabre', '3 gun', '5 rail']);
      expect(lit()).toEqual(['5 rail']);
      expect(ammo().classList.contains('e')).toBe(true);
      expect(HUD_CSS).toMatch(/dl\.r svg\{fill:#c9f\}/);
    });

    it('shows the flak shotgun’s two barrels as shells, the ones carried under them, and its slot 6 (the user, 2026-12-01)', () => {
      // hp, ammo, blade, wield, rail, railed, loaded (its barrels), swapping, rifle, rifled, nades,
      // armor, fists, sided, other, flak, flaked.
      hud.vitals(
        5,
        30,
        false,
        false,
        -1,
        false,
        1,
        false,
        -1,
        false,
        0,
        0,
        false,
        false,
        -1,
        20,
        true,
      );
      expect([ammo().hidden, ammo().classList.contains('s')]).toEqual([false, true]);
      expect(count().textContent).toBe('●○');
      expect(screen.querySelector('dl span')!.textContent).toBe('19\nshells');
      expect(shown()).toEqual(['1 fists', '3 gun', '6 flak']);
      expect(lit()).toEqual(['6 flak']);
      // Out of hand it is still in its slot; without it, its slot is gone.
      hud.vitals(5, 30, false, false, -1, false, 5, false, -1, false, 0, 0, false, false, -1, 20);
      expect([ammo().classList.contains('s'), lit()]).toEqual([false, ['3 gun']]);
      hud.vitals(5, 30, false, false, -1, false, 5, false, -1, false, 0, 0, false, false, -1, -1);
      expect(shown()).toEqual(['1 fists', '3 gun']);
    });

    it('keeps the slots out of the counter, above it and not below, where the Leave button is', () => {
      expect(HUD_CSS).toMatch(/dl small\{position:absolute;bottom:100%/);
      expect(HUD_CSS).not.toMatch(/dl small\{[^}]*top:100%/);
    });

    it('says on the title screen how to pick and how to cut', () => {
      hud.title('Click to play', 'Rooftops');
      const rows = [...screen.querySelectorAll('tr')].map(r => r.textContent);
      expect(rows).toContain(
        '1 2 3 4 5 6 7fists, laser sabre, gun, laser rifle, rail gun, flak shotgun, rocket launcher',
      );
      expect(rows).toContain(
        'Numpad 1 Numpad 2 Numpad 3 Numpad 4 Numpad 5 Numpad 6 Numpad 7fists, laser sabre, gun, laser rifle, rail gun, flak shotgun, rocket launcher',
      );
      expect(rows).toContain('Wheelnext weapon');
      expect(rows).toContain('W + Left clickthrust');
      expect(rows).toContain('A or D + Left clickcut across');
      expect(rows).toContain('Left clickslash');
      expect(rows).toContain('Blades lockedclick fast; step aside to break');
      expect(screen.querySelector('aside')!.textContent).toMatch(
        /heavier weapons along the routes/,
      );
    });
  });
});
