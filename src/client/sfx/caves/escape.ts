// The guards' chief gets away, beaten (the user, 2026-12-31), as it is heard: his last words, then his vanishing, from the
// scene's own clock. The scene gives its moments, scenes.ts plays the part as any other. How loud: mix.ts.
import type { Vec3 } from '../../mesh';
import { PARTING } from '../../voice/guard/parting';
import { GATHERS } from '../halberd/chief/vanish';
import { SOUND } from '../sounds';
import { CHIEF, ESCAPES } from './mix';
import type { Part } from './scenes';

export interface Escape {
  /** Seconds from the scene's start: his first word; he is gone. */
  line: number;
  vanish: number;
  /** Where he is, his feet, `t` s in. */
  at(t: number): Vec3;
}

export const escapePart = ({ line, vanish, at }: Escape): Part => ({
  // At its own speed: its blow is on the frame he is gone.
  cues: [[vanish - GATHERS, SOUND.CHIEF_VANISH, CHIEF, ESCAPES.vanish, 1]],
  at: (_who, t) => at(t),
  said: { ...PARTING, who: CHIEF, at: line, ...ESCAPES.line },
});
