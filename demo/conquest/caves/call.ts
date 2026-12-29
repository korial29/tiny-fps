// The radio call that takes him out of the caves (docs/CAVES.md "The way out"; the user, 2026-12-29): his faction's
// mentor, who has found his signal as the enemy has.
import type { RadioCall } from '../../../src/client/play/types';
import { ADVISORS } from '../advisor/data';
import { radioFace } from '../advisor/portrait';
import { CALL } from './words';

/**
 * The mentors' voices for the call, by the faction's class: a lazy sprite and the clip in it. None yet: the sound
 * designer's clips go here, and the screen then keeps to their length.
 */
export const CALL_VOICE: Readonly<Record<number, RadioCall['voice']>> = {};

export const callOf = (role: number): RadioCall => ({
  who: ADVISORS[role].name,
  words: CALL[role],
  face: radioFace(role),
  voice: CALL_VOICE[role],
});
