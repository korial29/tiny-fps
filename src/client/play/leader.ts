// The landing's leader (voice/leader/): his words for the own player's class, fetched and decoded behind the loading bar, or as
// the class changes, well before the round's first barge.
import type { Audio } from '../sfx/audio';
import type { Chief } from '../voice/leader/chief';

/** Keeps `st.leader` the one of the class `role`: none for a class no faction sends. */
export const leads = async (
  st: { leader?: Chief },
  audio: Pick<Audio, 'load' | 'line'>,
  role: number,
) => {
  const { createChief, leaderOf } = await import('../voice/leader/chief');
  const faction = leaderOf(role);
  if (faction !== st.leader?.faction) {
    st.leader = faction && createChief(audio, faction);
  }
  await st.leader?.ready;
};
