// A trial of a softer light in the pixel mode (2026-12-29), for the user to choose from pictures: in no
// menu, drawn only when `?light=moderate|soft` asks for it (npm run shots -- --light, npm run perf --
// --light); without it the picture is today's. Its numbers: render/pixel/light.ts.
export const LIGHTS = ['today', 'moderate', 'soft'] as const;
export type LightName = (typeof LIGHTS)[number];

const asked = new URLSearchParams(globalThis.location?.search).get('light');

/** The light drawn for the visit. */
export const lightName = (): LightName => LIGHTS.find(n => n === asked) ?? 'today';
