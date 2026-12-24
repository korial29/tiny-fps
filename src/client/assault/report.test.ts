// The mounted guns heard (assault/report.ts): a shot a kick, one tail a burst, the steam once.
import { describe, expect, it } from 'vitest';
import { SOUND } from '../sfx/sounds';
import type { Vec3 } from '../mesh';
import { createReport } from './report';

const heard = () => {
  const banked: number[] = [];
  const played: [number, Vec3 | undefined][] = [];
  const report = createReport({
    bank: id => void banked.push(id),
    play: (id, at) => void played.push([id, at]),
  });
  return { banked, played, report };
};

describe('the mounted guns heard', () => {
  it('fires a shot a bolt, then one tail as the burst ends, the own centred', () => {
    const { banked, played, report } = heard();
    expect(banked).toEqual([SOUND.MOUNTED_SHOT, SOUND.MOUNTED_TAIL]);
    for (let i = 0; i < 120; i++) {
      report.gun(0, i < 30 && i % 5 === 0, 1 / 60);
    }
    expect(played.map(([id]) => id)).toEqual([
      ...Array<number>(6).fill(SOUND.MOUNTED_SHOT),
      SOUND.MOUNTED_TAIL,
    ]);
    expect(played.every(([, at]) => at === undefined)).toBe(true);
  });

  it('places another’s where it stands, and says nothing of a gun that never fired', () => {
    const { played, report } = heard();
    report.gun(1, false, 1, [1, 2, 3]);
    expect(played).toEqual([]);
    report.gun(1, true, 1 / 60, [1, 2, 3]);
    expect(played).toEqual([[SOUND.MOUNTED_SHOT, [1, 2, 3]]]);
  });

  it('lets the steam out once as the own gun overheats', () => {
    const { played, report } = heard();
    [false, true, true, false].forEach(hot => report.gun(0, false, 1 / 60, undefined, hot));
    expect(played.map(([id]) => id)).toEqual([SOUND.HISS]);
  });
});
