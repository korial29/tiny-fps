// The tactics view's markers: a chevron in the team's colour over each runner, a gold diamond over
// the hero, in screen pixels (MARK_PX CSS pixels a pixel of theirs), so that a fighter reads at 70 m
// as at 15. Drawn on a canvas of their own over the game's, nearest-neighbour: crisp in either render.
import { project, viewProj } from '../../src/client/render/camera';
import { FOV_DEG } from '../../src/client/render/constants';
import { TEAM_COLOR } from '../../src/shared/constants/core';
import type { PlayerState } from '../../src/shared/types';
import { HERO_COLOR, MARK_PX, OUTLINE } from './data';

/** 1 fill, 2 outline, by rows: the chevron points down at the runner, the diamond at the hero. */
const CHEVRON = ['2222222', '2111112', '.21112.', '..212..', '...2...'];
const DIAMOND = [
  '....2....',
  '...212...',
  '..21112..',
  '.2111112.',
  '211111112',
  '.2111112.',
  '..21112..',
  '...212...',
  '....2....',
];
/** Metres over the feet the mark stands on: over the head. */
const HEAD = 2.3;

export interface View {
  pov: [number, number, number];
  yaw: number;
  pitch: number;
  fov: number;
}

export const createMarks = (
  canvas: HTMLCanvasElement,
  teamOf: (id: number) => number | undefined,
) => {
  const pen = canvas.getContext('2d')!;
  const sprite = (rows: string[], x: number, y: number, fill: string) => {
    const w = rows[0].length;
    // Its point at (x, y): the bottom row's middle.
    const [x0, y0] = [Math.round(x) - (w >> 1), Math.round(y) - rows.length];
    rows.forEach((row, j) => {
      for (let i = 0; i < w; i++) {
        if (row[i] !== '.') {
          pen.fillStyle = row[i] === '1' ? fill : OUTLINE;
          pen.fillRect(x0 + i, y0 + j, 1, 1);
        }
      }
    });
  };
  const fit = () => {
    const [w, h] = [Math.ceil(innerWidth / MARK_PX), Math.ceil(innerHeight / MARK_PX)];
    if (canvas.width !== w || canvas.height !== h) {
      [canvas.width, canvas.height] = [w, h];
    }
    return [w, h];
  };
  return {
    draw(view: View, others: readonly PlayerState[], me: PlayerState | undefined) {
      const [w, h] = fit();
      pen.clearRect(0, 0, w, h);
      const tan = Math.tan(((FOV_DEG + view.fov) * Math.PI) / 360);
      const vp = viewProj(view.pov, view.yaw, view.pitch, innerWidth / innerHeight, 0, tan);
      const at = (p: PlayerState) => project(vp, p.x, p.y + HEAD, p.z);
      for (const p of others) {
        const team = teamOf(p.id);
        const s = !p.down && team !== undefined ? at(p) : undefined;
        if (s) {
          sprite(CHEVRON, s[0] * w, s[1] * h, TEAM_COLOR[team!]);
        }
      }
      const s = me && !me.down ? at(me) : undefined;
      if (s) {
        sprite(DIAMOND, s[0] * w, s[1] * h, HERO_COLOR);
      }
    },
    clear() {
      pen.clearRect(0, 0, canvas.width, canvas.height);
    },
  };
};
