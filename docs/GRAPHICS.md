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

The mode has four qualities (the Display part's Quality list, `src/client/options/pixel.ts` `PIXEL_SIZES`): an art pixel is 2, 1.5 or 1 CSS pixels in Low, Medium and High (the default), and one device pixel in Ultra (the user, 2026-12-28: a sharper picture, not a stronger pixel-art look). Ultra's canvas leaves the 1080p bound of the others (`MAX_PIXELS`) for a 4K one (`NATIVE_PIXELS`): at 1440 x 800 CSS pixels on a 2x screen it shades 2,882 x 1,602 pixels where High shades 1,442 x 802. What is counted in art pixels (the creases' span, the foes' team line, the occlusion's bounds, the bloom, the least width of a glow) is doubled there (`render/pixel/size.ts` `fineness()`), so it stays as large on the screen; the ink is in CSS pixels already. Tranquility's regolith and stars are read at High's footprint too (`FINE` in `render/programs.ts`, a twin of the map's program that only Ultra links): at Ultra's own, the tile's relief and a finer mip level showed twice as far, and its 25 cm lumps, cut by the 4 bands the light then had, made rows of black dots. Where High is native already (a 1x screen up to 1080p) the list does not offer Ultra, and a kept Ultra draws as High until the window comes to a sharper screen. Compare them with `npm run shots -- --target farfoe70 --pixel --dpr 2 --size 1440x800 --art 0` (`--art 1` for High).

The mode's light is soft (the user, 2026-12-29, in place of the 4 lit bands of 2026-12-15 and over a trial of 7): the sun's share, the ambient by the normal's height, the runners' fill, the skin's three planes and what glows run on without steps, at the exposure the bands had (`SUN_GAIN`), and a face the sun only grazes stays in shadow (`SUN_TOE`). The ambient occlusion is even too, from 12 taps on a spiral (`AO_SAMPLES`). The hue shift from shadow to sun, the haze's and the sky's bands, the sea, the smoke, the bloom's rings and the ink are as before. The numbers are in `render/pixel/data.ts`, the shader in `render/pixel/bands.ts` and `edges.ts`; the proof of concept (`demo/pixel.html`) keeps its 4 bands. Look at it with `npm run shots -- --target light-<map> --pixel --dpr 2` (`highline`, `tranquility`, `landfall`, `seraphfall`, `caves`).

Low, Medium and High never shade more art pixels than the canvas has (`render/pixel/size.ts` `kept()`, 2026-12-29). On a UHD screen High shaded 3840 x 2160 art pixels at 100 % scaling, and 2560 x 1440 at 150 %, for a 1920 x 1080 canvas; it now fills the canvas there, 1920 x 1080, as it did at 200 %. Medium and Low keep their ratio to High (1.5 and 2 a side): 1280 x 720 and 960 x 540 at all three scalings. Ultra shades 3840 x 2160 at all three scalings.

The world's textures are anisotropic in every render: 8 samples on the shared layers (`render/gpu.ts`), up to 16 on Highline's surfaces (`highline/surface/upload.ts`). 16 everywhere, Seraphfall's strokes included, moved no 200-pixel square of the picture by more than a quarter of a level out of 255 (2026-12-28): left as it is.

The tab's Volume part also has a Master slider (`LEVELS[7]`, 0 dB as made) that scales every bus ahead of the limiter and the M mute.

## Auto: settings picked by the machine's power

A page that passes `auto: true` to `tinyFps()` (the demo and tactics; never the perf and shots pages, `auto/harness.test.ts`) has Quality, Details and Shadows on Auto until the player chooses by hand, setting by setting (`options/setting.ts`: the URL, then the hand, then Auto's pick, then the default). The code is in `src/client/auto/`, its numbers in `data.ts`.

- **Measure** (`burst.ts`, a lazy chunk). Behind the loading screen, once all is drawn once, bursts of 12 frames of the match's map with a few fighters, in one task: `Renderer.trial()` puts the session back after, and the match's own frame is drawn over them before the browser shows anything. Each burst is timed to a one-pixel read back. The least of the bursts stands, once two in a row agree; 1.5 s at most. Low is timed when High is over the limit, Ultra when High leaves room.
- **Choice** (`choose.ts`). The cost is weighed to the heaviest map (`HEAVIER`), then the first rung under `LIMIT_MS`: Details go first, then Shadows, then Quality. Ultra only when it was timed itself, under `ULTRA_MS`.
- **Kept** as `tiny-fps:auto`, in this browser only. Measured again on another GPU name, screen size or pixel ratio, or when `MEASURE_VERSION` is raised by hand (when what a frame costs changes much), not at each release.
- **Never lowered on one bad reading** (`settle.ts`, the user, 2026-12-29). Another program on the GPU makes a fast machine read slow for a moment: a measure under the present choice is pending, the next loading measures again, and only two in a row lower it. A machine over `SLOW_MS` is lowered at once.
- **Late frames** (`late.ts`) count as a bad reading, held against the next matches; never this one's settings. A second lag in a row confirms a first even when the measure between them was fine.
- **Test my machine** (Options > Display) applies its result over the choices made by hand, after bursts long enough for a passing load (`TEST_DOUBT_MS`). Before the first play it tests at once; during a match it asks for a test while the next one loads (`tiny-fps:auto-test`, kept across a reload), and a second click cancels.
- Software rendering gets the lowest settings unmeasured; a hidden tab or the Classic render is not measured.

## The sun's shadows

Options > Display > Shadows (`options/shadows.ts`, kept as `tiny-fps:shadows`, `?shadows=` for a visit)
applies at once. **Standard** has one map of the sun, 9.4 cm a texel. **Fine**, the
default since 2026-12-29 (the user; a saved Standard stays), adds one
of 2.3 cm over the 24 m round the player, blended into the first over its last 2 m: a rope, a blade, an arm
cast a clean shadow. Palm crowns keep the soft one. The own body casts none in either. How it
is drawn and what it costs: [PERFORMANCE.md](PERFORMANCE.md#the-suns-near-shadow-window-2026-12-28).

## Light shafts

The landing has none, but one sunbeam of its own through its storm ([the storm](ASSAULT.md#the-storm-the-user-2026-12-31)).
Details' High shows the sun's light in the air on Landfall and Seraphfall, their generated maps with them,
in the caves, in the command room of Tranquility's station and through its bases' portholes, never out on its airless ground (the user, 2026-12-30: not on Highline): `shafts/`, a lazy chunk behind the loading bar (`Renderer.shafts()`, `render/air.ts`). On another map (`hasShafts()`) or below
High nothing is fetched, drawn or allocated, but while Auto times the machine: what it times is High (`auto/gauge.ts`).

- **March.** At half the resolution of High's picture (a quarter of Quality's Ultra), 28 points a ray through the sun's wide shadow
  map, which the frame has already. So a beam stands in the world, does not move as the camera turns and stays when the sun is
  off the screen.
- **Only light next to shade shows.** Each point is set against another at its own height within `ring` metres: lit beside shade
  adds, shade beside light takes back. An open field gets no veil.
- **Between two shades.** The hand-made Seraphfall wants shade on two opposite sides (`Air.between`). Its shadows are far wider than
  the ring: the light along their edges, seen from the side, piled up into pale smears and a halo at the horizon.
- **Near the eye.** A beam between two shades, or in a well, starts `EYE` metres from the eye: standing in one, he sees no veil.
- **The caves.** Outdoors (the gorge and the clearing) between two shades, with a narrow ring. Inside, only the two holes daylight
  falls through, the pit's and the great shaft's (`Decor.wells`): the shadow map lets no sun into the pit (`caves/day/rays.ts`), so
  each beam is worked out from the same cylinder as its pool of sun on the floor.
- **The moon bases' portholes** (the user, 2026-12-30: only those the sun falls on). They are panes drawn on solid walls, so each beam is
  worked out: `moonbase/sunbeams.ts` finds, once, the panes the map's own sun reaches (27 to 36 of a hall's round windows, 2 to 4 of the
  modules' portholes a base) and the box each beam stays in; `shafts/beams.ts` draws the `BEAM.most` nearest to the eye, each fading as another takes its place.
- **No band, no grain.** The 16 pixels of a 4 x 4 square start at 16 depths, and the blur averages exactly such a square.
- **Data.** `shafts/data.ts` `airOf()`: strength, the most a pixel takes (a foe behind a beam stays readable), ring, reach. The
  colour is the map's sun, a generated variant's palette with it.
- **Where not.** The Classic render and pixel art under MSAA (no distance kept), the tactics view, a vision's colours, under water.
- **Limit.** A runner near the player cuts no beam: the wide shadow map leaves him to the near one.
- **See it.** `npm run shots -- --target light-seraphfall --cams shafts,shafts_across,shafts_wing,shafts_skull --pixel --dpr 2`; also `light-landfall`, `light-seraph-gen`, `light-caves` (`well_pit`, `well_shaft`) and `light-tranquility` (`beams_*`); `_turn` turns.

## Living fauna

Details' Medium and High put animals in Landfall's scenery (the user, 2026-12-30; the pilot map: `hasFauna()` in
`render/wild.ts`, the hand-made map alone, not its generated variants, the landing or a boss's den): gulls, crabs and butterflies,
58 in High and 28 in Medium. `fauna/` is a lazy chunk behind the loading bar (`Renderer.fauna()`); at Low or on another map nothing is
fetched, linked or drawn.

- **Decoration alone.** The client's own: no host, no protocol, no hit, no sound. They tell nothing of a foe: they fear
  the own player (`Fauna.near()`), the own shots, and the bursts and explosions this client draws anyway (`Fauna.stir()`, off the tracer).
- **Lives** (`life/`). A small state an animal, stepped each frame: gulls glide, bank and beat by bursts, stand on perches and leave
  them when scared; crabs dash sideways; butterflies flutter round a home. Each has its own size, pace, phase and pauses. They keep
  clear of the world's solids; `life.test.ts` runs four minutes of it.
- **Shapes** (`shape/`). One mesh a kind, built at load: the gull's holds both flight and folded wings. The vertex shader (`glsl.ts`)
  bends wings, claws and legs from sixteen numbers a copy (`pose.ts`): one instanced draw a kind.
- **Light.** The simple program's pieces, handed over by the renderer (`Programs.bring()`), so no other map's program changes. Gulls and butterflies cast in
  the Fine shadows' near window. A crab, lower than that map's bias, has its own shade under its shell and feet instead (`SHADE_VERT`), whatever the
  Shadows option. Past `INKED` metres pixel art draws no ink round them:
  it turned a white gull black.
- **Another map** needs a `Habitat` (`data.ts`) and its line in `hasFauna()`.

## Marks of shots

Shots leave lasting marks on the world (the user, 2026-12-28): `marks/`, a lazy
chunk behind the loading bar (`Renderer.marks()`, `render/scars.ts`).

- **Option.** Options > Display > Details (`options/detail.ts`, `?detail=`), High
  by default. `details/data.ts` has one row a level: Low none (the chunk is never
  fetched, the picture is the one from before), Medium 96 marks for 15 s and 10
  explosions for 20 s, High 320 for 45 s and 32 for 75 s, Ultra the same and the
  [light shafts](#light-shafts). A new level is a row,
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
