// The screens that begin a campaign: the bots' level, the class, then the story's opening.
import { LEVELS, FEEL } from '../lobby/labels';
import { FACTION_COLOURS, FACTION_NAMES, FACTIONS, SKILLS } from '../../src/client/conquest/data';
import { drawCrest } from './crest';
import { TRAITS } from '../../src/client/hud/lobby';
import { FACTION_INTRO } from './story';
import { esc } from './frame';
import { paint } from '../art';

/** The default level: a fight, not a wall. */
export const DEFAULT_SKILL = 2;

/** The bots' level: 8 choices, one text for the pair next to it (FEEL), and the way on. */
export const levelScreen = (root: HTMLElement, pick: (skill: number) => void) => {
  let skill = DEFAULT_SKILL;
  root.innerHTML =
    `<p class="lead">Every bot you meet, ally or foe, plays at this level for the whole conquest. You cannot change it later.</p>` +
    `<div class="levels" role="radiogroup" aria-label="Bot level">${LEVELS.map(
      (n, i) => `<button type="button" role="radio" data-i="${i}">${n}</button>`,
    ).join('')}</div>` +
    `<p class="feel" aria-live="polite"></p>` +
    `<div class="actions"><button type="button" class="primary" data-go>Choose a faction →</button></div>`;
  const buttons = [...root.querySelectorAll<HTMLButtonElement>('[role=radio]')];
  const show = () => {
    buttons.forEach((b, i) => b.setAttribute('aria-checked', `${i == skill}`));
    root.querySelector('.feel')!.textContent = `${LEVELS[skill]}. ${FEEL[skill >> 1]}`;
  };
  buttons.forEach((b, i) =>
    b.addEventListener('click', () => {
      skill = i;
      show();
    }),
  );
  root.querySelector('[data-go]')!.addEventListener('click', () => pick(skill));
  show();
  if (buttons.length != SKILLS) {
    throw new Error('the levels and the labels differ');
  }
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
export const factionScreen = (root: HTMLElement, lock: (role: number) => void) => {
  let role: number | undefined;
  root.innerHTML =
    `<div class="factions" role="radiogroup" aria-label="Faction">${FACTIONS.map(
      r =>
        `<button type="button" role="radio" data-role="${r}" style="--faction:${FACTION_COLOURS[r].main};--light:${FACTION_COLOURS[r].light}">` +
        `<span class="head"><canvas class="tile" width="64" height="64"></canvas><canvas class="crest"></canvas></span>` +
        `<strong>${FACTION_NAMES[r]}</strong><em>${TRAITS[r].name} · ${TRAITS[r].tag}</em>` +
        `<ul>${TRAITS[r].pros
          .slice(0, 3)
          .map(p => `<li>${esc(p)}</li>`)
          .join('')}</ul></button>`,
    ).join('')}</div>` +
    `<p class="final"><b>This choice is final.</b> Your faction fights with its class for the whole conquest and cannot be changed. On the moon, a Terran or a Hyōkō wears the astronaut’s suit and fights with the marine’s kit.</p>` +
    `<div class="actions"><button type="button" class="primary" data-go disabled>Pick a faction</button></div>`;
  const tiles = [...root.querySelectorAll<HTMLButtonElement>('[role=radio]')];
  const go = root.querySelector<HTMLButtonElement>('[data-go]')!;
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
  go.addEventListener('click', () => role !== undefined && lock(role));
};

/** A faction's intro picture (scripts/art/conquest), loaded on demand: the three are 46 KB gzip. */
const paintIntro = (canvas: HTMLCanvasElement, role: number) =>
  void import('./story-art').then(art => {
    const g = canvas.getContext('2d');
    const picture = [art.TERRAN, art.HYOKO, art.KRIGARE][FACTIONS.indexOf(role)];
    if (g && picture) {
      paint(g, picture, art.STORY_W, art.STORY_H, art.STORY_KEYS);
    }
  });

/** The opening of the story, by faction, over its picture. */
export const introScreen = (root: HTMLElement, role: number, next: () => void) => {
  root.innerHTML =
    `<canvas class="picture" width="480" height="180" role="img" aria-label="The ${FACTION_NAMES[role]} brought before the Dictator"></canvas>` +
    `<div class="story">${FACTION_INTRO[role].map(p => `<p>${esc(p)}</p>`).join('')}</div>` +
    `<div class="actions"><button type="button" class="primary" data-go>To the map →</button></div>`;
  paintIntro(root.querySelector<HTMLCanvasElement>('.picture')!, role);
  root.querySelector('[data-go]')!.addEventListener('click', next);
};
