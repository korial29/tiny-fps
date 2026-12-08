// The city round a map's brushes, as Highline's chunk draws it (highline.ts, Decor.city): its
// buildings deepened down to the street (street.ts), the skyline round them (skyline.ts). The
// physics knows only the map's own brushes.
import type { World } from '../../shared/world';
import { skyline } from './skyline';
import { deepen } from './street';

/** The world as it is drawn: its buildings down to the street, and a city around them. The physics knows only `world`. */
export const city = (world: World): World => ({
  ...world,
  def: { ...world.def, brushes: [...deepen(world.def), ...skyline(world.def)] },
});
