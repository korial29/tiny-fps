// The squads' insignia by type (the user, 2026-12-24: Assault, Scouts and Heavy could not be told
// apart on the field): Assault a double chevron, Scouts a lightning bolt, Heavy a shield. Over each
// fighter (marks.ts) and in a corner of the pictures of the panel's cards, the squads' strip and
// the requisition (badge()). By a type's index in its side's kinds (tactics/data.ts SQUAD_TYPES),
// the same in each faction's shop.
import { OUTLINE } from './data';
import { outlined } from './cursors';

/** By type, in fill pixels: each its own silhouette at a marker's size (MARK_PX), 10 high outlined. */
const FILLS: readonly (readonly string[])[] = [
  ['11...11', '.11.11.', '..111..', '...1...', '11...11', '.11.11.', '..111..', '...1...'],
  ['....111', '...111.', '..111..', '.111111', '...111.', '..111..', '.111...', '.1.....'],
  [
    '111111111',
    '111111111',
    '111111111',
    '111111111',
    '111111111',
    '.1111111.',
    '..11111..',
    '....1....',
  ],
];

/** By type, 1 fill and 2 outline: their point at the bottom row's middle. */
export const INSIGNIA: readonly string[][] = FILLS.map(
  rows => outlined({ rows, hot: [0, 0], fill: '' }).rows,
);

/** Type `type`'s insignia over a picture's corner, in our side's colour (skin.ts .badge); '' for none. */
export const badge = (type: number): string => {
  const rows = INSIGNIA[type];
  if (!rows) {
    return '';
  }
  const path = (c: string) =>
    rows
      .flatMap((row, y) => [...row].map((k, x) => (k === c ? `M${x} ${y}h1v1h-1z` : '')))
      .join('');
  return (
    `<svg class="badge" style="width:${2 * rows[0].length}px;height:${2 * rows.length}px" viewBox="0 0 ${rows[0].length} ${rows.length}" shape-rendering="crispEdges" aria-hidden="true">` +
    `<path fill="${OUTLINE}" d="${path('2')}"/><path class="in" d="${path('1')}"/></svg>`
  );
};
