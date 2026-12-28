# Graphics

Now that the game is at parity (see [PARITY.md](PARITY.md)), the graphics come next, then the level design. Budgets are unchanged: client 30 KB gzip (21.2 KB at the start of this phase, 24.6 KB after G3, 27.6 KB after G4), local 12 KB. Everything is still generated in code, and the GPL clone's code stays off limits.

## Steps

All four steps are done (PRs #15, #16, #17 and #18). The level design phase was dropped for a new direction: see [PLAN.md](PLAN.md).

One PR per step, each playable on its own.

| #   | Step                 | What changes                                                                                                                                                                                                                             |
| --- | -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G1  | Materials            | Bump-mapped textures (height in the alpha channel, lit per pixel by the flashlights), a specular term per material, four new materials (metal plates, wood planks, mossy stone, metal grating), and the five levels retextured by theme. |
| G2  | Atmosphere           | A light colour per sector, lava that lights its surroundings, dust motes in the flashlight beams, smoke from explosions, coloured fog.                                                                                                   |
| G3  | Post-processing      | The scene rendered to a texture: bloom on the glows and flashes, a vignette, film grain, gamma.                                                                                                                                          |
| G4  | Models and particles | Rounder walkers and flyers with better animation (a death fall), a more detailed chaingun, ejected shell casings, richer gibs and sparks.                                                                                                |

## Pixel-art mode

The pixel-art mode is the game's default render since V3 (the pixel-art plan's PR 8, 2026-12-16, a major release). The Options tab (the Escape menu's Options entry too) has a Display part with a "Pixel art" switch, and P flips it in play (the user, 2026-12-15 and 2026-12-16). The choice is kept in `localStorage` (`tiny-fps:pixel`, `src/client/options/pixel.ts`): a visit with nothing kept draws in pixel art, and a player who chose the classic render before V3 keeps it (`'0'` kept). `?pixel=1` or `?pixel=0` forces the mode on or off for the visit without keeping it: the perf harness passes one or the other (`npm run perf -- --pixel` for pixel art, the classic render without it), so its numbers do not move with the default. The shots harness drives the renderer directly and stays classic unless `--pixel`. The mode's code stays in its lazy chunk (`render/pixel/`, its own `pixel` budget in `scripts/size.mjs`), loaded by `Renderer.pixel(true)`; `tinyFps()` starts fetching it at mount when the mode is on, beside the classes' and weapons' chunks. Without `EXT_color_buffer_float` the mode draws low-res with no lines (`render/pixel/pixel.ts`).

The tab's Volume part also has a Master slider (`LEVELS[7]`, 0 dB as made) that scales every bus ahead of the limiter and the M mute.

## Marks of shots

Shots leave lasting marks on the world (the user, 2026-12-28): `marks/`, a lazy
chunk behind the loading bar (`Renderer.marks()`, `render/scars.ts`).

- **Option.** Options > Display > Details (`options/detail.ts`, `?detail=`), High
  by default. `details/data.ts` has one row a level: Low none (the chunk is never
  fetched, the picture is the one from before), Medium 96 marks for 15 s and 10
  explosions for 20 s, High 320 for 45 s and 32 for 75 s. A new level is a row,
  a new effect a column.
- **Shapes.** `marks/data.ts` `LEFT`: what each kind of shot (`STRUCK`) leaves on
  each material (`SURFACE`). Burns for plasma, lasers and the Tesla gun; chipped
  stone and wood, dented metal, starred glass and dimpled sand for lead; gashes
  for thrown steel; soot for explosions. None on the sea, a door, a body or a
  vehicle. The katana and the claws leave none: a cut on a wall gives the client
  no point of contact.
- **Walls of a map.** `WALLS` (`marks/data.ts`, the user, 2026-12-28): marks on
  Seraphfall's dark walls bare pale stone at their edge; soot on Tranquility's
  hull is one tight patch. Floors take the plain marks.
- **Where.** A mark is cut out of the triangles the map draws (`faces.ts` finds
  them by place, `cut.ts` cuts them to the mark's box), not out of the solid
  boxes, which carved maps do not draw. So it ends where the face ends. Soot
  stops at a wall (`book.ts` `boom()`).
- **Cost.** A mark is written once into its place in one buffer; the shader ages
  it. One draw, skipped once all are gone. `drawBuffers` keeps it out of the
  pixel mode's G-buffer: no ink round it.
- **Look at it.** `npm run shots -- --target <map> --cams
  marks_wall,marks_blast,marks_far,marks_ground --pixel [--detail medium]`.
