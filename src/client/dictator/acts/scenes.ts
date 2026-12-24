// The Dictator's acts as he plays them (docs/BOSS.md), each a stance at a moment (moment.ts). A new
// act is one more file like kneel.ts and its line in SCENES.
import { ACT } from '../../../shared/boss/data';
import type { Body } from './body';
import { broken } from './broken';
import { executed } from './executed';
import { kneel } from './kneel';
import { EXECUTION } from './moment';
import type { Moment } from './moment';
import { rise } from './rise';

/** Each act's scene, by ACT; an act without one is his plain stance (FIGHT, and those still to come). */
export const SCENES: Partial<Record<number, (m: Moment) => Body>> = {
  [ACT.KNEEL]: kneel,
  [ACT.BROKEN]: broken,
  [ACT.RISE]: rise,
  [EXECUTION]: executed,
};
