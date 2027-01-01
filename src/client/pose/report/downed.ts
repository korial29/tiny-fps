// The four bosses for a kill to be played on (moves.ts `on`; demo/shots/glory.ts, the tests): each as he
// waits, broken, for an execution, then through its lock and up again, told as snapshots tell it. He keeps
// his feet: his killer is put before him.
import { ACT, PHASE } from '../../../shared/boss/data';
import { DREAD_GIRTH } from '../../../shared/boss/dread/data';
import { EXEC } from '../../../shared/constants/health';
import type { BossState, PlayerState } from '../../../shared/types';
import { setAct, setPhase } from '../../dictator/state';
import { tellDread } from '../../dread/state';
import { tellJarl } from '../../jarl/state';
import { tellKaze } from '../../kaze/state';
import { setBoss } from '../../survival/look';
import { DREAD_MOVES } from './dread';
import { JARL_MOVES } from './jarl';
import { KAZE_MOVES } from './kaze';

export const DOWNED = ['jarl', 'dictator', 'dread', 'kaze'] as const;
export type Downed = (typeof DOWNED)[number];

/** How much further off than of a man his killer stands, metres (Kit.girth). */
export const girthOf = (kind: Downed) => (kind === 'dread' ? DREAD_GIRTH : 0);

/** Nobody is a boss any more. */
export const noneDowned = () => {
  setBoss(undefined);
  setPhase(0);
  setAct(ACT.FIGHT, 0);
  for (const tell of [tellJarl, tellDread, tellKaze]) {
    tell(undefined, undefined);
  }
};

/** The player `p` made `kind`, broken: `step(e)` after each tick, `e` from the lock's first, `lock` ticks long. */
export const downed = (kind: Downed, p: PlayerState, lock: number = EXEC.TICKS) => {
  noneDowned();
  setBoss(p.id, kind === 'dread' ? 'dreadnought' : kind === 'kaze' ? 'kazehime' : undefined);
  if (kind === 'dictator') {
    setPhase(PHASE.SABER);
    return (e: number) => {
      const up = e >= lock;
      setAct(up ? ACT.RISE : ACT.BROKEN, up ? Math.max(0, lock + 120 - e) : 0);
    };
  }
  const m = {
    jarl: JARL_MOVES.jarlexec,
    dread: DREAD_MOVES.dreadexec,
    kaze: KAZE_MOVES.kazeexec,
  }[kind];
  const { from } = m.killer!;
  const tells = { jarl: tellJarl, dread: tellDread, kaze: tellKaze }[kind];
  const word = (m.jarl ?? m.dread ?? m.kaze)!.word;
  Object.assign(p, {
    giant: kind === 'jarl',
    dread: kind === 'dread',
    kaze: kind === 'kaze',
    ground: true,
  });
  return (e: number) => {
    // A longer lock (a xeno's) holds him on his knees the longer.
    const k = from + (e < lock ? Math.min(e, EXEC.TICKS - 1) : e - lock + EXEC.TICKS);
    tells(p.id, { ...BLANK, ...word(Math.max(0, k), p) } as BossState);
  };
};
const BLANK = { wave: 0, left: 0, hp: 200, foe: -1, strikes: [], stones: 0, bursts: [] };
