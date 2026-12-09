import { beforeAll, describe, expect, it } from 'vitest';
import { KNOWN } from './known';
import { MATRIX, SLACK, keyOf, worsts } from './matrix';
import { load, play } from './run';

/** A line of known.ts: 'joint what over' to over. */
const parse = (line = ''): Record<string, number> =>
  Object.fromEntries(
    line
      .split('; ')
      .filter(Boolean)
      .map(item => {
        const cut = item.lastIndexOf(' ');
        return [item.slice(0, cut), Number(item.slice(cut + 1))];
      }),
  );

describe('pose-report on the poses and clips of every class', () => {
  beforeAll(load);

  // Master's poses as of the report's start (the user, 2026-12-08) are frozen in known.ts: a
  // joint out of range or a contact off that is not there, or worse than there, fails.
  it.each(MATRIX.map(c => [keyOf(c), c] as const))('%s: nothing new out of range', (key, c) => {
    const now = worsts(play(c));
    const known = parse(KNOWN[key]);
    const [share, floor] = SLACK;
    const worse = Object.entries(now)
      .filter(([k, v]) => !(k in known) || v > known[k] * (1 + share) + floor)
      .map(([k, v]) => `${k} ${v}${k in known ? ` (was ${known[k]})` : ' (new)'}`);
    expect(worse, `run: npm run pose-report -- --role ${c.role} --move ${c.move}`).toEqual([]);
  });

  it('keeps known.ts to the runs it watches', () => {
    const keys = new Set(MATRIX.map(keyOf));
    expect(Object.keys(KNOWN).filter(k => !keys.has(k))).toEqual([]);
  });

  // The backpedal, the crouch-walk and the roll keep their ankles and hips in range.
  it('has no ankle or hip entry in the backpedal, crouch-walk and roll', () => {
    const left = Object.entries(KNOWN)
      .filter(([key]) => ['back', 'crouch', 'roll'].includes(key.split(' ')[1]))
      .flatMap(([key, line]) =>
        Object.keys(parse(line))
          .filter(k => /^(ankle|hip)\./.test(k))
          .map(k => `${key}: ${k}`),
      );
    expect(left).toEqual([]);
  });

  // The two-handed grips and the vault hand stay within the wrists' range.
  it('has no wrist entry in the flak and rocket idle or in the vault', () => {
    const left = Object.entries(KNOWN)
      .filter(([key]) => /^marine idle (flak|rocket)$/.test(key) || key.split(' ')[1] === 'vault')
      .flatMap(([key, line]) =>
        Object.keys(parse(line))
          .filter(k => /^wrist/.test(k))
          .map(k => `${key}: ${k}`),
      );
    expect(left).toEqual([]);
  });

  // The feet stay over the floor after the clips the gait lays over the stride (gait/floor.ts):
  // the only foot entry left in these moves is one xeno slide frame, 6.5 cm under.
  it('keeps the feet within 7 cm of the floor in the jump, landing, vault and slide', () => {
    const feet = Object.entries(KNOWN).flatMap(([key, line]) =>
      ['jump', 'land', 'vault', 'slide'].includes(key.split(' ')[1])
        ? Object.entries(parse(line))
            .filter(
              ([k]) =>
                /^(foot\.|toe_)/.test(k) &&
                /(heel|ball|under)$/.test(k.split(' ').slice(0, -1).join(' ')),
            )
            .filter(([, v]) => v > 7)
            .map(([k, v]) => `${key}: ${k} ${v}`)
        : [],
    );
    expect(feet).toEqual([]);
  });

  // The knees bend across the pelvis (kneePole): no knock-knee and no thigh through the other
  // thigh left in the strafe and the wall-run.
  it('keeps the knees and thighs apart in the strafe and the wall-run', () => {
    const crossed = Object.entries(KNOWN).flatMap(([key, line]) =>
      ['strafe', 'wallrun'].includes(key.split(' ')[1])
        ? Object.keys(parse(line))
            .filter(k => /knock|^thigh\.[LR] in thigh/.test(k))
            .map(k => `${key}: ${k}`)
        : [],
    );
    expect(crossed).toEqual([]);
  });
});
