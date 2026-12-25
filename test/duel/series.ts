// A pair's fights, each seed played twice with the sides swapped so that seat and ground cancel, and
// the line of figures they come to.
import { ARM } from '../../src/shared/protocol/arm';
import type { Kinds } from '../../src/shared/tactics/data';
import { BLOCK } from './data';
import { fight } from './fight';
import type { Duel, DuelOptions } from './fight';

export interface SeriesOptions extends Pick<DuelOptions, 'armies' | 'force'> {
  /** Fights, an even number: two a seed. */
  fights: number;
  maps: readonly string[];
  seed: number;
}

/** The options of a series' fights, in order. */
export const plan = ({ fights, maps, seed, armies, force }: SeriesOptions): DuelOptions[] =>
  Array.from({ length: Math.ceil(fights / 2) }, (_, n) => {
    const block = Math.floor(n / BLOCK);
    const map = maps[block % maps.length];
    return [false, true].map(swap => ({
      map,
      open: seed + block,
      seed: seed + n,
      armies,
      force,
      swap,
    }));
  }).flat();

export const series = (o: SeriesOptions): Duel[] => plan(o).map(fight);

const sum = (v: readonly number[]) => v.reduce((a, b) => a + b, 0);
const ARM_NAMES = Object.fromEntries(
  Object.entries(ARM).map(([name, id]) => [id, name.toLowerCase().replaceAll('_', ' ')]),
) as Record<number, string>;

/** An army's kills for each of its fighters down, squad by squad, and its weapons' share of them. */
const armyLines = (duels: readonly Duel[], army: number, name: string, kinds: Kinds): string[] => {
  const kills = duels.flatMap(d => d.kills.filter(k => k.army === army));
  const squads = kinds.flatMap((k, i) => {
    const lost = sum(duels.map(d => d.lost[army][i] ?? 0));
    const got = kills.filter(q => q.kind === i).length;
    return lost + got ? [`${k.name} ${got}/${lost} ${(got / Math.max(1, lost)).toFixed(2)}`] : [];
  });
  const arms = [...new Set(kills.map(k => k.arm))]
    .map(arm => ({ arm, n: kills.filter(k => k.arm === arm).length }))
    .sort((a, b) => b.n - a.n || a.arm - b.arm)
    .map(({ arm, n }) => `${ARM_NAMES[arm]} ${Math.round((100 * n) / kills.length)} %`);
  return [
    `  ${name}: kills/losses ${squads.join(', ')}`,
    `  ${' '.repeat(name.length)}  ${arms.join(', ')}`,
  ];
};

/** The first army's share of the wins, a draw half a win, and its standard error, both in %. */
export const winRate = (duels: readonly Duel[]): [rate: number, error: number] => {
  const p = sum(duels.map(d => (d.winner < 0 ? 0.5 : +!d.winner))) / duels.length;
  return [100 * p, 100 * Math.sqrt((p * (1 - p)) / duels.length)];
};

/** The first army's kills for each of the second's. */
export const killRatio = (duels: readonly Duel[]): number => {
  const [a, b] = [0, 1].map(i => sum(duels.map(d => d.kills.filter(k => k.army === i).length)));
  return a / Math.max(1, b);
};

/** A pair's table. */
export const table = (
  duels: readonly Duel[],
  names: readonly [string, string],
  armies: readonly [Kinds, Kinds],
): string => {
  const [rate, error] = winRate(duels);
  const lengths = duels.map(d => d.seconds).sort((a, b) => a - b);
  return [
    `${names[0]} against ${names[1]}: ${duels.length} fights, ${names[0]} wins ${rate.toFixed(1)} % (error ${error.toFixed(1)}), ` +
      `kill ratio ${killRatio(duels).toFixed(2)}, median ${lengths[lengths.length >> 1].toFixed(0)} s`,
    ...names.flatMap((name, i) => armyLines(duels, i, name, armies[i])),
  ].join('\n');
};
