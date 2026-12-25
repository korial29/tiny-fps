// @vitest-environment jsdom
// The sidebar (the user, 2026-12-21): buying a squad in the match is always in sight, and a click
// on each part of it does what it shows.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { scoreBar } from './board';
import type { Box, Rts } from './camera';
import { createControl } from './control/control';
import { hitAt, hoverAt } from './hits';
import type { View } from './marks';
import { RADAR_H, RADAR_W, fitOf, fromRadar, toRadar } from './radar';
import { cardHtml, createSidebar, pointsHtml, slotsHtml } from './sidebar';
import { jeepPrice } from './vehicles/garage';
import { motorHtml } from './vehicles/tiles';
import type { Motor } from './vehicles/tiles';
import type { TacticsVehicle } from '../../src/shared/protocol/vehicles';
import { FORWARD_DELAY, GENERATOR_CUT, KILL_BOUNTY, RADAR_R } from '../../src/shared/tactics/data';
import { SHOP } from '../../src/shared/tactics/force';
import { VEHICLE_KINDS } from '../../src/shared/tactics/vehicles/data';
import type { Sidebar } from './sidebar';
import { stripHtml } from './strip';
import type { TacticsText } from '../../src/shared/protocol/tactics';
import type { Squad } from '../../src/shared/tactics/squads';
import type { Side } from './link/types';
import type { World } from '../../src/shared/world';

const squad: Sidebar['squads'][number] = {
  name: 'Scouts',
  role: 1,
  up: 2,
  of: 3,
  doing: 'hold',
  aggressive: true,
  formation: 'wedge',
  selected: false,
  n: 0,
  type: 1,
};
const shown = (bank: number, squads = 1): Sidebar => ({
  bank,
  income: 2,
  kinds: [
    { name: 'Assault', about: '', role: 0, size: 4, cost: 80, price: squads < 4 ? 80 : Infinity },
    { name: 'Heavy', about: '', role: 4, size: 4, cost: 110, price: squads < 4 ? 110 : Infinity },
  ],
  squads: Array.from({ length: squads }, (_, n) => ({ ...squad, n })),
  selected: [],
});

afterEach(() => {
  document.body.innerHTML = '';
  vi.unstubAllGlobals();
});

describe('the sidebar', () => {
  const cards = (s: Sidebar) =>
    s.kinds.map((_, n) => /class="card ?([^"]*)"/.exec(cardHtml(s, n, () => undefined))![1]);

  it('always shows each kind to buy: lit once we can pay, dim with every slot taken', () => {
    expect(cards(shown(90))).toEqual(['can', '']);
    expect(cards(shown(10))).toEqual(['', '']);
    expect(cards(shown(500, 4))).toEqual(['full', 'full']);
  });

  it('shows a squad being loaded, held or not, and the slot it keeps', () => {
    const s = shown(500, 3);
    const loading = (paused: boolean): Sidebar => ({
      ...s,
      kinds: [{ ...s.kinds[0], training: { kind: 0, share: 0.4, paused } }, s.kinds[1]],
    });
    expect(cards(loading(false))).toEqual(['load', 'can']);
    expect(cards(loading(true))[0]).toBe('load held');
    expect(cardHtml(loading(true), 0, () => undefined)).toContain('On hold');
    expect(slotsHtml(s)).toContain('3 / 4');
    expect(slotsHtml(loading(false))).toContain('4 / 4');
  });

  it('writes the points’ bonuses from their constants, an income of halves as it is', () => {
    const el = document.createElement('div');
    const two = [0, 0];
    scoreBar(el, {
      owners: [0, 0, -1],
      held: two,
      goal: 240,
      up: two,
      of: two,
      bank: two,
      income: [5.5, 4.75],
    });
    const cut = Math.round(100 * GENERATOR_CUT);
    expect(el.textContent).toContain(`-${cut}%`);
    expect(el.textContent).toContain('+5.5/s');
    expect(el.textContent).toContain('+4.75/s');
    const titles = [...el.querySelectorAll<HTMLElement>('.pip')].map(p => p.title);
    expect(titles[1]).toContain(`${cut} % cheaper`);
    for (const flank of [titles[0], titles[2], cardHtml(shown(90), 0, () => undefined)]) {
      expect(flank).toContain(`${FORWARD_DELAY} s later`);
    }
    expect(titles[0]).toContain(`within ${RADAR_R} m`);
  });

  it('says what a kill brings while our side is behind, nothing otherwise', () => {
    const behind = pointsHtml({ ...shown(90), bounty: KILL_BOUNTY });
    expect(behind).toContain(`<em>+${KILL_BOUNTY} a kill</em>`);
    expect(behind).toContain(`brings ${KILL_BOUNTY} points`);
    for (const s of [shown(90), { ...shown(90), bounty: 0 }]) {
      expect(pointsHtml(s)).not.toContain('kill');
    }
  });

  it('tells a squad’s name, fighters and drop, its number its own, and sells nothing', () => {
    const s = shown(50);
    const html = (v: Sidebar) => stripHtml(v, () => undefined);
    expect(html(s)).toContain('<small>Scouts</small>');
    expect(html(s)).not.toContain('<b');
    const third = html({ ...s, squads: [{ ...squad, n: 2 }] });
    expect(third).toContain('data-squad="2"');
    expect(third).toContain('<em>3</em>');
    expect(html(s).match(/class="up"/g)).toHaveLength(2);
    const coming = { ...s, squads: [{ ...squad, up: 0, coming: 7.2 }] };
    expect(html(coming)).toContain('<span class="drop">8</span>');
  });
});

describe('the radar', () => {
  it('holds the whole box and reads a click back to its spot', () => {
    const box: Box = { x0: -10, x1: 104, z0: -5, z1: 250 };
    const f = fitOf(box);
    for (const [x, z] of [
      [box.x0, box.z0],
      [box.x1, box.z1],
    ]) {
      const [u, v] = toRadar(f, x, z);
      expect(u).toBeGreaterThanOrEqual(-1e-6);
      expect(u).toBeLessThanOrEqual(RADAR_W + 1e-6);
      expect(v).toBeGreaterThanOrEqual(-1e-6);
      expect(v).toBeLessThanOrEqual(RADAR_H + 1e-6);
      expect(fromRadar(f, u, v)[0]).toBeCloseTo(x);
      expect(fromRadar(f, u, v)[1]).toBeCloseTo(z);
    }
  });
});

describe('a click on the sidebar', () => {
  /** jsdom lays nothing out: each part's box by its selector. */
  const rects = (boxes: Record<string, [number, number, number, number]>) => {
    for (const [query, [x, y, w, h]] of Object.entries(boxes)) {
      document.querySelector(query)!.getBoundingClientRect = () => new DOMRect(x, y, w, h);
    }
  };

  it('buys, selects and moves the camera, and never reaches the ground behind', () => {
    vi.stubGlobal('requestAnimationFrame', () => 0);
    if (!('DOMRect' in globalThis)) {
      vi.stubGlobal(
        'DOMRect',
        class {
          left: number;
          top: number;
          right: number;
          bottom: number;
          width: number;
          height: number;
          constructor(x: number, y: number, w: number, h: number) {
            [this.left, this.top, this.right, this.bottom] = [x, y, x + w, y + h];
            [this.width, this.height] = [w, h];
          }
        },
      );
    }
    document.body.innerHTML =
      '<div class="rts-page"><div id="rts-side"><canvas id="rts-radar"></canvas><div></div></div><div id="rts-squads"></div><div id="rts-bar"></div><div id="rts-tip" hidden></div></div>';
    const root = document.querySelector<HTMLElement>('#rts-side')!;
    const build = root.querySelector('div')!;
    const strip = document.querySelector<HTMLElement>('#rts-squads')!;
    const held = { team: 0, n: 0, command: { kind: 'hold' } } as unknown as Squad;
    const bar = document.querySelector<HTMLElement>('#rts-bar')!;
    const draw = createSidebar({ root, build, strip, bar }, () => undefined);
    // The command bar shows with a squad selected only.
    draw({ ...shown(90), motor: { rides: [], price: 50, cost: 50 } });
    expect(bar.hidden).toBe(true);
    draw({ ...shown(90), motor: { rides: [], price: 50, cost: 50 }, selected: [held] });
    expect(bar.hidden).toBe(false);
    rects({
      '#rts-side': [800, 0, 200, 700],
      '#rts-radar': [800, 0, 200, 100],
      '[data-recruit="1"]': [900, 200, 50, 50],
      '[data-garage="0"]': [900, 300, 50, 50],
      '#rts-squads': [100, 480, 300, 110],
      '[data-squad="0"]': [110, 490, 67, 67],
      '#rts-bar': [0, 600, 800, 100],
      '[data-cmd="circle"]': [300, 620, 50, 50],
    });
    const sent: TacticsText[] = [];
    const cam = { x: 0, y: 0, z: 0, yaw: 0, h: 40 } as Rts;
    const box: Box = { x0: 0, x1: 100, z0: 0, z1: 200 };
    const sq = { team: 0, n: 0, ids: [7], role: 0 };
    const local = new AbortController();
    const control = createControl({
      cam,
      box,
      world: {} as World,
      tactics: {
        squads: () => [sq],
        team: () => 0,
        sees: () => false,
        vehicles: () => [],
        alive: (id: number) => (id === 7 ? { id, x: 30, y: 0, z: 60 } : undefined),
      } as unknown as Side,
      view: () => ({}) as View,
      toggle: () => {},
      send: m => sent.push(m),
      signal: local.signal,
    });
    const click = (clientX: number, clientY: number, shiftKey = false, button = 0) => {
      for (const type of ['mousedown', 'mouseup']) {
        window.dispatchEvent(new MouseEvent(type, { clientX, clientY, shiftKey, button }));
      }
    };
    click(910, 210);
    click(910, 210, true);
    expect(sent).toEqual([
      { t: 'recruit', kind: 1, pad: false },
      { t: 'recruit', kind: 1, pad: true },
    ]);
    // The right button gives the loading up.
    click(910, 210, false, 2);
    expect(sent.pop()).toEqual({ t: 'recruit', kind: 1, cancel: true });
    // The jeep's tile as the cards.
    click(910, 310);
    click(910, 310, false, 2);
    expect(sent.splice(-2)).toEqual([
      { t: 'garage', kind: 0 },
      { t: 'garage', kind: 0, cancel: true },
    ]);
    // A portrait selects its squad and brings the camera over it, clear of the sidebar.
    click(120, 500);
    expect(control.selected()).toEqual([sq]);
    expect(cam.z).toBeCloseTo(60);
    expect(cam.x).toBeGreaterThan(30);
    expect(cam.x).toBeLessThan(50);
    // Under it, its name: nothing.
    click(120, 565);
    // On its bare ground: nothing given, nothing unselected.
    click(850, 600);
    expect(hitAt(850, 600)).toEqual({ kind: 'bar' });
    expect(control.selected()).toEqual([sq]);
    expect(sent).toHaveLength(2);
    // What a part is comes on hover.
    hoverAt(310, 630);
    expect(document.querySelector<HTMLElement>('#rts-tip')!.hidden).toBe(false);
    expect(document.querySelector('#rts-tip strong')!.textContent).toBe('circle');
    hoverAt(400, 300);
    expect(document.querySelector<HTMLElement>('#rts-tip')!.hidden).toBe(true);
    // The command bar gives the selected squad its order.
    click(310, 630);
    expect(sent.at(-1)).toEqual({ t: 'order', squads: [0], kind: 'formation', arg: 'circle' });
    // The radar's middle is the box's.
    click(900, 50);
    expect([cam.x, cam.z]).toEqual([expect.closeTo(50), expect.closeTo(100)]);
    expect(hitAt(400, 300)).toBeUndefined();
    local.abort();
  });
});

describe('the sidebar’s vehicles', () => {
  const ride = {
    slot: 0,
    kind: 0,
    state: 'up',
    hp: 8,
    left: 0,
    doing: 'hold',
    selected: false,
  } as const;

  const none = () => undefined;
  const side = (m: Partial<Motor>, bank = 90) =>
    motorHtml({ rides: [], price: 50, cost: 50, ...m }, bank, none);
  const strip = (rides: Motor['rides']) =>
    stripHtml({ ...shown(90), squads: [], motor: { rides, price: 50, cost: 50 } }, none, none);

  it('tells each one’s state in the strip: hp, countdown, destroyed', () => {
    const up = strip([ride]);
    expect(up).toContain('data-vehicle="0"');
    expect(up.match(/class="up"/g)).toHaveLength(8);
    expect(strip([{ ...ride, state: 'due', left: 4.2 }])).toContain('<span class="drop">5</span>');
    expect(strip([{ ...ride, state: 'lost' }])).toContain('<small>Lost</small>');
    expect(side({ rides: [ride] })).not.toContain('data-vehicle');
  });

  it('prices the jeep’s card, and says why it cannot be bought', () => {
    expect(side({}, 20)).toContain('class="card"');
    expect(side({}, 20)).toContain('Not enough points yet.');
    expect(side({})).toContain('class="card can"');
    const full = side({ price: Infinity });
    expect(full).toContain('2 jeeps at most.');
    expect(full).toContain('<strong>50</strong>');
  });

  it('has a portrait for the plane only once it has come, and never sells one', () => {
    expect(strip([ride])).not.toContain('Plane');
    expect(strip([{ ...ride, slot: 2, kind: 1 }])).toContain('<small>Plane</small>');
    const html = side({ rides: [{ ...ride, slot: 2, kind: 1 }] });
    expect(html.match(/data-garage=/g)).toHaveLength(1);
    expect(html).toContain('data-garage="0"');
  });

  it('shows the jeep being loaded, held or not, as a squad’s card', () => {
    const load = (paused: boolean) => side({ loading: { kind: 0, share: 0.5, paused } });
    expect(load(false)).toContain('data-garage="0" class="card load"');
    expect(load(false)).toContain('clock');
    expect(load(true)).toContain('card load held');
    expect(load(true)).toContain('On hold');
    expect(load(true)).toContain('<strong>50</strong>');
  });

  it('is absent without motor pools', () => {
    expect(motorHtml(undefined, 90, () => undefined)).toBe('');
  });

  it('prices a jeep as the fleet does: again at its share, none with two', () => {
    const shop = { ...SHOP, vehicles: VEHICLE_KINDS };
    const jeep = (slot: number, state: TacticsVehicle['state']) =>
      ({ team: 0, slot, kind: 0, state }) as TacticsVehicle;
    expect(jeepPrice([], 0, shop, false)).toBe(50);
    expect(jeepPrice([jeep(0, 'up'), jeep(1, 'due')], 0, shop, false)).toBe(Infinity);
    expect(jeepPrice([jeep(0, 'lost'), jeep(1, 'up')], 0, shop, false)).toBeLessThan(50);
  });
});
