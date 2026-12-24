// A proof of concept (2026-12-19), never shipped: a Ground Control-like tactics view over a real
// local bot match, and a key (Tab) that drops into the hero's own eyes and back. Lot 1 adds the
// tactics layer (tactics.ts): 3 squads a side of 4 (assault marines, ninja scouts, hunter heavies),
// orders, 3 control points, no respawn, an enemy commander. Since 2026-12-20 the page only reads
// its address and mounts the tactics (mount.ts), as another page may.
//
// ?map=highline|landfall|tranquility|seraphfall (Highline has its own points, the others get
// points between the bases) ?look=pixel|classic and ?art= as the game reads them (options/pixel.ts);
// P switches in play. ?seed= sets the match's draws (random by default),
// ?force=0,1,2 starts us with these squads (the squad types' indexes; for the pictures), ?view=hero starts in the
// hero's eyes.
// ?open=<seed> plays the open map of that seed (gen/open/, the user, 2026-12-22).
// Controls in the tactics view: the arrows or the window's edges pan, Q/E turn, the wheel zooms,
// the right button dragged turns and tilts (a squad selected: sets its move's facing), the middle
// one dragged pans. 1/2/3, a click on a marker or a box dragged with the left button select a
// squad (Shift+1/2/3 loads one from the bank while a slot is free, again: holds it); a right click on the ground moves it there (on a point: the point), on an enemy sends it
// at him; H holds, S stops, C takes cover, F cycles the formation (lot 1d: wedge, line, column,
// spread, circle, block), V switches aggressive and defensive, X falls back; 0 selects every squad,
// Shift with a click adds one; the command bar at the bottom (commands.ts) has the same orders. The hero plays in his squad meanwhile, driven by
// a bot. On a map with motor pools the vehicles are picked and ordered the same way (vehicles/),
// G the plane's patrol. Tab: the hero's eyes (his squad follows him), Tab again: back.
import { loadGenerators } from '../../src/shared/gen/load';
import { mountTactics } from './mount';

const q = new URLSearchParams(location.search);
const force = q.get('force')?.split(',').map(Number);
const open = q.has('open') ? Number(q.get('open')) : undefined;
if (open !== undefined) {
  await loadGenerators();
}
const match = mountTactics(document.body, {
  ...(q.has('map') ? { map: q.get('map')! } : {}),
  ...(q.has('seed') ? { seed: Number(q.get('seed')) } : {}),
  ...(open === undefined ? {} : { open }),
  ...(force ? { player: { force } } : {}),
  hero: q.get('view') === 'hero',
});

/** For the picture script: the camera, the mode and where the players are. */
(window as unknown as { rts: unknown }).rts = match.debug;
void match.ready.then(() => (document.title = 'READY'));
