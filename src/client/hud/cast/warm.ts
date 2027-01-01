// The character screen's (hud/lobby.ts) studio, its saved choice, and the warm-up of its first
// picture while the title page idles (the user, 2026-12-20: the picture took long to show). Each
// build is kept where every renderer finds it (memoized, render/shots.ts pictureSteps()), so the
// screen's own steps find them made and cost nothing.
import { ROLE, buildOf } from '../../../shared/kit';
import { MAPS, mapOf } from '../../../shared/maps';
import { SOME_MODES } from '../../../shared/mode';
import { build } from '../../../shared/world';
import type { World, WorldDef } from '../../../shared/world';
import { offered } from '../../survival/look';
import { loadClasses } from '../../classes/kit';
import { loadWeapons } from '../../weapons/kit';
import { pixelOn } from '../../options/pixel';
import { decor, loadPixel, pictureSteps } from '../../render';
import { createQueue } from '../../render/tasks';
import type { Cast } from '../lobby';

/** Where the last choice is kept, so the next visit starts with it. */
export const SAVED = 'tiny-fps-cast';

/** The choice the last visit kept, or none. */
export const loadCast = (): Partial<Cast> => {
  try {
    return JSON.parse(localStorage.getItem(SAVED) ?? '{}') as Partial<Cast>;
  } catch {
    return {};
  }
};

/**
 * The level a class's big picture draws him at (render/fill.ts): close (3) within CLOSE's 4 m, as
 * MENU_SHOT's 3.9 m; the Hunter's own shot stands back 4.6 m (render/portrait.ts), near (1).
 */
export const lodOf = (role: number) => (role === ROLE.HUNTER ? 1 : 3);

/** The pictures' studio: an empty one over the map `def`'s floor, under its sky. */
export const studioOf = (def: WorldDef): World =>
  build({
    ...{ name: def.name, sun: def.sun, sky: def.sky, fog: def.fog, gravity: def.gravity },
    ...{ helmets: def.helmets, armor: def.armor, teams: def.teams, floor: 0 },
    brushes: [def.brushes[0]],
  });

let warmed = false;

/**
 * Builds, a slice a task, what the character screen's first picture on the map `map` (a key of
 * MAPS or of SOME_MODES) needs: the classes', weapons' and pixel mode's chunks, the studio's look (Highline's
 * surfaces), then the saved class's picture builds (pictureSteps()). Once a visit; the title page
 * calls it once its menu is painted. Only the class the screen opens on: the others after its
 * first picture, as there.
 */
export const warmLobby = (map = 'highline') => {
  const def = Object.hasOwn(SOME_MODES, map) ? mapOf(map) : MAPS[map];
  if (warmed || !def) {
    return;
  }
  warmed = true;
  const was = loadCast();
  const roles = offered(def);
  const role = roles.includes(was.role ?? -1) ? was.role! : roles[0];
  const queue = createQueue();
  const look = decor(studioOf(def).def);
  void Promise.all([
    loadClasses(),
    loadWeapons(),
    pixelOn() ? loadPixel() : undefined,
    Promise.resolve(look),
  ]).then(
    ([, , , d]) =>
      queue.add([
        ...(d.city ? [d.city.surfacing] : []),
        ...pictureSteps(role, buildOf({ role, body: was.body }, def), lodOf(role)),
      ]),
    () => {},
  );
};
