// The duels between the classes' armies: a quick check of the harness (test/duel/), and the bench of
// `npm run duel`, on demand only (docs/BOTS.md#duels).
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CLASSES, DEFAULTS, DUEL_MAPS, PAIRS, SQUADS } from '../../../../test/duel/data';
import type { ClassName, SquadsName } from '../../../../test/duel/data';
import { fight } from '../../../../test/duel/fight';
import { plan, series, table } from '../../../../test/duel/series';
import { armyOf } from './army';

const env = process.env;
const FIGHTS = Number(env.DUEL ?? 0);

const setOf = (one: ClassName, two: ClassName, rank: number) =>
  [armyOf(CLASSES[one], rank), armyOf(CLASSES[two], rank)] as const;

describe('a duel', () => {
  const o = {
    fights: 2,
    maps: ['highline'],
    seed: 5,
    armies: setOf('marine', 'marine', 7),
    force: SQUADS.assault,
  };

  it('is planned twice a seed, the sides swapped', () => {
    expect(plan(o).map(d => [d.seed, d.swap])).toEqual([
      [5, false],
      [5, true],
    ]);
  });

  it('ends, is the same again from its seed, and mirrored between equals when swapped', () => {
    const [first, swapped] = plan(o);
    const d = fight(first);
    expect(d.seconds).toBeLessThanOrEqual(60);
    // Everyone up or down, and the winner has more fighters up.
    expect(d.up.map((up, i) => up + d.lost[i].reduce((a, b) => a + (b ?? 0), 0))).toEqual([8, 8]);
    expect(Math.sign(d.up[0] - d.up[1])).toBe(d.winner < 0 ? 0 : 1 - 2 * d.winner);
    expect(d.kills.length).toBeGreaterThan(0);
    expect(fight(first)).toEqual(d);
    const s = fight(swapped);
    expect(s.up).toEqual([...d.up].reverse());
    expect(s.kills).toEqual(d.kills.map(k => ({ ...k, army: 1 - k.army })));
  });
});

/** `name` among the keys of `among`, or an error that lists them. */
const oneOf = <K extends string>(name: string, among: Record<K, unknown>): K => {
  if (!(name in among)) {
    throw new Error(`${name}: one of ${Object.keys(among).join(', ')}`);
  }
  return name as K;
};

describe.skipIf(!FIGHTS)('the duels of the classes', () => {
  const pairs = env.DUEL_PAIR
    ? [env.DUEL_PAIR.split('-').map(c => oneOf(c, CLASSES)) as [ClassName, ClassName]]
    : PAIRS;
  const squads: SquadsName = oneOf(env.DUEL_SQUAD || 'army', SQUADS);
  const rank = Number(env.DUEL_RANK || DEFAULTS.rank);
  const seed = Number(env.DUEL_SEED || DEFAULTS.seed);
  const maps = env.DUEL_MAP ? [env.DUEL_MAP] : DUEL_MAPS;
  const results: Record<string, unknown> = {};

  it.each(pairs)(
    '%s against %s',
    (one, two) => {
      const armies = setOf(one, two, rank);
      const duels = series({ fights: FIGHTS, maps, seed, armies, force: SQUADS[squads] });
      process.stdout.write(`\n${table(duels, [one, two], armies)}\n`);
      results[`${one}-${two}`] = duels;
      const out = env.DUEL_OUT || 'node_modules/.cache/duel.json';
      mkdirSync(dirname(out), { recursive: true });
      writeFileSync(out, JSON.stringify({ fights: FIGHTS, squads, rank, seed, maps, results }));
    },
    3_600_000,
  );
});
