// The pilot at the ramp (docs/CAVES.md "The way out"; the user, 2026-12-30): the ship is down, he is not aboard, and she
// begs him in, panicked: a line as the ramp falls, two more after it, then nothing. Cut the moment he boards.
import type { CavesWire } from '../../shared/caves/state';
import { pixelsOf } from '../hud/comm';
import type { Pilot, RadioCall } from '../play/types';
import type { Line } from './call';
import { PRESS } from './pilot.data';
import { createSince } from './ship/arrival';

/** He, this frame, `t` seconds on the page's clock. */
export interface Him {
  t: number;
  aboard: boolean;
  down: boolean;
}

/** The caller's painted face once it is in, its pixels read as the match loads, not in the frame he speaks. */
export const painted = (face: RadioCall['face']): (() => CanvasImageSource | undefined) => {
  let his: CanvasImageSource | undefined;
  face?.then(
    got => {
      pixelsOf(got);
      his = got;
    },
    () => {},
  );
  return () => his;
};

/**
 * Sees each frame's caves. Each line is said once a match: his death holds back the next till he is on his feet, and
 * starts none again. A page that joins once the first was due hears none.
 */
export const createPilot = (
  { who, face, look, sprite, lines }: Pilot,
  { hud, audio }: Line,
  drawn?: () => CanvasImageSource | undefined,
) => {
  void audio.load(sprite);
  const his = painted(face);
  const clock = createSince();
  /** The next line, once the caves have been seen; when it is due, by that clock. */
  let next: number | undefined;
  let due: number = PRESS.from;
  let cut: (() => void) | undefined;
  return (now: CavesWire, { t, aboard, down }: Him) => {
    const since = clock(now, t);
    if (aboard) {
      cut?.();
      cut = undefined;
      next = lines.length;
      return;
    }
    next ??= since !== undefined && since > due ? lines.length : 0;
    if (since === undefined || since < due || down || next >= lines.length) {
      return;
    }
    const { words, clip } = lines[next++];
    due = since + PRESS.apart;
    hud.comm(who, 0, clip[1], his() ?? (look && drawn?.()), words);
    cut = audio.line(sprite, clip, undefined, PRESS.db, 1, true) || undefined;
  };
};
