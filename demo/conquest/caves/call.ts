// The radio call that takes him out of the caves (docs/CAVES.md "The way out"; the user, 2026-12-29): his faction's
// mentor, who has found his signal as the enemy has.
import type { RadioCall } from '../../../src/client/play/types';
import { evacVoice } from '../../../src/client/voice/evac/play';
import { ROLE } from '../../../src/shared/kit';
import { ADVISORS } from '../advisor/data';
import { radioFace } from '../advisor/portrait';
import { CALL } from './words';

/** The mentors' voices for the call, by the faction's class: a lazy sprite and the clip in it, whose length the screen keeps to. */
export const CALL_VOICE: Readonly<Record<number, RadioCall['voice']>> = {
  [ROLE.MARINE]: evacVoice('terran'),
  [ROLE.HUNTER]: evacVoice('krigare'),
  [ROLE.NINJA]: evacVoice('hyoko'),
};

export const callOf = (role: number): RadioCall => ({
  who: ADVISORS[role].name,
  words: CALL[role],
  face: radioFace(role),
  voice: CALL_VOICE[role],
});
