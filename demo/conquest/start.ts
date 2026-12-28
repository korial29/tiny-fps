// The screens that begin a campaign: the difficulty, the class, then the story's opening.
import { decode } from '../art';
import type { ModePicture } from '../mode-art';
import { DEFAULT_LEVEL, DIFFICULTIES, levelStep } from './levels';
import { FACTION_COLOURS, FACTION_NAMES, FACTIONS } from '../../src/client/conquest/data';
import { TRAITS } from '../../src/client/hud/lobby';
import { FACTION_INTRO } from './story';
import type { FactionKey } from './story';
import { esc } from './frame';
import { briefed } from './narrator/briefed';
import { showPicture } from './cinema/picture';
import type { Stage } from './cinema/stage';
import { WORLDS } from './origins/data';
import type { Narrator } from './narrator/narrator';
import { createOrigins } from './origins/scene';
import { briefingArt, loadStory, prefetchStory } from './story/load';

/** Draws one of level-art.ts's pictures: a space is a pixel with nothing on it. */
const stamp = (canvas: HTMLCanvasElement, picture: ModePicture, w: number, h: number) => {
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d')!;
  const img = g.createImageData(w, h);
  img.data.set(decode(picture));
  for (let k = 0; k < w * h; k++) {
    if (picture[1][k] == ' ') {
      img.data[k * 4 + 3] = 0;
    }
  }
  g.putImageData(img, 0, 0);
};

/**
 * The difficulty: four levels stacked, each in its own pixel lettering, a skull beside the one
 * picked. The arrows move it; Enter, or a click on the level already picked, goes on.
 */
export const levelScreen = (stage: Stage, pick: (skill: number) => void) => {
  let at = DEFAULT_LEVEL;
  stage.frame.innerHTML = `<div class="cine-panel"><div class="levels" role="radiogroup" aria-label="Difficulty">${DIFFICULTIES.map(
    d =>
      `<button type="button" role="radio" aria-label="${d.name}"><canvas class="skull"></canvas><canvas class="skull lit"></canvas><canvas class="word"></canvas></button>`,
  ).join('')}</div><p class="feel" aria-live="polite"></p></div>`;
  stage.say([
    'Every bot you meet, ally or foe, plays at this level for the whole conquest. You cannot change it later.',
  ]);
  stage.actions.innerHTML = `<button type="button" class="primary" data-go>Choose a faction →</button>`;
  const buttons = [...stage.frame.querySelectorAll<HTMLButtonElement>('[role=radio]')];
  void import('./level-art').then(({ LEVEL_ART, LEVEL_W, LEVEL_H, SKULL_ART, SKULL_PX }) =>
    buttons.forEach((b, i) => {
      const [dim, lit, word] = b.querySelectorAll('canvas');
      stamp(dim, SKULL_ART[0], SKULL_PX, SKULL_PX);
      stamp(lit, SKULL_ART[1], SKULL_PX, SKULL_PX);
      stamp(word, LEVEL_ART[i], LEVEL_W, LEVEL_H);
    }),
  );
  const go = () => pick(DIFFICULTIES[at].skill);
  const show = (i: number) => {
    at = i;
    buttons.forEach((b, k) => {
      b.setAttribute('aria-checked', `${k == at}`);
      b.tabIndex = k == at ? 0 : -1;
    });
    stage.frame.querySelector('.feel')!.textContent = DIFFICULTIES[at].feel;
  };
  buttons.forEach((b, i) => b.addEventListener('click', () => (i == at ? go() : show(i))));
  const onKey = (e: KeyboardEvent) => {
    const to = levelStep(at, e.code);
    if (to !== undefined && !stage.held()) {
      e.preventDefault();
      show(to);
      buttons[to].focus();
    }
  };
  addEventListener('keydown', onKey);
  stage.own(() => removeEventListener('keydown', onKey));
  stage.next = go;
  stage.actions.querySelector('[data-go]')!.addEventListener('click', go);
  show(at);
};

/**
 * The faction, picked once for the whole conquest: three emblems, then the picked one's home
 * world (origins/), read by the narrator, with the way back to the choice until it is locked in.
 */
export const factionScreen = (stage: Stage, lock: (role: number) => void, narrator: Narrator) => {
  stage.own(narrator.stop);
  const scene = createOrigins(stage.frame, stage.held);
  stage.onHold = on => {
    narrator.hold(on);
    scene.hold(on);
  };
  stage.own(scene.destroy);
  const list = document.createElement('div');
  list.className = 'factions';
  list.setAttribute('role', 'group');
  list.setAttribute('aria-label', 'Faction');
  list.innerHTML = FACTIONS.map(
    r =>
      `<button type="button" style="--faction:${FACTION_COLOURS[r].main};--light:${FACTION_COLOURS[r].light}">` +
      `<strong>${FACTION_NAMES[r]}</strong><em>${TRAITS[r].name} · ${TRAITS[r].tag}</em>` +
      `<ul>${TRAITS[r].pros
        .slice(0, 3)
        .map(p => `<li>${esc(p)}</li>`)
        .join('')}</ul></button>`,
  ).join('');
  const home = document.createElement('div');
  home.className = 'homeworld';
  stage.frame.append(list, home);
  scene.onName = k => void (home.style.opacity = `${k}`);
  const tiles = [...list.querySelectorAll('button')];

  const choose = () => {
    list.classList.remove('away');
    stage.next = undefined;
    stage.actions.innerHTML = '';
    stage.say([
      'Pick a faction to see where it comes from. It fights with its class for the whole conquest. On the moon, a Terran or a Hyōkō wears the astronaut’s suit and fights with the marine’s kit.',
    ]);
  };
  const present = (i: number) => {
    const role = FACTIONS[i];
    const world = WORLDS[role];
    const reading = factionKey(role);
    // The prologue's first screen comes once it is locked in: its voice ready by then.
    narrator.load(reading, `home-${reading}`);
    list.classList.add('away');
    scene.hover(-1);
    home.style.setProperty('--light', FACTION_COLOURS[role].light);
    home.innerHTML =
      `<small>Home world of the ${FACTION_NAMES[role]}</small><strong>${esc(world.name)}</strong>` +
      `<em>${esc(world.kind)}</em>`;
    stage.say([]);
    stage.actions.innerHTML = '';
    // A press while it plays goes straight to the world.
    stage.next = scene.skip;
    scene.show(i, () => {
      narrator.read(reading);
      stage.say([...world.lines, 'This choice is final for the whole conquest.'], narrator.pace);
      stage.actions.innerHTML =
        `<button type="button" data-back>← Another faction</button>` +
        `<button type="button" class="primary" data-go>Lead the ${FACTION_NAMES[role]}</button>`;
      const go = stage.actions.querySelector<HTMLButtonElement>('[data-go]')!;
      const lead = () => {
        narrator.stop();
        lock(role);
      };
      stage.next = lead;
      go.addEventListener('click', lead);
      go.focus({ preventScroll: true });
      stage.actions.querySelector('[data-back]')!.addEventListener('click', () => {
        narrator.stop();
        stage.say([]);
        stage.actions.innerHTML = '';
        stage.next = scene.skip;
        scene.back(() => {
          choose();
          tiles[i].focus({ preventScroll: true });
        });
      });
    });
  };
  tiles.forEach((t, i) => {
    t.addEventListener('pointerenter', () => scene.hover(i));
    t.addEventListener('pointerleave', () => scene.hover(-1));
    t.addEventListener('focus', () => scene.hover(i));
    t.addEventListener('blur', () => scene.hover(-1));
    t.addEventListener('click', () => present(i));
  });
  choose();
};

/** A faction's picture key in the motion data (cinema/data.ts), by its class. */
export const factionKey = (role: number): FactionKey =>
  (['terran', 'hyoko', 'krigare'] as const)[FACTIONS.indexOf(role)];

/**
 * The opening of the story, by faction, read by the narrator without music (the user, 2026-12-23),
 * over its picture (scripts/art/conquest; each its own chunk, loaded on demand).
 */
export const introScreen = (
  stage: Stage,
  role: number,
  onward: () => void,
  narrator: Narrator,
  go = 'Meet your mentor →',
) => {
  stage.own(
    showPicture(
      stage.frame,
      `The ${FACTION_NAMES[role]} brought before the Dictator`,
      () => loadStory(`intro-${factionKey(role)}`),
      `intro-${factionKey(role)}`,
    ),
  );
  const next = briefed(stage, narrator, [`intro-${factionKey(role)}`], FACTION_INTRO[role])(onward);
  // The mentor's welcome comes next, in his voice (the user, 2026-12-28).
  narrator.load(`welcome-${factionKey(role)}`);
  // Then the map, and the first attack's briefing: a free territory or a rival's.
  prefetchStory(
    briefingArt('frontier', factionKey(role)),
    briefingArt('assault', factionKey(role)),
  );
  stage.actions.innerHTML = `<button type="button" class="primary" data-go>${go}</button>`;
  stage.next = next;
  stage.actions.querySelector('[data-go]')!.addEventListener('click', next);
};
