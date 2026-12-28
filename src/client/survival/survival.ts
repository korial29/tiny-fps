// Survival's crawlers and zombies, the chunk loaded for that game alone (kit.ts loadBrood()),
// gathered from the files that declare it. Nothing in the entry, the classes' or the weapons'
// chunk imports this file but as a type: whatever is reached only through here stays in this chunk. Who is a
// crawler or a zombie (crawler/kin.ts) and the simulation (shared/survival/) stay in the entry.
import { createDeathCam } from '../play/victim/death';
import { createLeapCries } from './crawler/cry';
import { HUNTER_HOLD } from './crawler/data';
import { clinging } from './crawler/model';
import { clutching, struggle } from './crawler/struggle';
import { createHorde } from './horde';
import { riseFrom } from './rise/phases';
import { talonsAt, twitching } from './rise/rise';
import { rouse } from './rise/rouse';
import { warmBrood } from './warm';

export const brood = {
  // The crawlers, the ones on the zombies' heads and the bursts, in a frame's vertices
  // (render/fill.ts).
  createHorde,
  // It on the body it climbs, in the caves' scene (caves/cast/).
  clinging,
  // A crawler's victim fighting it off, his hands on it (soldier/stance.ts, animate.ts).
  clutching,
  HUNTER_HOLD,
  struggle,
  // A zombie getting up from the body it took, its hands and talons (soldier/animate.ts,
  // stance.ts, talons.ts).
  riseFrom,
  rouse,
  talonsAt,
  twitching,
  // The victim's camera (play/parts.ts) and the crawlers' cries as they leap (combat/state.ts).
  createDeathCam,
  createLeapCries,
  // What the first crawler, latch, rise and burst need built, at load (play/entry.ts).
  warmBrood,
};

export type Brood = typeof brood;
