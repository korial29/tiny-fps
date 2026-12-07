// The stations' look drawn each frame, loaded with the chunks of the maps that have one
// (moonscape/tranquility.ts, landfall/landfall.ts) and reached through Decor.station: the red button
// and its beacons or the bunker's terminal screen (button.ts), and the lamps (lamps.ts).
import type { StationDef } from '../../shared/station';
import type { Vec3 } from '../mesh';
import type { Light } from '../render/lights';
import { createButton } from './button';
import type { Button } from './button';
import { lamps } from './lamps';

/** What a station's map chunk brings to the match: its button, made once, and its lamps each frame. */
export interface StationLook {
  button: (def: StationDef) => Button;
  lamps: (def: StationDef, eye: Vec3, alarm: boolean, t: number) => Light[];
}

export const STATION: StationLook = { button: createButton, lamps };
