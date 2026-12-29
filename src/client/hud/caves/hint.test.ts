// @vitest-environment jsdom
// The caves' line under the score (docs/CAVES.md): each part's objective, each gesture's hint once, the mark
// on the way on, and the score bar without wave, clock or frags.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CAVES, cavesWorld } from '../../../../test/caves';
import { IDLE } from '../../../../test/teams';
import type { CavesWire } from '../../../shared/caves/state';
import { PART } from '../../../shared/caves/types';
import type { Part } from '../../../shared/caves/types';
import { spawn } from '../../../shared/physics';
import { KEY, MODE } from '../../../shared/types';
import type { PlayerState } from '../../../shared/types';
import { build } from '../../../shared/world';
import { CODES, keyBit } from '../../play/input';
import { matchHud } from '../../play/mission';
import { setLook } from '../../survival/look';
import { createHud } from '../create';
import type { Mark } from '../marks';
import { CALLED, HELD, HINTS, OBJECTIVE } from './data';
import { createCoach } from './hint';

const world = build(cavesWorld());
const me = (over: Partial<PlayerState> = {}): PlayerState => ({
  ...spawn(0, world, 0, 0),
  mode: MODE.GROUND,
  ...over,
});
const at = (part: Part, over: Partial<CavesWire> = {}): CavesWire => ({
  part,
  found: 0,
  taken: 0,
  done: 0,
  held: false,
  called: false,
  scene: -1,
  t: 0,
  diver: 255,
  dive: 0,
  ...over,
});

describe('the caves’ line', () => {
  it('has an objective for every part, and another while an ambush holds the way', () => {
    expect(OBJECTIVE).toHaveLength(Object.keys(PART).length);
    const coach = createCoach();
    for (const part of Object.values(PART) as Part[]) {
      expect(coach(at(part), undefined, 0, 'marine')).toBe(OBJECTIVE[part]);
    }
    expect(coach(at(PART.ASCENT, { called: true }), undefined, 0, 'marine')).toBe(CALLED);
    expect(coach(at(PART.NEST, { held: true }), undefined, 0, 'marine')).toBe(HELD);
  });

  it('teaches the pit’s gestures one after the other, each gone once done', () => {
    const coach = createCoach();
    const hint = (keys: number, found = 0) =>
      coach(at(PART.PIT, { found }), me(), keys, 'marine').split('\n')[1];
    expect(hint(0)).toMatch(/^W A S D: /);
    expect(hint(KEY.FORWARD)).toMatch(/strike/);
    // Learnt: standing still does not bring it back.
    expect(hint(0)).toMatch(/strike/);
    expect(hint(KEY.FIRE)).toBeUndefined();
    expect(hint(0, 1)).toMatch(/pistol/);
    expect(hint(KEY.FIRE, 1)).toBeUndefined();
  });

  it('teaches the rest at its part: the second weapon once found, the climb, the sprint', () => {
    const coach = createCoach();
    const hint = (part: Part, found: number, p = me(), keys = 0) =>
      coach(at(part, { found }), p, keys, 'hunter').split('\n')[1];
    expect(hint(PART.TUNNELS, 1)).toBeUndefined();
    expect(hint(PART.TUNNELS, 3)).toMatch(/harpoon/);
    expect(hint(PART.RIVER, 1)).toMatch(/^SPACE: /);
    expect(hint(PART.RIVER, 1, me({ mode: MODE.CLIMB }))).toBeUndefined();
    expect(hint(PART.ASCENT, 3)).toMatch(/^SHIFT: /);
    expect(hint(PART.ASCENT, 3, me(), KEY.SPRINT)).toBeUndefined();
  });

  it('names keys the game reads', () => {
    for (const { codes = [], gesture } of HINTS) {
      codes.forEach(c => expect(CODES).toContain(c));
      codes.forEach(c => expect([gesture, keyBit(c) > 0]).toEqual([gesture, true]));
    }
  });
});

describe('the caves on the screen', () => {
  beforeEach(() => setLook('survival'));
  afterEach(() => setLook('ctf'));

  it('shows no wave nor clock, and never a late one', () => {
    const screen = document.createElement('div');
    const hud = createHud(screen);
    hud.match({ ...IDLE, clock: 0, caves: at(PART.RIVER) }, () => '');
    const time = screen.querySelector('nav time')!;
    expect([...screen.querySelectorAll('nav span')].map(s => s.textContent)).toEqual(['', '']);
    expect([time.textContent, time.classList.contains('late')]).toEqual(['', false]);
  });

  it('marks the way on and tells the line', () => {
    const hud = { match: vi.fn(), marks: vi.fn(), mission: vi.fn(), end: vi.fn() };
    const project = vi.fn(() => undefined);
    const args = [
      hud,
      world,
      { ...IDLE, tick: 0, players: [], clock: 300, caves: at(PART.RIVER) },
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
    const [x, , z] = CAVES.parts[PART.RIVER].goal;
    expect(project).toHaveBeenCalledWith(x, expect.any(Number), z);
    expect(hud.mission.mock.lastCall![0]).toBe('the line');
  });
});
