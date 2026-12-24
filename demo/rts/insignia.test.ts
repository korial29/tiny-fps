import { describe, expect, it, vi } from 'vitest';
import { OUTLINE } from './data';
import { INSIGNIA, badge } from './insignia';
import { createMarks } from './marks';
import { SQUAD_TYPES } from '../../src/shared/tactics/data';
import { TEAM_COLOR } from '../../src/shared/constants/core';
import type { PlayerState } from '../../src/shared/types';

const flat = (rows: string[]) => rows.join('|').replace(/2/g, '1');

describe('the squads’ insignia', () => {
  it('are one a type, of one height, each its own shape', () => {
    expect(INSIGNIA).toHaveLength(SQUAD_TYPES.length);
    INSIGNIA.forEach((rows, k) => {
      expect(rows).toHaveLength(10);
      expect(rows.every(r => r.length === rows[0].length && r.length % 2 === 1)).toBe(true);
      for (const other of INSIGNIA.slice(k + 1)) {
        expect(flat(rows)).not.toBe(flat(other));
      }
    });
    expect(badge(0)).toContain('<svg');
    expect(badge(9)).toBe('');
  });

  it('leave the drawing to the plain chevron for no type', () => {
    expect(INSIGNIA[-1]).toBeUndefined();
  });

  it('stand over each fighter by his squad’s type, in his colour, ours outlined white if selected', () => {
    const drawn: string[] = [];
    let fill = '';
    const pen = {
      set fillStyle(v: string) {
        fill = v;
      },
      fillRect: (...r: number[]) => r[2] === 1 && drawn.push(fill),
      clearRect: () => {},
    };
    const canvas = { getContext: () => pen, width: 0, height: 0 } as unknown as HTMLCanvasElement;
    vi.stubGlobal('innerWidth', 1280);
    vi.stubGlobal('innerHeight', 720);
    const marks = createMarks(canvas, id => id % 2);
    const at = (id: number) => ({ id, x: 0, y: -2.3, z: -10, down: 0 }) as PlayerState;
    const draw = (id: number, type?: number, selected = false) => {
      drawn.length = 0;
      marks.draw({ pov: [0, 0, 0], yaw: 0, pitch: 0, fov: 0 }, [at(id)], undefined, {
        covered: [],
        points: [],
        selected: new Set(selected ? [id] : []),
        labels: new Map(),
        types: new Map(type === undefined ? [] : [[id, type]]),
      });
      return (c: string) => drawn.filter(d => d === c).length;
    };
    const count = (type: number, c: string) =>
      [...INSIGNIA[type].join('')].filter(k => k === c).length;
    for (const type of [0, 1, 2]) {
      const n = draw(3, type);
      expect(n(TEAM_COLOR[1])).toBe(count(type, '1'));
      expect(n(OUTLINE)).toBe(count(type, '2'));
    }
    expect(draw(2, 1, true)('#ffffff')).toBe(count(1, '2'));
    // His type unknown: the plain chevron.
    expect(draw(3)(TEAM_COLOR[1])).toBe(9);
    vi.unstubAllGlobals();
  });
});
