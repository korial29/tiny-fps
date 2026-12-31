// The landing's leader (voice/leader/): his words for the own player's class, fetched and decoded behind the loading bar, or as
// the class changes, well before the round's first barge; and his body built (assault/leader/figure.ts), never in the frame he shows.
import { loadClasses } from '../classes/kit';
import { teamRgb } from '../flag/flag';
import { stepwise } from '../render/tasks';
import type { Audio } from '../sfx/audio';
import type { Chief } from '../voice/leader/chief';
import { loadWeapons } from '../weapons/kit';

/** The leaders built, by their colour too. */
const done = new Set<string>();
const built = async (faction: Chief['faction'], team: number) => {
  const key = `${faction} ${team}`;
  if (done.has(key)) {
    return;
  }
  done.add(key);
  const { warmLeader } = await import('../assault/leader/figure');
  await Promise.all([loadClasses(), loadWeapons()]);
  await new Promise<void>(r => stepwise(warmLeader(faction, teamRgb(team)), r));
};

/** Keeps `st.leader` the one of the class `role`: none for a class no faction sends. */
export const leads = async (
  st: { leader?: Chief },
  audio: Pick<Audio, 'load' | 'line'>,
  role: number,
  /** The own side, whose colour he wears; without one his body is left alone. */
  team?: number,
) => {
  const { createChief, leaderOf } = await import('../voice/leader/chief');
  const faction = leaderOf(role);
  if (faction !== st.leader?.faction) {
    st.leader = faction && createChief(audio, faction);
  }
  await Promise.all([st.leader?.ready, faction && team !== undefined && built(faction, team)]);
};
