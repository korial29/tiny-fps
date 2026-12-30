// What the caves' warm-up tests share (src/client/caves/cast/warm*.test.ts). Three files, each with the warm steps its own checks
// stand on: in one file, the whole warm-up and the four checks took 19.3 s on an idle Mac, and the hook passed its 60 s on a shared CI runner
// (#1226, 2026-12-30).
import { CAVES_MAP } from '../src/shared/caves/data';
import { loadCaves } from '../src/shared/caves/load';
import { mapOf } from '../src/shared/maps';
import { build } from '../src/shared/world';
import { shaped } from '../src/client/body/glove';
import { loadCavesKit } from '../src/client/caves/kit';
import { filled, used } from '../src/client/render/store';
import { through, warmSteps } from '../src/client/render/shots';
import { setLook } from '../src/client/survival/look';
import { loadWeapons } from '../src/client/weapons/kit';

/** The caves, loaded as a match loads them: their map and its world. */
export const openCaves = async () => {
  await loadCaves();
  await loadWeapons();
  await loadCavesKit();
  const def = mapOf(CAVES_MAP);
  const world = build(def);
  setLook('survival');
  return { def, world };
};

/**
 * What every match warms (play/entry.ts), but the own body's close pieces (no check draws them, 3 s): a step less here can
 * only leave a check more to find.
 */
export const warmMatch = (def: ReturnType<typeof mapOf>) =>
  warmSteps(undefined, false, def).forEach(through);

/**
 * What `draw` built, said by `what`: nothing when all of it was there. The `hands` of a rising zombie are left out: a step
 * of their curl is 2 to 5 ms in Node, and all of them in the squad's skins some 100 MB.
 */
export const built = (what: string, draw: () => void, hands = true): string[] => {
  const was = [filled, used, shaped];
  draw();
  const now = [filled, used, hands ? shaped : was[2]].map((v, i) => v - was[i]);
  return now.some(Boolean) ? [`${what}: ${now.join(' ')}`] : [];
};
