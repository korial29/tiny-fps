// A faction's crest on a canvas, from its cells (FACTION_CRESTS) in its colours.
import { FACTION_COLOURS, FACTION_CRESTS } from '../../src/client/conquest/data';

export const drawCrest = (canvas: HTMLCanvasElement, role: number) => {
  const rows = FACTION_CRESTS[role];
  const col = FACTION_COLOURS[role];
  canvas.width = rows[0].length;
  canvas.height = rows.length;
  const g = canvas.getContext('2d');
  if (!g) {
    return;
  }
  const colours: Record<string, string> = { k: '#0b0a0d', M: col.main, L: col.light, D: col.dark };
  rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (colours[ch]) {
        g.fillStyle = colours[ch];
        g.fillRect(x, y, 1, 1);
      }
    }),
  );
};
