// A wave of the Dictator's guards (Config.wave): the page's fighters (Config.squad), all of them guards with their halberds, each at what
// a camera has him do (Fly.wave), by the page's clock. A tree from before the palace had them draws them as its match would.
import { ATTACK } from '../src/shared/halberd';
import { ATTACKS } from '../src/shared/halberd/data';
import { DOWN_TICKS } from '../src/shared/constants/guns';
import { felled } from '../src/shared/gun';
import { FALL } from '../src/shared/types';
import type { PlayerState } from '../src/shared/types';
import type { Act, Config, Fly } from './shots-types';

/** Metres a second they run at. */
const RUN = 5;
/** Seconds they stand before they are shot. */
const SHOT = 0.3;

/** Metres under the floor the chief waits where a camera does not have him. */
const AWAY = 60;

/** Which of the page's fighters is their chief (Config.lead). */
export const ledAt = ({ lead }: Pick<Config, 'lead'>): number =>
  typeof lead === 'number' ? lead : 0;

/** `p`, at `home` as the act starts, `seconds` into it. */
const playing = (p: PlayerState, home: PlayerState, act: Act, seconds: number): void => {
  const t = Math.round(seconds * 60);
  Object.assign(p, home, {
    ...{ halberd: true, blade: true, wield: true, swing: 0, hp: 10, down: 0 },
    ...{ vx: 0, vz: 0, fell: 0 },
  });
  if (act === 'run') {
    // Where the page put him half a second in, on his way since.
    const [dx, dz] = [-Math.sin(home.yaw), -Math.cos(home.yaw)];
    const far = RUN * (seconds - 0.5);
    Object.assign(p, { vx: dx * RUN, vz: dz * RUN, x: home.x + dx * far, z: home.z + dz * far });
  } else if (act === 'thrust' || act === 'swing') {
    const cut = act === 'thrust' ? ATTACK.THRUST : ATTACK.SWING;
    Object.assign(p, { cut, swing: Math.max(0, ATTACKS[cut].ticks - t) });
  } else if (act === 'dead' && seconds >= SHOT) {
    const down = Math.max(1, DOWN_TICKS - (t - SHOT * 60));
    const fell = felled(FALL.STRUCK, Math.sin(home.yaw), Math.cos(home.yaw));
    Object.assign(p, { hp: 0, wield: false, down, fell });
  }
};

/** What a fighter's state is at every frame before his act: on guard where the page put him. */
const homes = new Map<number, PlayerState>();

/** The guards `squad` told `seconds` into the camera's act; the same order over them, again from the first. */
export const waveAt = (wave: Fly['wave'], squad: PlayerState[], seconds: number): void => {
  if (!wave) {
    return;
  }
  squad.forEach((p, i) => {
    const home = homes.get(p.id) ?? { ...p };
    homes.set(p.id, home);
    playing(p, home, wave[i % wave.length], seconds);
  });
};

/** Their chief at `seconds` where the camera has him; under the floor where it has not. */
export const captainAt = (
  { wave, captain }: Pick<Fly, 'wave' | 'captain'>,
  p: PlayerState,
  seconds: number,
): void => {
  if (captain) {
    const [x, y, z] = captain.at;
    const yaw = (captain.deg * Math.PI) / 180;
    playing(p, { ...p, x, y, z, yaw }, captain.act ?? 'stand', seconds);
  } else if (wave) {
    p.y = -AWAY;
  }
};
