// The radio call that takes him out of the caves (docs/CAVES.md "The way out"; the user, 2026-12-29): his faction's
// mentor, who has found his signal as the enemy has, or the Terrans' pilot.
import type { Pilot, RadioCall } from '../../../src/client/play/types';
import { evacVoice } from '../../../src/client/voice/evac/play';
import { pilotVoice } from '../../../src/client/voice/pilot/play';
import { ROLE } from '../../../src/shared/kit';
import { ADVISORS } from '../advisor/data';
import { radioFace } from '../advisor/portrait';
import { CALL, PRESS } from './words';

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

/** Who presses him at the ramp, by his class: the ship's pilot, Reyes or the Hyoko's, or the Krigare's mentor again (the user, 2026-12-30). */
const PRESSES: Readonly<
  Record<number, Pick<Pilot, 'who' | 'look'> & ReturnType<typeof pilotVoice>>
> = {
  [ROLE.MARINE]: { ...PILOT, ...pilotVoice('terran') },
  [ROLE.HUNTER]: { who: ADVISORS[ROLE.HUNTER].name, ...pilotVoice('krigare') },
  [ROLE.NINJA]: {
    who: 'Pilot Shiori',
    look: { role: ROLE.NINJA, body: 1, tone: 0, hair: 0 },
    ...pilotVoice('hyoko'),
  },
};

/** What is said at the ramp to one of the class `role`, and by whom; `face` is his mentor's picture, for one with no drawn face. */
export const pilotOf = (role: number, face?: RadioCall['face']): Pilot => {
  const { clips, ...pilot } = PRESSES[role];
  return {
    ...pilot,
    ...(!pilot.look && { face }),
    lines: PRESS[role].map((words, i) => ({ words, clip: clips[i] })),
  };
};

export const callOf = (role: number): RadioCall => {
  const face = role === ROLE.MARINE ? undefined : radioFace(role);
  return {
    ...(face ? { who: ADVISORS[role].name, face } : PILOT),
    words: CALL[role],
    voice: CALL_VOICE[role],
    pilot: pilotOf(role, face),
  };
};
