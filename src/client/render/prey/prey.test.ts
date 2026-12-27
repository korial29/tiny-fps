import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MAPS } from '../../../shared/maps';
import type { PlayerState } from '../../../shared/types';
import { build } from '../../../shared/world';
import type { Fill } from '../fill';
import { FOE_WIDE } from '../pixel/data';
import { createMarks } from '../pixel/marks';
import type { Programs } from '../programs';
import type { Session } from '../state';
import { GLOW_FULL, GLOW_GONE, LINE_ART } from './data';
import { glowAt, lineAt } from './near';
import { createPrey } from './prey';

describe('the fade of the prey’s glow', () => {
  it('is whole from GLOW_FULL on, with no contour, and gone at GLOW_GONE, the contour alone', () => {
    for (const d of [GLOW_FULL, 15, 80]) {
      expect(glowAt(d)).toBe(1);
      expect(lineAt(glowAt(d))).toBe(0);
    }
    for (const d of [GLOW_GONE, 1, 0]) {
      expect(glowAt(d)).toBe(0);
      expect(lineAt(glowAt(d))).toBe(1);
    }
  });

  it('goes down steadily between the two, with no jump', () => {
    const at = (i: number) => glowAt(GLOW_GONE + ((GLOW_FULL - GLOW_GONE) * i) / 90);
    for (let i = 0; i < 90; i++) {
      const step = at(i + 1) - at(i);
      expect(step).toBeGreaterThan(0);
      expect(step).toBeLessThan(0.02);
    }
  });
});

describe('the prey of a frame', () => {
  const world = build(MAPS.highline);
  // On the roof west of the long wall (x 14 to 15), as the shots' `prey` target.
  const man = { id: 1, x: 12.6, y: 26, z: 172, down: 0 } as PlayerState;
  const marked = (S: Partial<Session>, eye: [number, number, number], p = man) => {
    const sent = new Map<string, unknown>();
    const P = {
      uni: (_: string, n: string, a: unknown) => void sent.set(n, a),
      see: () => {},
    } as unknown as Programs;
    const S0 = { seeing: false, hunterMode: 0, hunterTargets: [], hunterCold: [], ...S };
    const gl = {} as WebGL2RenderingContext;
    const prey = createPrey(gl, world, S0 as unknown as Session, P, {} as Fill, () => {});
    prey.mark([p], new Map([[1, '#f00']]), '#00f', eye);
    return {
      glow: (sent.get('Vk') as Float32Array | undefined)?.[0],
      line: prey.line(1),
      n: prey.n(),
    };
  };

  it('loses its glow to the contour near the xeno, not far off', () => {
    expect(marked({ seeing: true }, [12.6, 27.6, 175])).toEqual({ glow: 0, line: 1, n: 1 });
    expect(marked({ seeing: true }, [12.6, 27.6, 187])).toEqual({ glow: 1, line: 0, n: 1 });
  });

  it('keeps all its glow behind a wall, however near', () => {
    expect(marked({ seeing: true }, [15.6, 27.6, 172])).toEqual({ glow: 1, line: 0, n: 1 });
  });

  it('leaves one who fell near his colours alone, and shows none far off or behind a wall', () => {
    const dead = { ...man, down: 100, hp: 0 };
    const near = marked({ seeing: true }, [12.6, 27.6, 180], dead);
    expect(near.n).toBe(1);
    // Under 0 (VISION_PIXEL): no glow, no column (hidden), no line.
    expect(near.glow).toBeLessThan(0);
    expect(near.line).toBe(0);
    expect(marked({ seeing: true }, [12.6, 27.6, 187], dead).n).toBe(0);
    expect(marked({ seeing: true }, [15.6, 27.6, 172], dead).n).toBe(0);
  });

  it('keeps all its glow in both of the Hunter’s visions', () => {
    for (const hunterMode of [1, 2]) {
      expect(marked({ hunterMode, hunterTargets: [man] }, [12.6, 27.6, 173])).toEqual({
        glow: 1,
        line: 0,
        n: 1,
      });
    }
  });
});

describe('the pixel mode’s line round a foe', () => {
  // The browser's own reading of a colour (colour.ts), stood in for: a pen that gives back what it is given.
  beforeEach(() => {
    const pen = { fillStyle: '' };
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => pen }) });
  });
  afterEach(() => void vi.unstubAllGlobals());
  const man = { id: 1, x: 0, y: 0, z: 0, down: 0 } as PlayerState;
  const marked = (line?: (id: number) => number) => {
    const marks = createMarks();
    const [eye, right, up]: [number, number, number][] = [
      [0, 1, 3],
      [1, 0, 0],
      [0, 1, 0],
    ];
    const none = undefined;
    marks.mark(
      () => {},
      [man],
      new Map([[1, '#ff0000']]),
      '#0000ff',
      eye,
      right,
      up,
      none,
      none,
      1,
      1,
      line,
    );
    return [[...marks.teams.slice(0, 3)], marks.wides[0]] as const;
  };

  it('is his team’s, wide from FOE_WIDE on, without the xeno’s vision near', () => {
    expect(marked()).toEqual(marked(() => 0));
    expect(marked()[1]).toBe(FOE_WIDE);
  });

  it('is the prey’s yellow, wide at any distance, up close', () => {
    const [rgb, wide] = marked(() => 1);
    rgb.forEach((c, i) => expect(c).toBeCloseTo(LINE_ART[i], 5));
    expect(wide).toBe(0);
  });
});
