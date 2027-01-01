// @vitest-environment jsdom
import { ALERT } from '../../../shared/infiltration/types';
import { sneakLine } from './sneak';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { IDLE } from '../../../../test/teams';
import { RULES } from '../../../shared/constants/core';
import { FLAG } from '../../../shared/types';
import { createHud } from '../create';
import type { Hud } from '../types';
import { SCOREBAR_CSS } from './css';
import { scoreLimitOf, setLook, setScoreLimit, setZoneAt, zoneHeld } from '../../survival/look';
import { captionOf } from './landing';
import { officerDown, officerLine, zoneLine } from './view';
import { NONE, TAKE } from '../../../shared/assault/data';
import { TICK_HZ } from '../../../shared/constants/core';
import type { AssaultState } from '../../../shared/types';
import { OFFICER_DOWNS } from '../../../shared/assassination/data';
import { VIP_DOWNS } from '../../../shared/vip/data';
import { VIP_OUT, downsLine, vipDown } from '../../vip/state';
import { HOLD, ZONE_SCORE } from '../../../shared/zone/data';

describe('the capture the flag score bar', () => {
  let screen: HTMLElement;
  let hud: Hud;
  beforeEach(() => {
    screen = document.createElement('div');
    hud = createHud(screen);
  });
  const who = (id: number) => `P${id}`;
  const q = <T extends HTMLElement>(sel: string) => screen.querySelector<T>(sel)!;
  const spans = () => [...screen.querySelectorAll<HTMLElement>('nav span')];

  it('marks the nav as a capture the flag bar', () => {
    hud.match(IDLE, who);
    expect(q('nav').classList.contains('ct')).toBe(true);
  });

  it('lights one pip per capture, up to the limit', () => {
    hud.match({ ...IDLE, score: [2, 1] }, who);
    const pips = spans().map(s => s.querySelector('code')!.style.getPropertyValue('--n'));
    expect(pips).toEqual(['2', '1']);
    hud.match({ ...IDLE, score: [RULES.scoreLimit + 2, 0] }, who);
    expect(spans()[0].querySelector('code')!.style.getPropertyValue('--n')).toBe(
      `${RULES.scoreLimit}`,
    );
  });

  it('gives the leader the lead class, and nobody on a tie', () => {
    hud.match({ ...IDLE, score: [2, 1] }, who);
    expect(spans().map(s => s.classList.contains('lead'))).toEqual([true, false]);
    hud.match({ ...IDLE, score: [1, 2] }, who);
    expect(spans().map(s => s.classList.contains('lead'))).toEqual([false, true]);
    hud.match({ ...IDLE, score: [1, 1] }, who);
    expect(spans().map(s => s.classList.contains('lead'))).toEqual([false, false]);
  });

  it('classes a taken flag tk and a dropped one dr', () => {
    const flag = (over: object) => ({ ...IDLE.flags[0], ...over });
    hud.match(
      {
        ...IDLE,
        flags: [flag({ state: FLAG.CARRIED, by: 4 }), flag({ state: FLAG.DROPPED, left: 7 })],
      },
      who,
    );
    const [a, b] = [...screen.querySelectorAll('nav small')];
    expect([a.className, b.className]).toEqual(['tk', 'dr']);
    hud.match(IDLE, who);
    expect([a.className, b.className]).toEqual(['', '']);
  });

  it('turns the clock late at 30 s, not at 31 s nor when the match is over', () => {
    const late = () => q('nav time').classList.contains('late');
    hud.match({ ...IDLE, clock: 31 }, who);
    expect(late()).toBe(false);
    hud.match({ ...IDLE, clock: 30 }, who);
    expect(late()).toBe(true);
    hud.match({ ...IDLE, clock: 10, over: true }, who);
    expect(late()).toBe(false);
  });

  it('puts the blue flag line under the blue panel, in the third column', () => {
    expect(SCOREBAR_CSS).toContain('small:last-of-type{grid-column:3');
  });
});

describe('the zone the client draws', () => {
  it('is the foot of the roster with the holder of the snapshot, none before either is known', () => {
    setZoneAt(undefined);
    expect(zoneHeld(HOLD.RED)).toBeUndefined();
    setZoneAt([1.5, 2, -3.25]);
    expect(zoneHeld(undefined)).toBeUndefined();
    expect(zoneHeld(HOLD.BLUE)).toEqual({ at: [1.5, 2, -3.25], holder: HOLD.BLUE });
    setZoneAt(undefined);
  });
});

describe('the king of the hill score bar', () => {
  let screen: HTMLElement;
  let hud: Hud;
  beforeEach(() => {
    setLook('zone');
    setScoreLimit(undefined);
    screen = document.createElement('div');
    hud = createHud(screen);
  });
  afterEach(() => setLook('ctf'));
  const who = (id: number) => `P${id}`;
  const nav = () => screen.querySelector('nav')!;
  const spans = () => [...screen.querySelectorAll<HTMLElement>('nav span')];
  const smalls = () => [...screen.querySelectorAll<HTMLElement>('nav small')];

  it('fills each team’s bar toward ZONE_SCORE seconds and shows the seconds held', () => {
    hud.match({ ...IDLE, zone: HOLD.RED, score: [45, 9] }, who);
    expect([nav().classList.contains('ct'), nav().classList.contains('zn')]).toEqual([true, true]);
    const bars = spans().map(s => s.querySelector('code')!.style.getPropertyValue('--f'));
    expect(bars).toEqual([`${45 / ZONE_SCORE}`, `${9 / ZONE_SCORE}`]);
    expect(spans().map(s => s.querySelector('data')!.textContent)).toEqual(['45', '9']);
    expect(spans().map(s => s.classList.contains('lead'))).toEqual([true, false]);
  });

  it('takes the limit of the room from the roster: 60 s of zone, 2 captures', () => {
    setScoreLimit(60);
    hud.match({ ...IDLE, zone: HOLD.RED, score: [45, 9] }, who);
    const bars = spans().map(s => s.querySelector('code')!.style.getPropertyValue('--f'));
    expect(bars).toEqual([`${45 / 60}`, `${9 / 60}`]);
    expect(screen.querySelector<HTMLElement>('nav time')!.dataset.to).toBe('60');
    expect(SCOREBAR_CSS).toContain('content:"HOLD " attr(data-to) "S"');
    setScoreLimit(2);
    hud.match(IDLE, who);
    expect(screen.querySelector<HTMLElement>('nav time')!.dataset.to).toBe('2');
    expect(nav().style.getPropertyValue('--l')).toBe('2');
    setScoreLimit(undefined);
    expect(scoreLimitOf()).toBe(ZONE_SCORE);
  });

  it('says who holds the zone under the panels, in place of the flags', () => {
    hud.match({ ...IDLE, zone: HOLD.BLUE }, who);
    expect(smalls().map(s => [s.textContent, s.className])).toEqual([
      ['', ''],
      ['HOLDING', 'tk'],
    ]);
    hud.match({ ...IDLE, zone: HOLD.CONTESTED }, who);
    expect(smalls().map(s => s.textContent)).toEqual(['CONTESTED', 'CONTESTED']);
    hud.match({ ...IDLE, zone: HOLD.EMPTY }, who);
    expect(smalls().map(s => s.textContent)).toEqual(['', '']);
  });

  it('goes back to capture the flag’s bar without a zone', () => {
    hud.match({ ...IDLE, zone: HOLD.RED }, who);
    hud.match(IDLE, who);
    expect(nav().classList.contains('zn')).toBe(false);
    expect(smalls()[0].textContent).toBe('AT BASE');
    expect(zoneLine(HOLD.EMPTY, 0)).toEqual(['', '']);
  });
});

describe('the assassination score bar', () => {
  let screen: HTMLElement;
  let hud: Hud;
  beforeEach(() => {
    setLook('assassination');
    setScoreLimit(undefined);
    screen = document.createElement('div');
    hud = createHud(screen);
  });
  afterEach(() => setLook('ctf'));
  const who = (id: number) => `P${id}`;
  const spans = () => [...screen.querySelectorAll<HTMLElement>('nav span')];

  it('shows the officer’s downs of the limit on red’s side and the clock, no capture panel', () => {
    hud.match({ ...IDLE, score: [1, 0], clock: 200 }, who);
    expect(spans().map(s => s.textContent)).toEqual(['OFFICER 1/2', '']);
    expect(screen.querySelector('nav time')!.textContent).toBe('3:20');
    expect(screen.querySelector('nav')!.classList.contains('ct')).toBe(false);
    expect([...screen.querySelectorAll('nav small')].map(s => s.textContent)).toEqual(['', '']);
  });

  it('takes the limit from the roster: a conquest may want 3 downs', () => {
    setScoreLimit(3);
    hud.match({ ...IDLE, score: [2, 0] }, who);
    expect(spans()[0].textContent).toBe(`OFFICER 2/3`);
    setScoreLimit(undefined);
    expect(scoreLimitOf()).toBe(OFFICER_DOWNS);
    expect(officerLine(5, 2)).toBe('OFFICER 2/2');
    expect(officerDown(1, 2)).toBe('Officer down (1/2)');
  });
});

describe('the infiltration score bar', () => {
  beforeEach(() => setLook('assassination'));
  afterEach(() => setLook('ctf'));

  it('shows the lives left and how the guards stand, and tells the goal at the start', () => {
    const screen = document.createElement('div');
    const hud = createHud(screen);
    const sneak = { alert: ALERT.CALM, lives: 3, seen: false, doubt: 0, by: -1, aware: 0 };
    const spans = () => [...screen.querySelectorAll('nav span')].map(s => s.textContent);
    hud.match({ ...IDLE, sneak }, () => '');
    expect(spans()).toEqual(['LIVES 3', 'CALM']);
    hud.match({ ...IDLE, sneak: { ...sneak, alert: ALERT.SEARCHING } }, () => '');
    expect(spans()[1]).toBe('SEARCHING');
    hud.match({ ...IDLE, sneak: { ...sneak, alert: ALERT.ALARM, lives: 1 } }, () => '');
    expect(spans()).toEqual(['LIVES 1', 'ALARM']);
    expect(sneakLine({ sneak, clock: 480, over: false })).toBe('Find a way in. Kill the officer.');
    expect(sneakLine({ sneak, clock: 460, over: false })).toBeUndefined();
    expect(sneakLine({ clock: 480, over: false })).toBeUndefined();
  });
});

describe('the uprising score bar', () => {
  afterEach(() => setLook('ctf'));

  it('shows the lives left and the clock, and nothing of the relays', () => {
    setLook('assassination');
    const screen = document.createElement('div');
    const hud = createHud(screen);
    const revolt = { lives: 2, weak: [{ blows: 3, open: true }] };
    hud.match({ ...IDLE, clock: 125, revolt }, () => '');
    expect([...screen.querySelectorAll('nav span')].map(s => s.textContent)).toEqual([
      'LIVES 2',
      '',
    ]);
    expect(screen.querySelector('nav')!.textContent).toContain('2:05');
  });
});

describe('the escort score bar', () => {
  let screen: HTMLElement;
  let hud: Hud;
  beforeEach(() => {
    setLook('escort');
    setScoreLimit(undefined);
    screen = document.createElement('div');
    hud = createHud(screen);
  });
  afterEach(() => setLook('ctf'));
  const who = (id: number) => `P${id}`;
  const spans = () => [...screen.querySelectorAll<HTMLElement>('nav span')];

  it('shows the VIP’s progress on red’s side, his downs on blue’s, and the clock', () => {
    hud.match({ ...IDLE, score: [47, 1], clock: 200 }, who);
    expect(spans().map(s => s.textContent)).toEqual(['VIP 47 %', 'DOWNS 1/3']);
    expect(screen.querySelector('nav time')!.textContent).toBe('3:20');
    expect(screen.querySelector('nav')!.classList.contains('ct')).toBe(false);
    expect([...screen.querySelectorAll('nav small')].map(s => s.textContent)).toEqual(['', '']);
    expect(scoreLimitOf()).toBe(VIP_DOWNS);
  });

  it('words the VIP’s downs and his extraction for the kill feed and the banner', () => {
    expect(downsLine(5, 3)).toBe('DOWNS 3/3');
    expect(vipDown(1, 3)).toBe('VIP down (1/3)');
    expect(VIP_OUT).toBe('VIP extracted');
  });
});

describe('the Dictator’s score bar', () => {
  let screen: HTMLElement;
  let hud: Hud;
  beforeEach(() => {
    setLook('boss');
    screen = document.createElement('div');
    hud = createHud(screen);
  });
  afterEach(() => setLook('ctf'));

  it('shows the clock alone, no team panel and no flag line: his bar tells the rest', () => {
    hud.match({ ...IDLE, score: [0, 0], clock: 540 }, id => `P${id}`);
    const nav = screen.querySelector('nav')!;
    expect([...nav.querySelectorAll('span')].map(s => s.textContent)).toEqual(['', '']);
    expect([...nav.querySelectorAll('small')].map(s => s.textContent)).toEqual(['', '']);
    expect(nav.querySelector('time')!.textContent).toBe('9:00');
    expect(nav.classList.contains('ct')).toBe(false);
  });
});

describe('the landing’s score bar', () => {
  let screen: HTMLElement;
  let hud: Hud;
  beforeEach(() => {
    setLook('assault');
    screen = document.createElement('div');
    hud = createHud(screen);
  });
  afterEach(() => setLook('ctf'));
  const landing = (over: Partial<AssaultState> = {}): AssaultState => ({
    round: 1,
    attack: 0,
    t: 600,
    bunkers: [
      { held: 6 * TICK_HZ, fallen: false },
      { held: TAKE * TICK_HZ, fallen: true },
    ],
    guns: [],
    lanes: [],
    shells: [],
    locked: false,
    summit: 5 * TICK_HZ,
    first: NONE,
    firstFell: 1,
    owed: false,
    ...over,
  });

  const nav = () => screen.querySelector<HTMLElement>('nav')!;
  const show = (a: AssaultState) => hud.match({ ...IDLE, clock: 350, assault: a }, id => `P${id}`);
  const parts = () => [...nav().querySelectorAll(':scope > span')].map(s => s.textContent);
  const chips = () => [...nav().querySelectorAll<HTMLElement>(':scope > div > div')];

  it('gives each team its part round the clock, whichever attacks', () => {
    show(landing());
    expect(parts()).toEqual(['REDATTACK', 'BLUEDEFEND']);
    expect(nav().querySelector('time')!.textContent).toBe('5:50');
    expect(nav().className).toBe('ld');
    show(landing({ attack: 1, round: 2 }));
    expect(parts()).toEqual(['REDDEFEND', 'BLUEATTACK']);
  });

  it('fills a chip per bunker, then the summit’s, with the hold done', () => {
    show(landing());
    expect(chips().map(c => [c.textContent, c.style.getPropertyValue('--p'), c.className])).toEqual(
      [
        ['1BUNKER 40%', '40%', ''],
        ['2BUNKER TAKEN', '100%', 'done'],
        ['★SUMMIT 50%', '50%', ''],
      ],
    );
    show(landing({ locked: true, summit: 0 }));
    expect(chips()[2].textContent).toBe('★SUMMIT LOCKED');
    expect(chips()[2].className).toBe('shut');
  });

  it('captions the clock with the round, or the hill when it is the only one (the conquest)', () => {
    expect(captionOf(landing({ round: 2 }))).toBe('ROUND 2/2');
    expect(captionOf(landing({ only: true }))).toBe('TO TAKE THE HILL');
  });

  it('leaves nothing on the next mode’s bar', () => {
    show(landing());
    setLook('ctf');
    hud.match(IDLE, id => `P${id}`);
    expect(chips()).toEqual([]);
    expect(nav().classList.contains('ld')).toBe(false);
    expect(nav().querySelectorAll('code').length).toBe(2);
  });
});
