// @vitest-environment jsdom
// The escape's line under the score (docs/ESCAPE.md): each step's objective, each gesture's hint once,
// its mark on the way on, and the score bar without lives or clock.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ESCAPE, ESCAPE_WORLD } from '../../../../test/escape';
import { IDLE } from '../../../../test/teams';
import { EXEC } from '../../../shared/constants/health';
import { STEP } from '../../../shared/escape/types';
import type { Step } from '../../../shared/escape/types';
import { ALERT } from '../../../shared/infiltration/types';
import { spawn } from '../../../shared/physics';
import { KEY, MODE } from '../../../shared/types';
import type { PlayerState } from '../../../shared/types';
import { build } from '../../../shared/world';
import { CODES, keyBit } from '../../play/input';
import { matchHud } from '../../play/mission';
import { setLook } from '../../survival/look';
import { createHud } from '../create';
import type { Mark } from '../marks';
import { HINTS, OBJECTIVE } from './data';
import { createCoach } from './hint';

const world = build(ESCAPE_WORLD);
const me = (over: Partial<PlayerState> = {}): PlayerState => ({
  ...spawn(0, world, 0, 0),
  x: 0,
  y: 1,
  z: 40,
  ...over,
});

describe('the escape’s line', () => {
  it('has an objective for every step', () => {
    expect(OBJECTIVE).toHaveLength(Object.keys(STEP).length);
    const coach = createCoach(ESCAPE);
    for (const step of Object.values(STEP) as Step[]) {
      expect(coach({ step, found: 3 }, undefined, 0, 'marine')).toBe(OBJECTIVE[step]);
    }
  });

  it('teaches the cell’s gestures one after the other, each gone once done', () => {
    const coach = createCoach(ESCAPE);
    const line = (keys: number, p = me()) =>
      coach({ step: STEP.CELL, found: 0 }, p, keys, 'marine').split('\n')[1];
    expect(line(0)).toMatch(/^W A S D: /);
    expect(line(KEY.FORWARD)).toMatch(/^C: /);
    // Learnt: standing still does not bring it back.
    expect(line(0)).toMatch(/^C: /);
    expect(line(KEY.CROUCH)).toBeUndefined();
    const near = me({ x: 41, z: 31 });
    expect(line(0, near)).toMatch(/grate/);
    expect(line(KEY.FIRE, near)).toBeUndefined();
  });

  it('teaches the rest at its step: the silent kill, the weapon once found, the climb, the sprint', () => {
    const coach = createCoach(ESCAPE);
    const hint = (step: Step, found: number, p = me(), keys = 0) =>
      coach({ step, found }, p, keys, 'hunter').split('\n')[1];
    expect(hint(STEP.SEWER, 0)).toMatch(/^E: /);
    expect(hint(STEP.SEWER, 0, me({ exec: EXEC.KILLER }))).toBeUndefined();
    expect(hint(STEP.POST, 0)).toBeUndefined();
    expect(hint(STEP.POST, 1)).toMatch(/blades/);
    expect(hint(STEP.YARD, 1)).toMatch(/^SPACE: /);
    expect(hint(STEP.YARD, 1, me({ mode: MODE.CLIMB }))).toBeUndefined();
    expect(hint(STEP.FLIGHT, 3)).toMatch(/^SHIFT: /);
    expect(hint(STEP.FLIGHT, 3, me(), KEY.SPRINT)).toBeUndefined();
  });

  it('names keys the game reads', () => {
    for (const { codes = [], gesture } of HINTS) {
      codes.forEach(c => expect(CODES).toContain(c));
      codes.forEach(c => expect([gesture, keyBit(c) > 0]).toEqual([gesture, true]));
    }
  });
});

describe('the escape on the screen', () => {
  beforeEach(() => setLook('assassination'));
  afterEach(() => setLook('ctf'));
  const sneak = {
    alert: ALERT.SEARCHING,
    lives: 0,
    seen: false,
    doubt: 0,
    by: -1,
    aware: 0,
    escape: { step: STEP.YARD, found: 1 },
  } as const;

  it('shows how the guards stand, with no lives nor clock', () => {
    const screen = document.createElement('div');
    const hud = createHud(screen);
    hud.match({ ...IDLE, clock: 300, sneak }, () => '');
    expect([...screen.querySelectorAll('nav span')].map(s => s.textContent)).toEqual([
      '',
      'SEARCHING',
    ]);
    expect(screen.querySelector('nav time')!.textContent).toBe('');
  });

  it('marks the way on and tells the line', () => {
    const hud = { match: vi.fn(), marks: vi.fn(), mission: vi.fn(), end: vi.fn() };
    const project = vi.fn(() => undefined);
    const args = [
      hud,
      world,
      { ...IDLE, tick: 0, players: [], clock: 300, sneak },
      me(),
      { project },
      { id: 0, team: 0 },
      false,
      [0, 2, 40],
      0,
      [],
      () => undefined,
      new Map(),
      undefined,
      [],
      'the line',
    ];
    matchHud(...(args as unknown as Parameters<typeof matchHud>));
    expect((hud.marks.mock.lastCall![0] as Mark[]).map(m => m.kind)).toEqual(['way']);
    const [x, , z] = ESCAPE.steps[STEP.YARD].goal;
    expect(project).toHaveBeenCalledWith(x, expect.any(Number), z);
    expect(hud.mission.mock.lastCall![0]).toBe('the line');
  });
});
