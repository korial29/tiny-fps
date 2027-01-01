// What a cinematic does to his hands (docs/CAVES.md "Scenes", docs/JARL.md): his look stays where it was, his keys do
// nothing, and a new press of any key or button is one of USE's, which the host skips it by.
import { KEY } from '../../../shared/types';

export const createHold = () => {
  const ac = new AbortController();
  let pressed = false;
  let held: [yaw: number, pitch: number] | undefined;
  const press = (e: Event) => {
    pressed ||= !!held && !(e as KeyboardEvent).repeat;
  };
  for (const type of ['keydown', 'mousedown']) {
    document.addEventListener(type, press, { signal: ac.signal, capture: true });
  }
  return {
    /** The keys the next step sends: `keys`, or while `on` the presses alone. `look` is held meanwhile, and given back. */
    keys(keys: number, look: { yaw: number; pitch: number }, on: boolean): number {
      if (!on) {
        if (held) {
          [look.yaw, look.pitch] = held;
          held = undefined;
        }
        return keys;
      }
      held ??= [look.yaw, look.pitch];
      [look.yaw, look.pitch] = held;
      const out = pressed ? KEY.USE : 0;
      pressed = false;
      return out;
    },
    remove: () => ac.abort(),
  };
};
