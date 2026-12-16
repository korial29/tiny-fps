// The screens that begin a campaign: the bots' level, the class, then the story's opening.
import { LEVELS, FEEL } from '../lobby/labels';
import { CLASSES, SKILLS } from '../../src/client/campaign/data';
import { TRAITS } from '../../src/client/hud/lobby';
import { INTRO } from './story';
import { esc, frame } from './frame';

/** The default level: skilled enough to be a fight, not a wall. */
export const DEFAULT_SKILL = 2;

/** The bots' level: 8 choices, one text for the pair next to it (FEEL), and the way on. */
export const levelScreen = (root: HTMLElement, pick: (skill: number) => void) => {
  let skill = DEFAULT_SKILL;
  root.innerHTML =
    `<p class="lead">Every fighter you meet, bot or ally, plays at this level for the whole tournament. You cannot change it later.</p>` +
    `<div class="levels" role="radiogroup" aria-label="Bot level">${LEVELS.map(
      (n, i) => `<button type="button" role="radio" data-i="${i}">${n}</button>`,
    ).join('')}</div>` +
    `<p class="feel" aria-live="polite"></p>` +
    `<div class="actions"><button type="button" class="primary" data-go>Choose a class →</button></div>`;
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

/** The class, picked once for the whole campaign: four tiles, and a note that the choice is final. */
export const classScreen = (root: HTMLElement, lock: (role: number) => void) => {
  let role: number | undefined;
  root.innerHTML =
    `<div class="classes" role="radiogroup" aria-label="Class">${CLASSES.map(
      r =>
        `<button type="button" role="radio" data-role="${r}"><canvas width="64" height="64"></canvas>` +
        `<strong>${TRAITS[r].name}</strong><em>${TRAITS[r].tag}</em>` +
        `<ul>${TRAITS[r].pros
          .slice(0, 3)
          .map(p => `<li>${esc(p)}</li>`)
          .join('')}</ul></button>`,
    ).join('')}</div>` +
    `<p class="final"><b>This choice is final.</b> The class cannot be changed until the tournament ends. On the moon, a marine or a ninja wears the astronaut’s suit and fights with the marine’s kit.</p>` +
    `<div class="actions"><button type="button" class="primary" data-go disabled>Pick a class</button></div>`;
  const tiles = [...root.querySelectorAll<HTMLButtonElement>('[role=radio]')];
  const go = root.querySelector<HTMLButtonElement>('[data-go]')!;
  tiles.forEach(t => {
    const r = +t.dataset.role!;
    paintTile(t.querySelector('canvas')!, r);
    t.addEventListener('click', () => {
      role = r;
      tiles.forEach(o => o.setAttribute('aria-checked', `${o == t}`));
      go.disabled = false;
      go.textContent = `Lock in the ${TRAITS[r].name.toLowerCase()}`;
    });
  });
  go.addEventListener('click', () => role !== undefined && lock(role));
};

/** The opening of the story, by class, over its picture. */
export const introScreen = (root: HTMLElement, role: number, next: () => void) => {
  root.innerHTML =
    frame(`intro-${TRAITS[role].name.toLowerCase()}`) +
    `<div class="story">${INTRO[role].map(p => `<p>${esc(p)}</p>`).join('')}</div>` +
    `<div class="actions"><button type="button" class="primary" data-go>The first challenge →</button></div>`;
  root.querySelector('[data-go]')!.addEventListener('click', next);
};
