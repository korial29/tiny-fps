// The roll of the squads over a match (the user, 2026-12-24, strictly as in Dune 2000: nobody
// brings a squad's fallen back). A squad with nobody up and nobody in flight is lost: off the field
// at once, its number and its slot free, its fighters' bodies free for a new squad (recruit.ts).
// The match's account still tells it, with its kills. No DOM (roll.test.ts).
import type { Squad } from './squads';

/** A squad lost, and the kills it made. */
export interface Loss {
  squad: Squad;
  kills: number;
}

export const createRoll = (o: {
  squads: () => Squad[];
  /** Each body's kills over the match, by id. */
  frags: () => ReadonlyMap<number, number>;
}) => {
  let lost: Loss[] = [];
  /** The kinds of the squads that joined each side since the drop, by team. */
  let came: number[][] = [[], []];
  /** The kills of each body that are not his present squad's: made in a squad lost since. */
  const before = new Map<number, number>();
  const own = (id: number) => (o.frags().get(id) ?? 0) - (before.get(id) ?? 0);
  const kills = (sq: Squad) => sq.ids.reduce((n, id) => n + own(id), 0);

  return {
    reset() {
      lost = [];
      came = [[], []];
      before.clear();
    },
    /** Takes the squads `there` says nobody is left of off the field. Whether any was. */
    strike(there: (sq: Squad) => boolean): boolean {
      const squads = o.squads();
      const gone = squads.filter(sq => !there(sq));
      for (const squad of gone) {
        lost.push({ squad, kills: kills(squad) });
        squads.splice(squads.indexOf(squad), 1);
        squad.ids.forEach(id => before.set(id, o.frags().get(id) ?? 0));
      }
      return gone.length > 0;
    },
    /** The squads lost this match, the first first. */
    lost: (): readonly Loss[] => lost,
    /** The kinds of the squads `team` lost, the first first. */
    lostKinds: (team: number): number[] =>
      lost.filter(l => l.squad.team === team).map(l => l.squad.type),
    kills,
    /** The lowest number free on `team`'s side for a new squad, and how many had it before. */
    place(team: number): { n: number; wave: number } {
      const taken = new Set(o.squads().flatMap(s => (s.team === team ? [s.n] : [])));
      let n = 0;
      while (taken.has(n)) {
        n++;
      }
      return { n, wave: lost.filter(l => l.squad.team === team && l.squad.n === n).length };
    },
    /** A new squad on the field, by side then number. */
    join(sq: Squad): void {
      o.squads().push(sq);
      o.squads().sort((a, b) => a.team - b.team || a.n - b.n);
      came[sq.team].push(sq.type);
    },
    /** The kinds of the squads that joined `team` since the drop. */
    came: (team: number): readonly number[] => came[team],
    /** Fighters `a` and `b` changed places (takeover.ts): each squad keeps the kills it made. */
    swap(a: number, b: number): void {
      const [x, y] = [own(a), own(b)];
      before.set(a, (o.frags().get(a) ?? 0) - y);
      before.set(b, (o.frags().get(b) ?? 0) - x);
    },
  };
};

export type Roll = ReturnType<typeof createRoll>;
