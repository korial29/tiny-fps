// @vitest-environment jsdom
// The sidebar (the user, 2026-12-21): buying a squad in the match is always in sight, and a click
// on each part of it does what it shows.
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Box, Rts } from './camera';
import { createControl } from './control';
import { hitAt } from './hits';
import type { View } from './marks';
import { RADAR_H, RADAR_W, fitOf, fromRadar, toRadar } from './radar';
import { buildHtml, createSidebar, squadsHtml } from './sidebar';
import type { Sidebar } from './sidebar';
import type { TacticsText } from '../../src/shared/protocol/tactics';
import type { Tactics } from '../../src/shared/tactics/tactics';
import type { World } from '../../src/shared/world';

const squad: Sidebar['squads'][number] = {
  name: 'Scouts',
  up: 2,
  of: 3,
  doing: 'hold',
  aggressive: true,
  formation: 'wedge',
  selected: false,
  cost: 40,
};
const shown = (bank: number, squads = 1): Sidebar => ({
  bank,
  income: 2,
  kinds: [
    { name: 'Assault', role: 0, size: 4, cost: 80, price: squads < 4 ? 80 : Infinity },
    { name: 'Heavy', role: 4, size: 4, cost: 110, price: squads < 4 ? 110 : Infinity },
  ],
  squads: Array.from({ length: squads }, () => squad),
  selected: [],
});

afterEach(() => {
  document.body.innerHTML = '';
  vi.unstubAllGlobals();
});

describe('the sidebar', () => {
  it('always shows each kind to buy: lit once we can pay, dim with every slot taken', () => {
    const cards = (s: Sidebar) =>
      [...buildHtml(s, () => undefined).matchAll(/class="card(?: (\w+))?"/g)].map(m => m[1] ?? '');
    expect(cards(shown(90))).toEqual(['can', '']);
    expect(cards(shown(10))).toEqual(['', '']);
    expect(cards(shown(500, 4))).toEqual(['full', 'full']);
  });

  it('tells a squad’s fighters, its reinforcement and its drop', () => {
    const s = shown(50);
    expect(squadsHtml(s)).toContain('Reinforce 40');
    expect(squadsHtml(s).match(/class="up"/g)).toHaveLength(2);
    const coming = { ...s, squads: [{ ...squad, up: 0, cost: Infinity, coming: 7.2 }] };
    expect(squadsHtml(coming)).toContain('lands in 8 s');
    expect(squadsHtml(coming)).not.toContain('data-buy');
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

  it('buys, reinforces, selects and moves the camera, and never reaches the ground behind', () => {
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
      '<div class="rts-page"><div id="side"><canvas id="radar"></canvas><div></div><div></div><div></div></div></div>';
    const root = document.querySelector<HTMLElement>('#side')!;
    const [build, squads, menu] = root.querySelectorAll('div');
    createSidebar({ root, build, squads, menu }, () => undefined)(shown(90));
    rects({
      '#side': [800, 0, 200, 700],
      '#radar': [800, 0, 200, 100],
      '[data-recruit="1"]': [900, 200, 50, 50],
      '[data-squad="0"]': [800, 300, 200, 40],
      '[data-buy="0"]': [950, 300, 50, 20],
    });
    const sent: TacticsText[] = [];
    const cam = { x: 0, y: 0, z: 0 } as Rts;
    const box: Box = { x0: 0, x1: 100, z0: 0, z1: 200 };
    const sq = { team: 0, n: 0, ids: [], role: 0 };
    const local = new AbortController();
    const control = createControl({
      cam,
      box,
      world: {} as World,
      tactics: {
        squads: () => [sq],
        team: () => 0,
        priceOf: () => 40,
        bank: () => [90, 0],
        sees: () => false,
        alive: () => undefined,
      } as unknown as Tactics,
      view: () => ({}) as View,
      toggle: () => {},
      send: m => sent.push(m),
      signal: local.signal,
    });
    const click = (clientX: number, clientY: number, shiftKey = false) => {
      for (const type of ['mousedown', 'mouseup']) {
        window.dispatchEvent(new MouseEvent(type, { clientX, clientY, shiftKey }));
      }
    };
    click(910, 210);
    click(910, 210, true);
    expect(sent).toEqual([
      { t: 'recruit', kind: 1, pad: false },
      { t: 'recruit', kind: 1, pad: true },
    ]);
    click(810, 320);
    expect(control.selected()).toEqual([sq]);
    click(960, 310);
    expect(sent.at(-1)).toMatchObject({ t: 'order', kind: 'buy', squads: [0] });
    // On its bare ground: nothing given, nothing unselected.
    click(850, 600);
    expect(hitAt(850, 600)).toEqual({ kind: 'bar' });
    expect(control.selected()).toEqual([sq]);
    expect(sent).toHaveLength(3);
    // The radar's middle is the box's.
    click(900, 50);
    expect([cam.x, cam.z]).toEqual([expect.closeTo(50), expect.closeTo(100)]);
    expect(hitAt(400, 300)).toBeUndefined();
    local.abort();
  });
});
