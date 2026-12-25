// The Dictator's acts as he plays them (docs/BOSS.md), each a stance at a moment (moment.ts). A new
// act is one more file like kneel.ts and its line in SCENES.
import { ACT } from '../../../shared/boss/data';
import { aim, charge } from './charge';
import type { Body } from './body';
import { broken } from './broken';
import { dropped } from './dropped';
import { executed } from './executed';
import { heavy, rest, windup } from './heavy';
import { kneel } from './kneel';
import { EXECUTION } from './moment';
import type { Moment } from './moment';
import { raise } from './raise';
import { rise } from './rise';
import { gather, orbs } from './shell';
import { cast, hover, sink } from './storm';

/** Each act's scene, by ACT; an act without one is his plain stance (FIGHT). */
export const SCENES: Partial<Record<number, (m: Moment) => Body>> = {
  [ACT.REST]: rest,
  [ACT.WINDUP]: windup,
  [ACT.HEAVY]: heavy,
  [ACT.CHARGE]: charge,
  [ACT.KNEEL]: dropped(kneel),
  [ACT.BROKEN]: dropped(broken),
  [ACT.RISE]: m => (m.shelled ? raise(m) : rise(m)),
  [ACT.HOVER]: hover,
  [ACT.CAST]: cast,
  [ACT.SINK]: sink,
  [ACT.AIM]: aim,
  // In his shell of stones: his throws, the light gathered.
  [ACT.ORBS]: orbs,
  [ACT.GATHER]: gather,
  [EXECUTION]: executed,
};
