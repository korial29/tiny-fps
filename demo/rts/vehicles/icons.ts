// The vehicles' icons, plain as the command bar's (commands.ts): a jeep from its side, a plane
// from above.
import { PLANE } from '../../../src/shared/tactics/vehicles/data';

const svg = (body: string) =>
  `<svg viewBox="-8 -8 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round">${body}</svg>`;

const JEEP_ICON = svg(
  '<path d="M-7 2.500V-1H-3.500L-2-4.500H3.500L4.500-1H7V2.500"/><path d="M-1.500 2.500H1.500"/>' +
    '<circle cx="-4" cy="3" r="2"/><circle cx="4" cy="3" r="2"/>',
);
const PLANE_ICON = svg(
  '<path d="M0-7.500 1.500-2.500 7.500 1V3L1.500 1.500 1 4.500 3 6.500V7.500L0 6.500-3 7.500V6.500L-1 4.500-1.500 1.500-7.500 3V1L-1.500-2.500Z"/>',
);

export const iconOf = (kind: number): string => (kind === PLANE ? PLANE_ICON : JEEP_ICON);

/** Its picture (pictures.ts), the plain icon until it is in. */
export const carFace = (kind: number, art: (kind: number) => string | undefined): string => {
  const src = art(kind);
  return src ? `<img class="car" src="${src}" alt="">` : iconOf(kind);
};
