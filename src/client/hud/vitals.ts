// The own player's vitals on the HUD: the health and armour pips, the rounds of the weapon in hand
// with its spare magazines, and the weapon slots.

import { REPEATER_ROCKETS } from '../../shared/repeater/constants';
import { GUN_MAG, RAIL_CAP, RAIL_MAX, NADE_MAX, RIFLE_CLIP } from '../../shared/constants/guns';
import { HP_MAX } from '../../shared/constants/health';
import { CROSSBOW_MAG } from '../../shared/crossbow/constants';
import { FLAK_LOAD } from '../../shared/flak/constants';
import { ROCKET_TUBES } from '../../shared/rocket/constants';
import { slotted, WEAPON } from '../play/input';
import { ROLE } from '../../shared/kit';
import { ARM } from '../../shared/protocol/arm';
import { GLYPHS as SHAPES } from './glyphs/data';
import { SHURIKEN_HAND, SMOKES } from '../../shared/ninja/constants';
import { isLow, lowAt } from './low';
import { set } from './dom';
import type { createMenu } from './menu';
import type { Hud } from './types';

/**
 * The counter's glyphs the system's font lacks: magazines whole and open, rounds and spent ones, no
 * end. The first layout of them looks for a font that has them, some 60 to 90 ms on an M2.
 */
export const GLYPHS = '▮▯●○∞';

/** The vitals of `screen` (its <ul> and <dl>); `picked`: the choice of the Game panel, for the class. */
export const createVitals = (
  screen: HTMLElement,
  picked: ReturnType<typeof createMenu>['picked'],
): Pick<Hud, 'magazines' | 'life' | 'dry' | 'vitals'> => {
  const one = <T extends HTMLElement>(sel: string) => screen.querySelector<T>(sel)!;
  let lastVitals: Parameters<Hud['vitals']> | undefined;
  let lastRole = -1;
  /** The weapon and rounds of the last count, and whether a shot just left a low magazine (dry()). */
  let seen = ['', 0] as [string, number];
  let dried = false;
  let mags = [GUN_MAG, RAIL_CAP, RIFLE_CLIP];
  const pips = [...one('ul').querySelectorAll('li')];
  const plates = pips.splice(HP_MAX);
  /** As many health pips as `max`, before the armour's. */
  const pipsOf = (max: number) => {
    lastVitals = undefined;
    while (pips.length < max) {
      const li = document.createElement('li');
      plates[0].before(li);
      pips.push(li);
    }
    pips.splice(max).forEach(li => li.remove());
  };
  const [life, ammo] = [one('ul'), one('dl')];
  const [count, spare, slots] = [one('data'), one('dl span'), one('dl small')];
  // Laid out once now, unseen, behind the loading screen: a page that hides the HUD (the tactics
  // view) stalled the frame that first showed it, its first Tab (2026-12-24).
  [ammo.hidden, ammo.style.visibility] = [false, 'hidden'];
  count.textContent = GLYPHS;
  spare.textContent = `${GLYPHS}\n${GLYPHS}`;
  ammo.getBoundingClientRect();
  [ammo.hidden, ammo.style.visibility] = [true, ''];
  count.textContent = spare.textContent = '';
  return {
    magazines(sizes) {
      mags = sizes;
      lastVitals = undefined;
    },
    life: pipsOf,
    dry() {
      const was = dried;
      dried = false;
      return was;
    },

    vitals(...values) {
      const role = picked().role ?? -1;
      const hunter = role === ROLE.HUNTER;
      // The ninja's own arsenal (the user, 2026-11-30): in the Hunter's slots, under its own names.
      const ninja = role === ROLE.NINJA;
      const own = hunter || ninja;
      if (
        role === lastRole &&
        lastVitals?.length === values.length &&
        values.every((v, i) => v === lastVitals![i])
      ) {
        return;
      }
      lastVitals = values;
      lastRole = role;
      const [
        hp,
        rounds,
        blade = false,
        wield = false,
        rail = -1,
        railed = false,
        loaded,
        swapping = false,
        rifle = -1,
        rifled = false,
        nades = 0,
        armor = 0,
        fists = false,
        sided = false,
        other = -1,
        flak = -1,
        flaked = false,
        rockets = -1,
        rocketed = false,
      ] = values;
      pips.forEach((li, i) => li.classList.toggle('e', i >= hp));
      plates.forEach((li, i) => li.classList.toggle('e', i >= armor));
      life.classList.toggle('low', hp <= 1);
      const have = [rounds >= 0, blade, rail >= 0, rifle >= 0];
      const k =
        !fists && !railed && !rifled && !flaked && !rocketed && blade && (wield || !have[0]);
      const n = rocketed ? rockets : flaked ? flak : rifled ? rifle : railed ? rail : rounds;
      ammo.hidden = !have.some(Boolean) && !fists && flak < 0 && rockets < 0;
      ammo.classList.toggle('b', fists);
      ammo.classList.toggle('k', k);
      if (k) {
        // The katana is the ninja's alone (the user, 2026-12-31).
        const edge = ninja ? ARM.KATANA : ARM.SABRE;
        one('dl svg+svg path').setAttribute('d', SHAPES[edge][1]);
      }
      ammo.classList.toggle('r', railed);
      ammo.classList.toggle('f', rifled && !own);
      // The Hunter's wrist laser is in the shotgun's fields: rounds alone, no barrels.
      const pulses = hunter && flaked;
      ammo.classList.toggle('s', flaked && !pulses);
      // The ninja's crossbow is in the launcher's fields: a magazine counted in
      // figures as the rifle's, no barrels (2026-12-31).
      const bolts = ninja && rocketed;
      ammo.classList.toggle('l', rocketed && !bolts);
      ammo.classList.toggle('q', bolts);
      const m = Math.max(loaded ?? n, 0);
      // The Hunter's shoulder cannon and disc and the ninja's kusarigama spend nothing: no count, never empty.
      const cannon = (hunter && (railed || rifled)) || (ninja && railed);
      // The rocket launcher's barrels are empty between two volleys: it is out with no rocket left.
      ammo.classList.toggle('e', !k && !(rocketed && !bolts ? n : m) && !cannon);
      ammo.classList.toggle('w', swapping);
      // The Hunter's glyph, by its place in the markup (HUNTER_GLYPHS): the blades, the harpoon, the cannon, the disc, the wrist laser.
      const glyph = k ? 0 : pulses ? 4 : railed ? 2 : rifled ? 3 : 1;
      // His pistol counts as the marine's gun, with the gun's glyph.
      ammo.classList.toggle('h', hunter && !sided);
      for (let i = 0; i < 5; i++) {
        ammo.classList.toggle(`h${i}`, hunter && glyph == i);
      }
      // The flak shotgun's two barrels as two shells, a hollow one for a spent barrel; the rocket
      // launcher's six, a full one for a barrel loaded.
      const barrels = bolts ? 0 : rocketed ? ROCKET_TUBES : flaked && !pulses ? FLAK_LOAD : 0;
      set(
        count,
        cannon ? '∞' : barrels ? `${'●'.repeat(m)}${'○'.repeat(Math.max(barrels - m, 0))}` : `${m}`,
      );
      // The rest as the magazines it makes, full ones and an open one for a part, over its count.
      const most = mags[3] ?? REPEATER_ROCKETS;
      const rest = cannon ? 0 : Math.max(n - m, 0);
      const size = barrels
        ? barrels
        : bolts
          ? CROSSBOW_MAG
          : rifled
            ? mags[2]
            : railed
              ? (mags[1] * 99) / RAIL_MAX
              : sided
                ? ninja
                  ? SHURIKEN_HAND
                  : GUN_MAG
                : mags[0];
      // A magazine down to a quarter pulses the count; each shot that leaves it so is dry() once.
      const counted = !barrels && !cannon && !k && !fists && !railed && !flaked;
      const gun = `${+rifled}${+sided}${+bolts}`;
      ammo.classList.toggle('z', counted && isLow(m, size));
      dried ||= counted && gun === seen[0] && m < seen[1] && m <= lowAt(size);
      seen = [gun, m];
      // The rifle's grenades, or the ninja's smoke bombs.
      const bombs = ninja ? SMOKES : NADE_MAX;
      const dots = rifled ? `  ${'●'.repeat(nades)}${'○'.repeat(Math.max(bombs - nades, 0))}` : '';
      set(
        spare,
        cannon
          ? ''
          : pulses
            ? // No rocket shown while his rank locks them (the user, 2026-12-30).
              most
              ? `${'●'.repeat(nades)}${'○'.repeat(Math.max(most - nades, 0))}\nrockets`
              : ''
            : barrels
              ? `${rest}\n${rocketed ? 'rockets' : 'shells'}`
              : `${'▮'.repeat(rest / size)}${rest % size ? '▯' : ''}\n${rest}${dots}`,
      );
      const names = hunter
        ? ['1 blades', '2 pistol', '3 laser', '4 cannon', '5 disc', '6 harpoon', '']
        : ninja
          ? ['1 katana', '2 shuriken', '3 bow', '4 sickle', '5 bombs', '6 crossbow', '']
          : ['1 fists', '2 sabre', '3 gun', '4 rifle', '5 rail', '6 flak', '7 rocket'];
      // The keys in slot order; each shows the weapon in that slot (the Hunter's blades are first).
      const held = fists
        ? 4
        : sided
          ? 5
          : k
            ? 1
            : rocketed
              ? WEAPON.ROCKET
              : flaked
                ? WEAPON.FLAK
                : rifled
                  ? 3
                  : railed
                    ? 2
                    : 0;
      [...slots.children].forEach((kbd, i) => {
        const w = slotted(i, own, hunter);
        kbd.textContent = names[i];
        (kbd as HTMLElement).title = names[i];
        // The Hunter shows the weapons he has found and no others, and has no fists (the user,
        // 2026-11-26). His pistol and his harpoon share `rounds`: the one out of hand is `other`.
        const got = own
          ? w == WEAPON.SIDE
            ? (sided ? rounds : other) >= 0
            : w == WEAPON.GUN
              ? (sided ? other : rounds) >= 0
              : w == WEAPON.FLAK
                ? flak >= 0
                : w == WEAPON.ROCKET
                  ? rockets >= 0
                  : !!have[w]
          : w == WEAPON.FLAK
            ? flak >= 0
            : w == WEAPON.ROCKET
              ? rockets >= 0
              : w > 3 || have[w];
        (kbd as HTMLElement).hidden = !got;
        kbd.classList.toggle('a', w == held);
      });
    },
  };
};
