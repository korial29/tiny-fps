// The screens that begin a campaign: the difficulty, the class, then the story's opening.
import { decode } from '../art';
import type { ModePicture } from '../mode-art';
import { DEFAULT_LEVEL, DIFFICULTIES, levelStep } from './levels';
import { FACTION_COLOURS, FACTION_NAMES, FACTIONS } from '../../src/client/conquest/data';
import { drawCrest } from './crest';
import { TRAITS } from '../../src/client/hud/lobby';
import { FACTION_INTRO } from './story';
import { esc } from './frame';
import { showPicture } from './cinema/picture';
import type { Stage } from './cinema/stage';
import { loadStory, prefetchStory } from './story/load';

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

/** The 64 px tile of a class, drawn from the character screen's pixel art. */
const paintTile = (canvas: HTMLCanvasElement, role: number) =>
  void import('../../src/client/hud/cast-art').then(({ ART, ART_KEYS }) => {
    const [palette, pixels] = ART[role];
    const size = Math.round(Math.sqrt(pixels.length));
    const g = canvas.getContext('2d');
    if (!g) {
      return;
    }
    const img = g.createImageData(size, size);
    for (let k = 0; k < pixels.length; k++) {
      const at = ART_KEYS.indexOf(pixels[k]) * 6;
      if (at >= 0) {
        const n = parseInt(palette.slice(at, at + 6), 16);
        img.data.set([n >> 16, (n >> 8) & 255, n & 255, 255], k * 4);
      }
    }
    canvas.width = canvas.height = size;
    g.putImageData(img, 0, 0);
  });

/** The faction, picked once for the whole conquest: its class's picture, crest, colour and traits. */
export const factionScreen = (stage: Stage, lock: (role: number) => void) => {
  let role: number | undefined;
  stage.frame.innerHTML = `<div class="cine-panel"><div class="factions" role="radiogroup" aria-label="Faction">${FACTIONS.map(
    r =>
      `<button type="button" role="radio" data-role="${r}" style="--faction:${FACTION_COLOURS[r].main};--light:${FACTION_COLOURS[r].light}">` +
      `<span class="head"><canvas class="tile" width="64" height="64"></canvas><canvas class="crest"></canvas></span>` +
      `<strong>${FACTION_NAMES[r]}</strong><em>${TRAITS[r].name} · ${TRAITS[r].tag}</em>` +
      `<ul>${TRAITS[r].pros
        .slice(0, 3)
        .map(p => `<li>${esc(p)}</li>`)
        .join('')}</ul></button>`,
  ).join('')}</div></div>`;
  stage.say([
    'This choice is final. Your faction fights with its class for the whole conquest and cannot be changed. On the moon, a Terran or a Hyōkō wears the astronaut’s suit and fights with the marine’s kit.',
  ]);
  stage.actions.innerHTML = `<button type="button" class="primary" data-go disabled>Pick a faction</button>`;
  const tiles = [...stage.frame.querySelectorAll<HTMLButtonElement>('[role=radio]')];
  const go = stage.actions.querySelector<HTMLButtonElement>('[data-go]')!;
  tiles.forEach(t => {
    const r = +t.dataset.role!;
    paintTile(t.querySelector<HTMLCanvasElement>('.tile')!, r);
    drawCrest(t.querySelector<HTMLCanvasElement>('.crest')!, r);
    t.addEventListener('click', () => {
      role = r;
      tiles.forEach(o => o.setAttribute('aria-checked', `${o == t}`));
      go.disabled = false;
      go.textContent = `Lead the ${FACTION_NAMES[r]}`;
    });
  });
  const lockIn = () => role !== undefined && lock(role);
  stage.next = lockIn;
  go.addEventListener('click', lockIn);
};

/** A faction's picture key in the motion data (cinema/data.ts), by its class. */
export const factionKey = (role: number): string =>
  ['terran', 'hyoko', 'krigare'][FACTIONS.indexOf(role)];

/** The opening of the story, by faction, over its picture (scripts/art/conquest; each its own chunk, loaded on demand). */
export const introScreen = (stage: Stage, role: number, next: () => void) => {
  stage.own(
    showPicture(
      stage.frame,
      `The ${FACTION_NAMES[role]} brought before the Dictator`,
      () => loadStory(`intro-${factionKey(role) as 'terran' | 'hyoko' | 'krigare'}`),
      `intro-${factionKey(role)}`,
    ),
  );
  stage.say(FACTION_INTRO[role]);
  // The map comes next, then the first attack's briefing: a free territory or a rival's.
  prefetchStory('briefing-frontier', 'briefing-assault');
  stage.actions.innerHTML = `<button type="button" class="primary" data-go>To the map →</button>`;
  stage.next = next;
  stage.actions.querySelector('[data-go]')!.addEventListener('click', next);
};
