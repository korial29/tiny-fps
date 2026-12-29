import type { Choice } from '../../shared/types';
import { LEVELS, mix } from '../sfx/audio';
import {
  look,
  onLook,
  onPixelSize,
  PIXEL_DEFAULT,
  pixelSize,
  setLook,
  setPixelSize,
  sharper,
} from '../options/pixel';
import { ROLE } from '../../shared/kit';
import { chiefTold, toldMode } from '../survival/look';
import { HAIR_NAMES, HEAD_PX, MIXES, PAUSE, modeGoal } from './text';
import { set } from './dom';
import type { Hud } from './types';
import type { Look } from '../options/pixel';
import { aa, onAa, setAa } from '../options/aa';
import { detail, onDetail, setDetail } from '../options/detail';
import type { Detail } from '../details/data';
import { onShadows, setShadows, shadows } from '../options/shadows';
import type { ShadowLevel } from '../render/cascade/levels';
import type { Aa } from '../render/aa/data';

/** The Options sub-menu last chosen (0 Sound, 1 Display), kept while the page lives. */
let optionPart = 0;

/**
 * Wires the title screen and the pause menu of `screen`, which holds the HUD's MARKUP: its tabs,
 * the Options tab and the character's choice. Returns the Hud's menu methods, the menu itself,
 * the mute mark, the choice as picked and `pick`, the menu's half of Hud.wear.
 */
export const createMenu = (
  screen: HTMLElement,
  play: () => void,
  quit: () => void,
  recast?: () => void,
  quitNote?: string,
  /**
   * The class is kept for the match (a ranked room, conquest; the user, 2026-12-16): the pause menu
   * has no Character.
   */
  kept = false,
) => {
  if (toldMode() !== 'ctf') {
    // The title screen's game: the mode's own box in place of capture the flag's (the markup's).
    const [abbr, name, lines] = modeGoal(toldMode(), kept, chiefTold());
    const goal = screen.querySelector('blockquote')!;
    goal.querySelector('abbr')!.textContent = abbr;
    goal.querySelector('strong')!.textContent = name;
    goal.querySelectorAll('span').forEach(s => s.remove());
    goal.insertAdjacentHTML('beforeend', lines.map(l => `<span>${l}</span>`).join(''));
  }
  const one = <T extends HTMLElement>(sel: string) => screen.querySelector<T>(sel)!;
  const [muted, menu] = ['h5', 'aside'].map(t => one(t));
  const [name, tag, lore, status] = ['h3', 'address small', 'address>span', 'header strong'].map(
    t => one(`aside ${t}`),
  );
  const all = (sel: string) => [...menu.querySelectorAll<HTMLElement>(sel)];
  const [tabs, panels, groups] = ['header [role=tab]', 'main>article', '[role=radiogroup]'].map(
    all,
  );
  // The caves' exile is who his faction is, with what he finds: no character, skin or class to pick.
  const captive = toldMode() === 'escape';
  if (captive) {
    one('aside fieldset').style.display = 'none';
  }
  let activePanel = 0;
  let previewShown = false;
  let previewState: ((active: boolean) => void) | undefined;
  const previewActive = () => {
    const active = !captive && !menu.hidden && activePanel === 0 && menu.dataset.v !== 'pause';
    if (active !== previewShown) {
      previewShown = active;
      previewState?.(active);
    }
  };
  /** The one of `list` that is on, by its ARIA state `attr`: it alone is in the Tab order, the arrows go to the others. */
  const turn = (list: HTMLElement[], attr: string, on: number) =>
    list.forEach((el, i) => {
      el.setAttribute(attr, `${i == on}`);
      el.tabIndex = i == on ? 0 : -1;
    });
  /** The arrows over `list` go to the next one or the one before, round, which `go` then takes. */
  const arrows = (list: HTMLElement[], go: (i: number) => void) =>
    list.forEach((el, i) => {
      el.onclick = () => go(i);
      el.onkeydown = e => {
        const d = +/^Arrow(Down|Right)/.test(e.code) - +/^Arrow(Up|Left)/.test(e.code);
        if (d) {
          e.preventDefault();
          const to = (i + d + list.length) % list.length;
          go(to);
          list[to].focus();
        }
      };
    });
  arrows(tabs, i => {
    activePanel = i;
    turn(tabs, 'aria-selected', i);
    panels.forEach((p, k) => (p.hidden = k != i));
    previewActive();
  });
  one('header>:last-child').onclick = play;
  // The pause menu: what it shows (data-v): the menu, or the part of the panel it opened.
  let started = false;
  const view = (v: string) => {
    menu.dataset.v = v;
    tabs[Math.max(0, ['character', 'controls', 'audio'].indexOf(v))].click();
  };
  const paused = one('.pm strong');
  const [resume, controls, character, sound, leave] = [
    ...menu.querySelectorAll<HTMLElement>('.pm button'),
  ];
  resume.onclick = play;
  controls.onclick = () => view('controls');
  character.onclick = recast ?? (() => view('character'));
  character.hidden = kept;
  sound.onclick = () => view('audio');
  leave.onclick = quit;
  if (quitNote) {
    // What quitting costs (the conquest: a defeat), read before the click.
    const note = document.createElement('small');
    note.className = 'qn';
    note.style.cssText = 'display:block;margin-top:6px;color:#e0a458';
    note.textContent = quitNote;
    leave.after(note);
  }
  // The Volume part: each slider sets its bus live; Reset gives back the mix as made.
  const sliders = all('.mx input[type=range]') as HTMLInputElement[];
  const levels = () =>
    sliders.forEach((el, k) => {
      el.value = `${LEVELS[MIXES[k][1]]}`;
      el.nextElementSibling!.textContent = `${LEVELS[MIXES[k][1]].toFixed(1)} dB`;
    });
  sliders.forEach(
    (el, k) =>
      (el.oninput = () => {
        mix(MIXES[k][1], +el.value);
        levels();
      }),
  );
  one('.mx form button').onclick = () => {
    mix();
    levels();
  };
  levels();
  // The Display part: the Render list (Classic, Pixel), kept in step with the P key, the
  // Pixel quality (options/pixel.ts), the anti-aliasing (options/aa.ts) and the
  // details (options/detail.ts) and the sun's shadows (options/shadows.ts).
  const [render, grain, smooth, fine, sun] = all('.mx select') as HTMLSelectElement[];
  const shown = () => (render.value = look());
  shown();
  onLook(shown);
  render.onchange = () => setLook(render.value as Look);
  // The quality (the pixel mode's grain, Low, Medium, High or Ultra), applied from the next frame.
  // Ultra is offered where it is sharper than High on this screen, asked again as the list opens
  // (the window may have changed screens); elsewhere a kept Ultra shows as High, which it draws as.
  const ultra = grain.lastElementChild!;
  const grained = () => {
    if (sharper(innerWidth, innerHeight, devicePixelRatio)) {
      grain.append(ultra);
    } else {
      ultra.remove();
    }
    grain.value = `${ultra.parentNode ? pixelSize() : pixelSize() || PIXEL_DEFAULT}`;
  };
  grained();
  onPixelSize(grained);
  grain.onfocus = grained;
  grain.onchange = () => setPixelSize(+grain.value);
  // The anti-aliasing (FXAA by default, the user, 2026-12-19), in both renders; none shown under
  // ?aa=base (the harness's, the renderer's default).
  const smoothed = () => (smooth.value = aa() ?? '');
  smoothed();
  onAa(smoothed);
  smooth.onchange = () => setAa(smooth.value as Aa);
  const detailed = () => (fine.value = detail());
  detailed();
  onDetail(detailed);
  fine.onchange = () => setDetail(fine.value as Detail);
  const shaded = () => (sun.value = shadows());
  shaded();
  onShadows(shaded);
  sun.onchange = () => setShadows(sun.value as ShadowLevel);
  // The Options sub-menus: Sound or Display, kept from one opening of the menu to the next.
  const subs = all('.mx [role=tab]');
  const parts = all('.mx form');
  arrows(subs, i => {
    optionPart = i;
    turn(subs, 'aria-selected', i);
    parts.forEach((p, k) => (p.hidden = k != i));
  });
  subs[optionPart].click();
  one('.bk').onclick = () => view('pause');
  // The character's choice, in the order of its groups: body, skin, haircut, class.
  const KEYS = ['body', 'tone', 'hair', 'role'] as const;
  let picked: Choice & { body: number } = { body: 0 };
  let chose = (_: Choice & { body: number }) => {};
  const radios = (k: number) => [...groups[k].children] as HTMLButtonElement[];
  /** The woman's haircuts or the man's. */
  const cuts = (body: number) =>
    groups[2].replaceChildren(
      ...HAIR_NAMES[body].map(n => {
        const b = document.createElement('button');
        b.setAttribute('role', 'radio');
        b.innerHTML = `<canvas width="${HEAD_PX}" height="${HEAD_PX}"></canvas>${n}`;
        return b;
      }),
    );
  /** Each group's pick lit and in the Tab order; with none, its first is. */
  const lit = () => {
    KEYS.forEach((k, g) => {
      const on = picked[k] ?? -1;
      turn(radios(g), 'aria-checked', on);
      radios(g)[0].tabIndex = on < 0 ? 0 : radios(g)[0].tabIndex;
    });
    // The xeno has no body, skin or haircut to pick (the user, 2026-11-16): one creature.
    const fixedLook = picked.role == ROLE.XENO || picked.role == ROLE.HUNTER;
    // Nor the astronaut a skin or haircut (the user, 2026-11-29): the helmet hides both.
    const helmet = fixedLook || picked.role == ROLE.ASTRONAUT;
    [fixedLook, helmet, helmet || picked.role == ROLE.NINJA].forEach((h, g) => {
      groups[g].hidden = h;
      // The labels over the skin and the haircut go with them.
      if (g) {
        (groups[g].previousElementSibling as HTMLElement).hidden = h;
      }
    });
  };
  const choose = (g: number, i: number) => {
    const b = radios(g)[i];
    if (!b || b.disabled || b.getAttribute('aria-checked') == 'true') {
      return;
    }
    picked = { ...picked, [KEYS[g]]: i };
    if (g == 0) {
      // Another body: its own haircuts, his id's until he picks one.
      delete picked.hair;
      cuts(i);
    }
    lit();
    chose(picked);
  };
  groups.forEach((group, g) => {
    group.onclick = e => {
      const b = (e.target as Element).closest('[role=radio]');
      choose(g, radios(g).indexOf(b as HTMLButtonElement));
    };
    group.onkeydown = e => {
      const d = +/^Arrow(Down|Right)/.test(e.code) - +/^Arrow(Up|Left)/.test(e.code);
      const all = radios(g);
      const at = all.indexOf(e.target as HTMLButtonElement);
      if (d && at >= 0) {
        e.preventDefault();
        // The next one the map offers, round.
        let to = at;
        do {
          to = (to + d + all.length) % all.length;
        } while (all[to].disabled && to != at);
        choose(g, to);
        all[to].focus();
      }
    };
  });
  cuts(0);
  lit();
  const hud: Pick<Hud, 'title' | 'paused' | 'heads' | 'cast' | 'previewLoading'> = {
    title(text, map, kind = '', story = '') {
      if (!text && !menu.hidden) {
        // A tab or a card that kept the focus would take the game's Space and Enter.
        menu.querySelector<HTMLElement>(':focus')?.blur();
      }
      if (menu.hidden && text && started) {
        view('pause');
      }
      menu.toggleAttribute('hidden', !text);
      previewActive();
      set(name, map);
      set(tag, kind);
      set(lore, story);
      set(status, text);
    },
    paused(on, fresh = false) {
      if (on != started && !on) {
        view('');
      }
      started = on;
      set(resume, fresh ? 'Play' : PAUSE[0]);
      set(paused, fresh ? 'READY' : 'PAUSED');
    },
    heads: () => [...groups[2].querySelectorAll('canvas')],
    cast(pick, preview) {
      chose = pick;
      previewState = preview;
      previewActive();
      return groups[0].closest('fieldset')!.querySelector('canvas')!;
    },
    previewLoading(loading) {
      one<HTMLElement>('.loader').hidden = !loading;
    },
  };
  return {
    ...hud,
    menu,
    muted,
    picked: () => picked,
    /** The body, look and classes the player wears, lit in the character's choice. */
    pick(body: number, c: Choice, roles?: readonly number[]) {
      if (+!!body != picked.body) {
        cuts(+!!body);
      }
      picked = { ...c, body: +!!body };
      radios(3).forEach((b, i) => (b.hidden = b.disabled = !!roles && !roles.includes(i)));
      lit();
    },
  };
};
