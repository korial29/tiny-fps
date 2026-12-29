// The radio call that takes him out of the caves (docs/CAVES.md "The way out"; the user, 2026-12-29): his faction's
// mentor, who has found his signal as the enemy has, or the Terrans' pilot.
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

/** The Terrans' pilot, who comes down for him (the user, 2026-12-29: a Terran woman): drawn by the match, no mentor's picture. */
const PILOT = {
  who: 'Pilot Reyes',
  look: { role: ROLE.MARINE, body: 1, tone: 0, hair: 0 },
} as const;

export const callOf = (role: number): RadioCall => ({
  ...(role === ROLE.MARINE ? PILOT : { who: ADVISORS[role].name, face: radioFace(role) }),
  words: CALL[role],
  voice: CALL_VOICE[role],
});
