// The conquest's story pictures, each its own lazy chunk (the user, 2026-12-20: the three intros at
// 960 x 360 came to 392 KB gzip in one file, all of it before the first cinematic). A screen loads
// its own picture with loadStory() and starts the next one's download with prefetchStory() while it
// shows. The data files beside this one are generated (python -m conquest --export, scripts/art).
import type { ModePicture } from '../../mode-art';
import type { ActorCels } from '../cinema/actors';
import type { StoryArt } from '../cinema/picture';
import { infiltration, infiltrationMoves } from './infiltration';
import { STORY_KEYS } from './keys';

/** One loader a picture: each `import()` is a chunk of its own. */
const LOADERS = {
  'intro-terran': () => import('./intro-terran'),
  'intro-hyoko': () => import('./intro-hyoko'),
  'intro-krigare': () => import('./intro-krigare'),
  // The exile, before the caves (the user, 2026-12-29).
  'exile-terran': () => import('./exile-terran'),
  'exile-hyoko': () => import('./exile-hyoko'),
  'exile-krigare': () => import('./exile-krigare'),
  // The prologue (the user, 2026-12-28): each faction at home, the Dictator's game, the mentors.
  'home-terran': () => import('./home-terran'),
  'home-hyoko': () => import('./home-hyoko'),
  'home-krigare': () => import('./home-krigare'),
  'dictator-game': () => import('./dictator-game'),
  'welcome-terran': () => import('./welcome-terran'),
  'welcome-hyoko': () => import('./welcome-hyoko'),
  'welcome-krigare': () => import('./welcome-krigare'),
  'advisor-terran': () => import('./advisor-terran'),
  'advisor-hyoko': () => import('./advisor-hyoko'),
  'advisor-krigare': () => import('./advisor-krigare'),
  'briefing-assault': () => import('./briefing-assault'),
  // The scenes with a faction's own fighters (the user, 2026-12-25); the Terrans have the first.
  'briefing-assault-krigare': () => import('./briefing-assault-krigare'),
  'briefing-assault-hyoko': () => import('./briefing-assault-hyoko'),
  'briefing-frontier': () => import('./briefing-frontier'),
  'briefing-frontier-krigare': () => import('./briefing-frontier-krigare'),
  'briefing-frontier-hyoko': () => import('./briefing-frontier-hyoko'),
  'briefing-defence': () => import('./briefing-defence'),
  'briefing-defence-krigare': () => import('./briefing-defence-krigare'),
  'briefing-defence-hyoko': () => import('./briefing-defence-hyoko'),
  'briefing-uprising': () => import('./briefing-uprising'),
  'briefing-raid': () => import('./briefing-raid'),
  'briefing-raid-krigare': () => import('./briefing-raid-krigare'),
  'briefing-raid-hyoko': () => import('./briefing-raid-hyoko'),
  // The night infiltration (the user, 2026-12-28): one scenery, a fighter a faction (infiltration.ts).
  'briefing-infiltration': infiltration('terran'),
  'briefing-infiltration-krigare': infiltration('krigare'),
  'briefing-infiltration-hyoko': infiltration('hyoko'),
  // The landing (the user, 2026-12-31): the faction's mentor on the frigate, the first barges under way.
  'briefing-landing': () => import('./briefing-landing'),
  'briefing-landing-krigare': () => import('./briefing-landing-krigare'),
  'briefing-landing-hyoko': () => import('./briefing-landing-hyoko'),
  'conquest-lost': () => import('./conquest-lost'),
  'the-palace': () => import('./the-palace'),
  // The Dictator beaten in his palace, one a faction (2026-12-20).
  'victory-terran': () => import('./victory-terran'),
  'victory-hyoko': () => import('./victory-hyoko'),
  'victory-krigare': () => import('./victory-krigare'),
};

/** The pictures whose figures move (the user, 2026-12-21): their poses, a chunk beside the picture's. */
const ACTORS: Partial<Record<keyof typeof LOADERS, () => Promise<ActorCels>>> = {
  'briefing-assault': () => import('./briefing-assault-actors').then(m => m.ACTORS),
  'briefing-assault-krigare': () => import('./briefing-assault-krigare-actors').then(m => m.ACTORS),
  'briefing-assault-hyoko': () => import('./briefing-assault-hyoko-actors').then(m => m.ACTORS),
  'briefing-defence': () => import('./briefing-defence-actors').then(m => m.ACTORS),
  'briefing-defence-krigare': () => import('./briefing-defence-krigare-actors').then(m => m.ACTORS),
  'briefing-defence-hyoko': () => import('./briefing-defence-hyoko-actors').then(m => m.ACTORS),
  'briefing-uprising': () => import('./briefing-uprising-actors').then(m => m.ACTORS),
  'briefing-frontier': () => import('./briefing-frontier-actors').then(m => m.ACTORS),
  'briefing-frontier-krigare': () =>
    import('./briefing-frontier-krigare-actors').then(m => m.ACTORS),
  'briefing-frontier-hyoko': () => import('./briefing-frontier-hyoko-actors').then(m => m.ACTORS),
  'briefing-raid': () => import('./briefing-raid-actors').then(m => m.ACTORS),
  'briefing-raid-krigare': () => import('./briefing-raid-krigare-actors').then(m => m.ACTORS),
  'briefing-raid-hyoko': () => import('./briefing-raid-hyoko-actors').then(m => m.ACTORS),
  'briefing-infiltration': infiltrationMoves('terran'),
  'briefing-infiltration-krigare': infiltrationMoves('krigare'),
  'briefing-infiltration-hyoko': infiltrationMoves('hyoko'),
  'victory-terran': () => import('./victory-terran-actors').then(m => m.ACTORS),
  'victory-hyoko': () => import('./victory-hyoko-actors').then(m => m.ACTORS),
  'victory-krigare': () => import('./victory-krigare-actors').then(m => m.ACTORS),
};

export type StoryName = keyof typeof LOADERS;

export const STORY_NAMES = Object.keys(LOADERS) as StoryName[];

/** The briefings' scenes, each with a picture every faction can show. */
type Scene = 'assault' | 'frontier' | 'defence' | 'uprising' | 'raid' | 'infiltration' | 'landing';

/** The picture of a briefing's `scene`: with the faction's own fighters where it has one, else the shared one. */
export const briefingArt = (scene: Scene, faction: string): StoryName => {
  const own = `briefing-${scene}-${faction}`;
  return STORY_NAMES.find(name => name == own) ?? `briefing-${scene}`;
};

/** A loaded picture: its keys, its pixels and its size. */
export type Story = StoryArt & { pick: ModePicture };

const loading = new Map<StoryName, Promise<Story>>();

/** The picture `name` with its keys and size, loaded once; a failed load is tried again next time. */
export const loadStory = (name: StoryName): Promise<Story> => {
  let p = loading.get(name);
  if (!p) {
    p = LOADERS[name]().then(m => ({
      STORY_KEYS,
      pick: m.PICTURE,
      size: m.SIZE,
      actors: ACTORS[name],
    }));
    p.catch(() => loading.delete(name));
    loading.set(name, p);
  }
  return p;
};

/** Starts loading the pictures a screen may lead to, without waiting or failing. */
export const prefetchStory = (...names: StoryName[]) => {
  for (const name of names) {
    loadStory(name).catch(() => {});
  }
};
