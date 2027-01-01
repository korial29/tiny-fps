// @vitest-environment jsdom
// A new conquest from its level to its map, through the caves (docs/CAVES.md): the page's own wiring
// (index.ts) on a fake game.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FACTIONS } from '../../src/client/conquest/data';
import { begin } from '../../src/client/conquest/state';
import { load, save } from '../../src/client/conquest/store';
import type { TinyFps } from '../../src/client';
import { loadProfile, saveProfile } from '../../src/client/profile/store';
import { END_SCREEN } from '../../src/shared/constants/core';
import { ROLE } from '../../src/shared/kit';
import { createConquest } from './index';
import { CALL } from './caves/words';
import type { Page } from './index';
import { frames, stub, unstub } from './narrator/fake';
import type * as Screens from './screens';
import type * as Load from './story/load';

vi.mock('../../src/local', () => ({ localSocket: () => ({}) }));
vi.mock('./story/load', async old => ({
  ...(await old<typeof Load>()),
  loadStory: () => new Promise(() => {}),
  prefetchStory: () => {},
}));

// The lettering and the planet need a real canvas.
vi.mock('./level-art', () => new Promise(() => {}));
vi.mock('./screens', async old => ({
  ...(await old<typeof Screens>()),
  mapScreen: () => ({ say() {}, brief() {}, map: { replay: () => Promise.resolve() } }),
}));

type Options = Parameters<Page['launch']>[0];

/** The page of a visit: what it shows, what it launched, and the game's events by hand. */
const visit = () => {
  const root = document.createElement('div');
  document.body.replaceChildren(root);
  const games: { options: Options; on: Record<string, () => void> }[] = [];
  let won = true;
  const at = () => (history.state as { n?: number } | null)?.n ?? 0;
  const change = () => void conquest.show((history.state as { camp: 'map' }).camp);
  const page: Page = {
    root,
    at,
    change,
    launch(options) {
      const on: Record<string, () => void> = {};
      games.push({ options, on });
      return {
        on: (e: string, f: () => void) => void (on[e] = f),
        result: () => ({ score: won ? [1, 0] : [0, 1], players: [] }),
        you: () => 1,
        players: () => [{ id: 1, team: 0, name: 'me' }],
        stars: () => 0,
        nemesis: () => undefined,
      } as unknown as TinyFps;
    },
    stage: () => root,
    leave: change,
    title: () => {},
    duck: () => {},
    build: 'test',
  };
  const conquest = createConquest(page);
  const click = (sel: string) => root.querySelector<HTMLElement>(sel)!.click();
  return {
    root,
    games,
    conquest,
    click,
    view: () => root.dataset.view,
    text: () => root.textContent!,
    /** The scene's button, or a press on a scene of the film, which has none. */
    go: () => click(root.querySelector('[data-go]') ? '[data-go]' : '.cine-band'),
    /** The match under way ends, won or lost, its end screen's time gone. */
    end: (w = true) => {
      won = w;
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      games.at(-1)!.on.end();
      vi.advanceTimersByTime(END_SCREEN * 1000);
      vi.useRealTimers();
    },
  };
};

beforeEach(() => {
  stub();
  localStorage.clear();
  vi.stubGlobal('scrollTo', () => {});
  history.replaceState(null, '');
});
afterEach(() => {
  unstub();
  document.body.replaceChildren();
});

/** A new conquest up to its first prologue page, by the level and the faction's own screens. */
const start = (role: number) => {
  const v = visit();
  v.conquest.open();
  expect(v.view()).toBe('level');
  v.go();
  v.root.querySelectorAll<HTMLElement>('.factions button')[FACTIONS.indexOf(role)].click();
  // A press while the world comes goes straight to it.
  v.click('.cine-band');
  v.go();
  expect(v.view()).toBe('home');
  return v;
};

/** From the first prologue page to the exile's. */
const toCaves = (v: ReturnType<typeof start>) => {
  for (const next of ['game', 'intro', 'escape']) {
    v.go();
    expect(v.view()).toBe(next);
  }
};

describe('a new conquest', () => {
  it.each(FACTIONS)('takes class %i through the caves to the mentor, then the map', role => {
    const v = start(role);
    toCaves(v);
    v.go();
    expect(v.games).toHaveLength(1);
    const { options } = v.games[0];
    expect(options).toMatchObject({ mode: 'survival', goal: 'escape', cast: false });
    v.end();
    expect(v.view()).toBe('promotion');
    expect(loadProfile().xp).toBe(150);
    expect(load()!.jailed).toBeUndefined();
    expect(load()!.turn).toBe(0);
    const tiles = [...v.root.querySelectorAll('.promotion strong')].map(e => e.textContent);
    expect(tiles).toEqual(
      role == ROLE.MARINE
        ? ['Private', 'Laser rifle + grenades', 'Helmet']
        : role == ROLE.NINJA
          ? ['Private', 'Shuriken', 'Helmet']
          : ['Private', 'Wrist laser', 'Helmet'],
    );
    v.go();
    expect(v.view()).toBe('welcome');
    v.go();
    expect(v.view()).toBe('map');
  });

  it('offers no way round the story (the user, 2026-12-29), which ends on the exile', () => {
    const v = start(ROLE.MARINE);
    expect(v.root.textContent).not.toMatch(/skip the story/i);
    toCaves(v);
    expect(v.root.textContent).toMatch(/too dangerous, too powerful/);
  });

  it('runs through its pictures by itself into the caves, with no button (the user, 2027-01-01)', () => {
    const v = start(ROLE.MARINE);
    for (const next of ['game', 'intro', 'escape']) {
      for (let s = 0; s < 120 && v.view() != next; s++) {
        frames(1);
      }
      expect(v.view()).toBe(next);
      expect(v.root.querySelectorAll('.cine-actions button')).toHaveLength(0);
    }
    expect(v.games).toHaveLength(0);
    frames(120);
    expect(v.games).toHaveLength(1);
  });

  it('goes on in the caves with a conquest saved in the jails, the level’s first design', () => {
    // Its save, as it was written then.
    const old = JSON.stringify({ ...begin(ROLE.NINJA, 1, 3), jailed: true });
    localStorage.setItem('tiny-fps-conquest', old);
    const v = visit();
    v.conquest.open();
    expect(v.view()).toBe('escape');
    v.go();
    expect(v.games).toHaveLength(1);
  });

  it('starts over from the film’s pause menu, for a faction picked by mistake, and they are still to do', () => {
    const v = start(ROLE.HUNTER);
    toCaves(v);
    dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' }));
    v.click('[data-again]');
    expect(v.view()).toBe('level');
    expect(load()).toBeUndefined();
    v.go();
    v.root.querySelectorAll<HTMLElement>('.factions button')[0].click();
    v.click('.cine-band');
    v.go();
    expect(load()!.jailed).toBe(true);
  });

  it('comes back to the caves after a reload in its middle, or a quit', () => {
    const v = start(ROLE.NINJA);
    toCaves(v);
    v.go();
    expect(v.games).toHaveLength(1);
    // The page is reloaded: the title page's card opens the conquest.
    const again = visit();
    again.conquest.open();
    expect(again.view()).toBe('escape');
    again.go();
    again.games[0].on.quit();
    expect(again.view()).toBe('escape');
    // Under the pause menu: the film does not take him straight back.
    frames(120);
    expect(again.games).toHaveLength(1);
    again.click('[data-resume]');
    expect(loadProfile().xp).toBe(0);
    expect(load()!.jailed).toBe(true);
    again.go();
    again.end();
    expect(again.view()).toBe('promotion');
  });

  it('has the caves won once he is aboard the ship: a page closed or left while it leaves keeps it', () => {
    const v = start(ROLE.HUNTER);
    toCaves(v);
    v.go();
    expect(v.games[0].options.call).toMatchObject({ who: 'Old chief', words: CALL[ROLE.HUNTER] });
    v.games[0].on.aboard();
    expect(load()!.jailed).toBeUndefined();
    expect(loadProfile().xp).toBe(150);
    v.games[0].on.quit();
    expect(v.view()).toBe('promotion');
    expect(loadProfile().xp).toBe(150);
  });

  it('gives a man of rank 2 or more a won match’s XP, and tells no weapon as new', () => {
    saveProfile({ xp: 2000 });
    const v = start(ROLE.MARINE);
    toCaves(v);
    v.go();
    v.end();
    expect(loadProfile().xp).toBe(2075);
    expect(v.root.querySelectorAll('.promotion li')).toHaveLength(1);
    expect(v.root.querySelector('.promotion')!.textContent).toContain('+75 XP');
  });

  it('never sends a conquest saved before them to the caves', () => {
    save(begin(ROLE.HUNTER, 1, 3));
    const v = visit();
    v.conquest.open();
    expect(v.view()).toBe('map');
  });
});
