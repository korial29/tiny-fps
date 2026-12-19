// The screens that begin a campaign: the bots' level, the class, then the story's opening.
import { LEVELS, FEEL } from '../lobby/labels';
import { FACTION_COLOURS, FACTION_NAMES, FACTIONS, SKILLS } from '../../src/client/conquest/data';
import { drawCrest } from './crest';
import { TRAITS } from '../../src/client/hud/lobby';
import { FACTION_INTRO } from './story';
import { esc } from './frame';
import { showPicture } from './cinema/picture';
import type { Stage } from './cinema/stage';

/** The default level: a fight, not a wall. */
export const DEFAULT_SKILL = 2;

/** The bots' level: 8 choices, one text for the pair next to it (FEEL), and the way on. */
export const levelScreen = (stage: Stage, pick: (skill: number) => void) => {
  let skill = DEFAULT_SKILL;
  stage.frame.innerHTML =
    `<div class="cine-panel"><div class="levels" role="radiogroup" aria-label="Bot level">${LEVELS.map(
      (n, i) => `<button type="button" role="radio" data-i="${i}">${n}</button>`,
    ).join('')}</div>` + `<p class="feel" aria-live="polite"></p></div>`;
  stage.say([
    'Every bot you meet, ally or foe, plays at this level for the whole conquest. You cannot change it later.',
  ]);
  stage.actions.innerHTML = `<button type="button" class="primary" data-go>Choose a faction →</button>`;
  const buttons = [...stage.frame.querySelectorAll<HTMLButtonElement>('[role=radio]')];
  const show = () => {
    buttons.forEach((b, i) => b.setAttribute('aria-checked', `${i == skill}`));
    stage.frame.querySelector('.feel')!.textContent = `${LEVELS[skill]}. ${FEEL[skill >> 1]}`;
  };
  buttons.forEach((b, i) =>
    b.addEventListener('click', () => {
      skill = i;
      show();
    }),
  );
  stage.next = () => pick(skill);
  stage.actions.querySelector('[data-go]')!.addEventListener('click', () => pick(skill));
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

/** The opening of the story, by faction, over its picture (scripts/art/conquest; the three are 46 KB gzip, loaded on demand). */
export const introScreen = (stage: Stage, role: number, next: () => void) => {
  stage.own(
    showPicture(
      stage.frame,
      `The ${FACTION_NAMES[role]} brought before the Dictator`,
      () =>
        import('./story-art').then(a => {
          const k = FACTIONS.indexOf(role);
          // The Krigare intro is the realistic pilot at its own size (the user, 2026-12-19).
          const [w, h] = [undefined, undefined, a.KRIGARE_SIZE][k] ?? [a.STORY_W, a.STORY_H];
          return { ...a, pick: [a.TERRAN, a.HYOKO, a.KRIGARE][k], STORY_W: w, STORY_H: h };
        }),
      `intro-${factionKey(role)}`,
    ),
  );
  stage.say(FACTION_INTRO[role]);
  stage.actions.innerHTML = `<button type="button" class="primary" data-go>To the map →</button>`;
  stage.next = next;
  stage.actions.querySelector('[data-go]')!.addEventListener('click', next);
};
