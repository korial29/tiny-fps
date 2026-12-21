import { describe, expect, it } from 'vitest';
import type { Vec3 } from '../nav';
import { command, reinforcing } from './commander';
import { DEFAULT_FORCE, RESERVE, SQUAD_TYPES } from './data';
import { costOf } from './reinforce';
import type { Point, Runner } from './points';

const pt = (z: number, owner = -1): Point => ({ at: [0, 0, z], owner, bar: 0 });
const man = (team: number, z: number): Runner => ({ team, x: 0, y: 0, z, down: 0 });

describe('the enemy commander', () => {
  it('sends each squad to the nearest point it does not hold, one squad a point', () => {
    const points = [pt(100), pt(50), pt(0)];
    const centres: Vec3[] = [
      [0, 0, -10],
      [0, 0, -5],
      [0, 0, 10],
    ];
    expect(command(1, points, [], centres)).toEqual([2, 1, 0]);
  });

  it('sends the nearest squad back to a point of its own under attack', () => {
    const points = [pt(100), pt(50, 1), pt(0, 1)];
    const centres: (Vec3 | undefined)[] = [[0, 0, 90], [0, 0, 45], undefined];
    const out = command(1, points, [man(0, 50)], centres);
    expect(out).toEqual([0, 1, undefined]);
  });

  it('gives mirrored orders on a mirrored field, whatever the points’ order', () => {
    // Highline's way: the points listed from red's approach (z 160) to blue's (z 40), the field
    // mirrored about z 100. Each side holds its approach and the middle, an enemy in both, its one
    // squad up nearer the middle than its approach.
    const red = command(
      0,
      [pt(160, 0), pt(100, 0), pt(40)],
      [man(1, 160), man(1, 100), man(0, 100)],
      [[0, 0, 125], undefined],
    );
    const blue = command(
      1,
      [pt(160), pt(100, 1), pt(40, 1)],
      [man(0, 40), man(0, 100), man(1, 100)],
      [[0, 0, 75], undefined],
    );
    // Both send it to the middle, the nearer of the two.
    expect(red).toEqual([1, undefined]);
    expect(blue).toEqual([1, undefined]);
  });

  it('holds the nearest point once every point is its own', () => {
    const points = [pt(100, 1), pt(50, 1), pt(0, 1)];
    expect(command(1, points, [], [[0, 0, 60]])).toEqual([1]);
  });
});

describe('the commander’s reinforcements', () => {
  it('reinforces its weakest squad once it can pay, and saves up for it meanwhile', () => {
    const squads = [
      { up: 4, cost: Infinity },
      { up: 2, cost: 20 },
      { up: 0, cost: 40 },
    ];
    expect(reinforcing(squads, 39)).toBeUndefined();
    expect(reinforcing(squads, 40)).toBe(2);
    expect(reinforcing(squads.slice(0, 2), 20)).toBe(1);
    expect(reinforcing(squads.slice(0, 1), 100)).toBeUndefined();
  });

  it('buys a wiped squad back first, and keeps a buy-back in the bank while a squad nears a wipe', () => {
    expect(
      reinforcing(
        [
          { up: 1, cost: 20 },
          { up: 0, cost: 40 },
        ],
        40,
      ),
    ).toBe(1);
    // The weakest's top-up waits for the reserve while another squad stands at one.
    expect(
      reinforcing(
        [
          { up: 1, cost: 20 },
          { up: 1, cost: 20 },
        ],
        RESERVE + 19,
      ),
    ).toBeUndefined();
    expect(
      reinforcing(
        [
          { up: 1, cost: 20 },
          { up: 1, cost: 20 },
        ],
        RESERVE + 20,
      ),
    ).toBe(0);
    expect(
      reinforcing(
        [
          { up: 3, cost: 20 },
          { up: 4, cost: Infinity },
        ],
        20,
      ),
    ).toBe(0);
  });

  it('never banks over a rebuy and the reserve while it has something to buy, over a simulated income run', () => {
    const hz = 10;
    // Fighters up a squad, those in flight counted (a drop's DROP_DELAY changes nothing to the bank).
    const sizes = DEFAULT_FORCE.map(t => SQUAD_TYPES[t].size);
    const up = [...sizes];
    let bank = 0;
    let seed = 7;
    const rnd = () => ((seed = Math.imul(seed, 1103515245) + 12345) >>> 8) / 2 ** 24;
    let [worst, buys] = [0, 0];
    for (let t = 0; t < 20 * 60 * hz; t++) {
      // Losses now and then, and an income of 1 to 4 a second (0 to 3 points held).
      const k = Math.floor(rnd() * sizes.length);
      if (up[k] > 0 && rnd() < 0.4 / hz) {
        up[k]--;
      }
      bank += (1 + Math.floor((t / (60 * hz)) % 4)) / hz;
      const squads = up.map((u, k) => ({ up: u, cost: costOf(u, false, DEFAULT_FORCE[k]) }));
      for (let b = reinforcing(squads, bank); b !== undefined; b = reinforcing(squads, bank)) {
        bank -= squads[b].cost;
        buys++;
        up[b] = sizes[b];
        squads[b] = { up: sizes[b], cost: Infinity };
      }
      if (squads.some(s => s.cost < Infinity)) {
        worst = Math.max(worst, bank);
      }
    }
    expect(buys).toBeGreaterThan(20);
    // The dearest rebuy (Heavy's, 55) and the reserve kept for it, one squad's top-up over.
    expect(worst).toBeLessThanOrEqual(2 * RESERVE);
  });
});
