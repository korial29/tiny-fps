import { afterEach, describe, expect, it } from 'vitest';
import { EXEC } from '../../shared/constants/health';
import type { PlayerState } from '../../shared/types';
import { GORE } from '../beams/constants';
import { KILL, LED } from './data';
import { createGlory } from './glory';
import { force, MOVES } from './moves';
import type { Arm } from './types';
import { THREE } from './crush/data/beats';
import { SKULL } from './stomp/data/beats';

const player = (o: Partial<PlayerState>) =>
  ({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0, hits: 0, wield: false, ...o }) as PlayerState;
/** What the killer has in hand. */
let arm: Arm = 'fists';
type Kill = ReturnType<typeof createGlory>;
/** Plays a kill at 60 fps, the lock let go of at `off`. */
const play = (see: (g: Kill, e: number) => void, off: number = KILL) => {
  const g = createGlory(() => arm === 'claws');
  const wield = arm !== 'fists';
  for (let e = 0; e <= LED.LIES; e++) {
    const lock = e < off ? EXEC.TICKS - e : 0;
    const me = player({ id: 1, z: 0.85, lock, foe: 2, exec: lock ? EXEC.KILLER : 0, wield });
    g.frame(me, [player({ id: 2, lock, foe: 1, down: e < KILL ? 0 : 300 })], 1 / 60);
    see(g, e);
  }
};

describe('the blood of a kill in its killer’s eyes', () => {
  afterEach(() => force());
  const shed = (name: string, off?: number, held: Arm = 'fists') => {
    arm = held;
    force(name);
    const out: number[] = [];
    play((g, e) => {
      out[e] = 0;
      g.bleed((at, n, speed, dir, foe) => {
        expect([...at, ...dir, speed].every(Number.isFinite)).toBe(true);
        expect(foe).toBe(2);
        out[e] += n;
      });
    }, off);
    return out;
  };
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

  it('spits at the boot of the kick, bursts at the last blow, and then his neck spurts', () => {
    const n = shed('kick');
    expect(sum(n.slice(0, 23))).toBe(0);
    expect(sum(n.slice(23, 30))).toBe(18);
    expect(sum(n.slice(30, KILL))).toBe(0);
    expect(sum(n.slice(KILL, KILL + 3))).toBe(150);
    expect(sum(n.slice(KILL + 3))).toBe(41);
  });

  it('bursts out of the neck as the twist breaks it, not before', () => {
    const n = shed('twist');
    expect(sum(n.slice(0, 84))).toBe(0);
    expect(sum(n.slice(84, 90))).toBeGreaterThan(100);
  });

  it('spits as his skull meets the floor of the stomp, and bursts under the boot, not before', () => {
    const n = shed('stomp');
    expect(sum(n.slice(0, SKULL))).toBe(0);
    expect(sum(n.slice(SKULL, KILL))).toBe(8);
    expect(sum(n.slice(KILL, KILL + 4))).toBe(165);
  });

  it('bleeds a little in the squeeze of the crush, and bursts between the palms, not before', () => {
    const n = shed('crush');
    expect(sum(n.slice(0, THREE))).toBe(0);
    expect(sum(n.slice(THREE, KILL))).toBe(8);
    expect(sum(n.slice(KILL, KILL + 4))).toBe(160);
  });

  it.each(MOVES)('never has more drops in the air than the tracer keeps in the $name', m => {
    const n = shed(m.name, undefined, m.with?.[0]);
    const lives = Math.ceil(GORE * 60);
    n.forEach((_, e) => expect(sum(n.slice(Math.max(e - lives, 0), e + 1))).toBeLessThan(192));
  });

  it.each(MOVES)('has no burst when the lock is let go of before it in the $name', m => {
    expect(sum(shed(m.name, 50, m.with?.[0]).slice(50))).toBe(0);
  });
});
