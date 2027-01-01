// The renderer, the world and what stands in it, built once at load.
import type { Crest } from '../../src/client/emblem/crests';
import { createRenderer, decor } from '../../src/client/render';
import { warmHunter } from '../../src/client/soldier/hunter';
import { build } from '../../src/shared/world';
import { KITS, ROLE } from '../../src/shared/kit';
import { MOVES } from '../../src/client/pose/report/moves';
import { yard } from '../../src/client/pose/report/yard';
import { withKit } from '../shots-kit';
import { SQUAD_COLORS, squadOf } from '../shots-squad';
import { createChampion } from '../shots-champion';
import { pinOf } from '../shots-pins';
import { KILLER, crown } from '../shots-boss';
import { dreadReady } from '../shots-dread';
import { kazeReady } from '../shots-kaze';
import { evacReady } from '../shots-evac';
import { jarlLit, jarlReady } from '../shots-jarl';
import { guardReady } from '../shots-guard';
import { loadCavesKit } from '../shots-hang';
import { airy, markable, peopled, rainy } from '../shots-marks';
import { createGunShots } from '../shots-gun';
import { setLook } from '../../src/client/options/pixel';
import { createTracer } from '../../src/client/beams';
import { createKillCam } from '../../src/client/play/killcam';
import { createDeathCam, createSuffering, zombieKit } from '../shots-survival';
import { cfg, color, w, h } from './config';
import { scarred } from '../shots-guard';
import { ledAt } from '../shots-wave';
import { st, id, foeId, RISER, LEECH } from './state';
import { shotDef } from './map';

export const canvas = document.getElementById('gl') as HTMLCanvasElement;
canvas.width = w;
canvas.height = h;
canvas.style.width = `${w}px`;
canvas.style.height = `${h}px`;
export const played = cfg.move === undefined ? undefined : MOVES[cfg.move];
if (cfg.move !== undefined && !played) {
  throw new Error(`unknown move ${cfg.move}`);
}
// The brood's moves under a ceiling, played in the yard: their code comes with the caves' scenery.
if (cfg.move?.startsWith('hang')) {
  await loadCavesKit?.();
}
// A played move runs in the pose-report yard, dressed as the chosen map dresses its runners: the
// armour, kit and helmets are the world's flags (fill.ts), so without them a move draws a bare suit.
// What a scenery's builder reads of the render (the landing's wire, beachhead/wire/).
setLook(cfg.pixel ? 'pixel' : 'classic');

export const world = played || cfg.yard ? withKit(yard, shotDef) : build(shotDef);
/** The fighters standing in the map (Config.squad, shots-squad.ts). */
export const squad = squadOf(world, cfg.squad);
if (cfg.lead) {
  Object.assign(squad[ledAt(cfg)], { halberd: true, blade: true });
}
const crest = (role?: number): Crest => (role === undefined ? [] : [role]);
const drawn = await decor(
  world.def,
  ...(cfg.holder === undefined && cfg.faction === undefined
    ? []
    : [[crest(cfg.faction), crest(cfg.holder)] as const]),
);
export const rd = createRenderer(
  canvas,
  world,
  cfg.guard ? scarred(drawn) : cfg.jarl ? jarlLit(drawn) : drawn,
);
/** The landing's bunker guns (Fly.gun), on a map with its places. */
export const guns = world.def.assault && createGunShots(world);
if (cfg.pixel) {
  // In place before the page says it is ready. A tree from before the mode has no such call.
  await (rd as Partial<typeof rd>).pixel?.(true);
}
if (cfg.shadows) {
  // A tree from before has no such call: its shadows are the standard ones.
  (rd as Partial<typeof rd>).shadows?.(cfg.shadows);
}
if (cfg.aa) {
  // A tree from before the option has no such call: it draws its own.
  await (rd as Partial<typeof rd>).aa?.(cfg.aa);
}
/** Where the cameras' own marks of shots are laid (Fly.marks). */
export const marks = await markable(rd, cfg);
await airy(rd, cfg);
await rainy(rd, cfg);
export const fauna = await peopled(rd, cfg);
if (st.role === ROLE.HUNTER) {
  warmHunter();
}

/** The runner's kit: his class's, or a zombie's (the xeno's claws, as a match gives it). */
export const kitOf = () =>
  cfg.kind === 'zombie' && zombieKit ? zombieKit(KITS[ROLE.XENO]) : KITS[st.role!];
if (cfg.boss !== undefined) {
  crown(rd, id, cfg.boss);
}
await evacReady(cfg);
await jarlReady(cfg);
await guardReady(cfg, id);
await dreadReady(cfg);
await kazeReady(cfg);
/** The `zap` foe as a capital's champion (cfg.zap.champion): in gold, his tag and bar over him. */
export const champ = cfg.zap?.champion;
export const champion = champ && createChampion(canvas, rd, world, id + 3, champ.rank, '#3b6be2');
/** A fixed pose laid over the runner (cfg.pin, shots-pins.ts). */
export const pin = cfg.pin === undefined ? undefined : pinOf(cfg.pin);
export const sparks = cfg.kind || cfg.rise ? createTracer() : undefined;
/** The kill camera a glory kill's victim watches it with (play/victim/, camera.ts in a match). */
export const killcam = createKillCam(world);
/** Its shot of the fists' kill, held on his fall. */
export const suffering = createSuffering?.(() => true);
export const deathcam = createDeathCam?.(world);

export const colors = new Map([
  [id, color],
  [foeId, '#3b6be2'],
  [RISER, color],
  [LEECH, '#ff3d4f'],
  [KILLER, '#ff3d4f'],
  ...squad.map((p, i): [number, string] => [p.id, SQUAD_COLORS[cfg.squad![i][3]]]),
]);
