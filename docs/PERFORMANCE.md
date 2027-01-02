# Performance

What a frame costs, where it went, and the rules every change has to keep. Written after the
audit of 2026-11-14 (the user: lags in a match). Read it before adding anything that is drawn every
frame: a piece of a runner, of the own body, a prop, a vehicle.

## The budget

A frame at 60 Hz is 16.7 ms for everything: the client's JavaScript, the WebGL calls and the GPU.
The JavaScript that builds the frame's geometry has to stay well under it, **8 ms for a match
frame** (the own body, one runner near, eight far, the traffic), so that a slower laptop still
holds 60 Hz.

The host is not the problem: `Room.tick()` with one person and bots up to 10 costs 0.09 ms, half a
percent of its tick. Lag in this game comes from the client's frame.

## Where the time went

### Headless Chrome, 2026-11-21

On an Apple M4 Pro, a local 4 v 4 (one person and seven bots), stationary at the spawn, measured
for 10 seconds after warm-up in Chrome headless at a 1200 by 2029 CSS pixel viewport and DPR 1.
The game's animation callback is timed on the CPU, and WebGL timer queries measure its GPU work.
The baseline is a separate checkout of the unmodified code. On Highline the callback's median and
90th percentile fell from 6.5 and 6.8 ms to 4.9 and 5.2 ms (two after runs agreed), a 25% median
reduction. On Tranquility one run fell from 6.1 to 4.9 ms; another after run was 5.7 ms. These are
not a 30% improvement across the runs. The GPU query medians varied from 4.1 to 4.9 ms across the
Highline runs; this short, shared-GPU measurement does not establish a GPU improvement.

The rack's rigid guns and the rigid part of a pickup vest are built into the GPU store at load;
only their transforms and the vest's pulsing shield change in a frame. `tri()` writes directly into
a frame's typed buffer, and armour corners keep the rest normals that do not change
with the pose. The boxes remain on the CPU: moving each box to its own GPU draw made this scene
slower. A smaller version without a separate typed-buffer path in `place()` measured 4.8 ms on
Highline and 5.0 ms on Tranquility in the same headless test. The own body's close skin must retain
`relax()`: a direct move to the existing flesh shader
was fast but moved some vertices by 6 cm. Test fights and flight separately; this spawn view does
not cover them.

Every runner, the own body and the vehicles are rebuilt on the CPU each frame: the skin is skinned
in JavaScript (`skin()`), the armour is cut out of it (`armor()`), then hands, pads, guard, helmet,
guns are placed vertex by vertex into the frame's vertices (`v` in `Renderer.frame()`), which are
copied to a `Float32Array` and uploaded. The cost is per vertex, every frame, so it is the vertex
count that decides.

Measured in Node (same V8 as Chrome) on an M-series Mac, then checked in the browser pane:

| Measure                                         | Before                  | After               |
| ----------------------------------------------- | ----------------------- | ------------------- |
| Match frame, Highline (own body, 1 near, 8 far) | 43 ms                   | 9.7 ms              |
| Match frame, Tranquility                        | 34 ms                   | 8.9 ms              |
| Same frame in the browser (Chrome's V8)         | 33 ms                   | 9.3 ms              |
| In the game, browser pane, Highline, 8 bots     | 39.5 fps                | 60 fps (the screen) |
| The same: a frame's CPU (median, 90th)          | 23.4 ms, 28.7 ms        | 8.4 ms, 9.1 ms      |
| The same: a frame's GPU (median)                | 7.7 ms                  | 8.2 ms              |
| Own first-person body                           | 10.6 ms                 | 6.5 ms              |
| Ninja far away (lod 0)                          | 3.4 ms, 23 000 vertices | 11 000 vertices     |
| Ninja's hood (`dress()`), close                 | 8.9 ms                  | 3.1 ms              |
| Both hands, close                               | 5.1 ms                  | 0.8 ms              |
| First close marine's armour (`cook()`)          | 440 ms freeze mid-match | 290 ms, at map load |
| Her close hair, first of the five styles        | 373 ms freeze mid-match | 370 ms, at map load |

What made the difference, and is now a rule:

- **The guard and the shoulder pads had no level of detail.** A runner 30 m away drew 8 900
  vertices of guard and 6 000 of pads, more than his whole skin. They now take `far`.
- **The hands were built from scratch every frame**, ten thousand vertices of tubes and closures,
  though they change only when a grip does. They are now built once in the hand's own space per
  set of parameters (`hand()`'s cache) and only carried to the wrist.
- **`dress()` worked per triangle corner**: each skin vertex is the corner of about six triangles, so
  it did the same `atan2`, `turn()` and skull lookup six times. It now works once per vertex.
- **One-off work happened in a frame of the match.** An armour's recipe is cooked the first time a
  skin is drawn with it: 290 ms for the close one, the moment someone runs up to you.
- **Small allocations in loops over vertices**: `turn()` returning arrays, `for (const h of [k, k + 3])`,
  `const [a, b] = [x, y]` on fresh literals, `.map()` inside `push(...)`. Written out as scalars,
  the same arithmetic in the same order.
- **The frame's vertices were a `number[]` built afresh each frame.** Appending to a JS array that
  grows to millions costs about 4 ns a number (V8 copies it into ever larger stores), against 0.5 ns
  into a typed array; a match frame writes some 2 million. They now go into a `Verts` (`verts.ts`):
  a `Float64Array` that only grows, kept by the renderer from frame to frame, with a `length` that
  is the write cursor. That alone took the frame from 18 to 9.7 ms.

What is still to look at:

- **The GPU, on a weaker machine.** On an M-series Mac a frame takes about 8 ms of GPU at 1.9
  million pixels (the canvas is capped at `MAX_PIXELS`, 2.1 million), unchanged by this work: not
  the bottleneck there. Each shadow map (the sun's and each shadowed spot) draws the whole level,
  city and skyline included (216 000 vertices on Highline), then the scene draws everything once
  more at 4x MSAA in RGBA16F. On an integrated GPU, look there first.

## The audit of 2026-11-15

The game had gone back under 60 fps (the user: a new audit). Measured in Chrome with the real GPU
(an M2, 1728 by 1013, a local game with 8 bots), then each of the 21 commits since #253 in turn:

| Measure                          | #253   | Before the fix | After     |
| -------------------------------- | ------ | -------------- | --------- |
| Highline: frames a second        | 60     | 51 to 56       | 60        |
| Highline: a frame's GPU (median) | 7.1 ms | 15.8 to 17 ms  | 9.5–11 ms |
| Highline: a frame's CPU (median) | 6.7 ms | 13 to 18 ms    | 8.5 ms    |
| Tranquility: frames a second     | –      | 52 to 57       | 59 to 60  |
| Tranquility: a frame's GPU       | –      | 15.5 to 17 ms  | 14.6 ms   |

The GPU was the bottleneck, and two changes made it so. The CPU's time went up with it only
because the GL calls wait on a GPU that is behind.

- **The skin's texture (#269) worked out seven 3D noises on every pixel of the screen**, the city's
  included, though all of it was multiplied by `kb`, 0 off the skin. A shader does what it is told
  even when the result is multiplied by zero: 3.7 ms a frame. They now run under `if(kb>0.)`.
- **The moon's globe, stars, craters and orbit fade (#259) cost Highline 2.4 ms a frame** without
  ever running there: uniforms at 0 kept them from running, not from weighing on the program (its
  registers, so how many pixels the GPU shades at once). `fragOf()` compiles them in only for a map
  that has the moon (`#define MOON`, the blocks under `#ifdef MOON`).

The same frames before and after, time frozen, from the rooftop, the moon's ground and orbit, are
the same to the byte.

Still to do, found by the same audit:

- **Close hair is made the first time a woman comes within `CLOSE`**: 53 to 113 ms a style, in a
  frame of the match (rule 5), 412 ms for the five. `dressed()` should make them at the map's load.
- **Close hair is made the first time a woman comes within `CLOSE`**: done in #276, made at the
  map's load.
- **The own body is 70 % of a frame's JavaScript**: 4.1 ms (2.6 at #253), the marine's armour on
  it 73 000 vertices since #257. #277 works out each shared corner once: 2.3 ms.
  Since 2026-12-03 its plates off the screen are neither worked out nor sent (`cull()` in
  `armor/wear.ts`): some 1.8 to 0.5 ms on Landfall. This holds only because the own body is drawn in
  the view alone and casts no shadow.

### Tranquility in 2 v 2

The user had lag playing 2 v 2 on the moon after the fixes above. Running about a local game in
Chrome (the same M2), it ran at 50 to 54 frames a second with 47 to 62 pauses of 35 to 87 ms in
20 s. Standing still away from the bots, or on Highline, it was smooth.

The host is not it (a tick costs 0.18 ms there with 4 bots, none over 5 ms), and neither is the
upload of the frame's vertices, although `bufferSubData` led the profile: it only waited on a GPU
that was behind, and three buffers in turn changed nothing. The GPU was behind when astronauts came
near: three at 3 m took a frame from 14 to 36 ms. It was the pixels' cost (none at a quarter of
the pixels, none with flat shading) and the moon's own (three marines as close on Highline cost
nothing). The armour's wear (#267) and the stars in the sky that a reflection asks for (`K1(r,0.)`,
#259) cost next to nothing alone, but together they made the shader three times as dear. Taking
out either one was enough, which looks like a program too big for the GPU's registers.

The stars are now drawn only where the sky is asked for at a width (`px > 0`): the sky itself and
the orbit's fade, not a reflection, where they were a few dots on a visor. In the game, 2 v 2: 60
frames a second, no pause over 35 ms in three runs of 20 s, a frame's GPU 24-31 ms at the 90th
percentile down to 14 ms. Close up, 10 to 14 pixels in 400 000 change, by 22 levels at most.

### Climbing over the moon (2026-11-19)

The user: laggy on Tranquility as the ship climbs. The GPU of a frame looking down (pitch -0.9) on
the M2 at 1728 by 1013, base then after, from a scratch page at fixed heights:

| Height | 2 m  | 30 m | 100 m | 200 m | 290 m | 320 m | 400 m | 600 m | 900 m |
| ------ | ---- | ---- | ----- | ----- | ----- | ----- | ----- | ----- | ----- |
| Before | 11.5 | 17.0 | 19.2  | 23.5  | 25.4  | 39.1  | 36.6  | 30.3  | 18.8  |
| After  | 11.3 | 14.2 | 15.3  | 15.2  | 14.2  | 14.8  | 13.6  | 11.8  | 12.2  |

Every view, any pitch, is 15.7 ms or less after (40.5 before). The globe's crater loop (`cr()`, up
to 7 octaves of 8 cells, all at least a pixel wide from orbit) was the cost, and over the seam every
crater pixel paid for the ground and for the globe and blended the two. The globe is now shaded once
a frame at half the frame's size and read by the sky and the fading crater; a pixel faded through
skips the ground. On the ground nothing changes: the globe is off under `GLOBE_FROM`.

Then each class at 3 m and from 15 to 40 m (the user: which one costs, after the work on all
three). The CPU is no problem (a runner 0.05 to 0.3 ms a frame, a close astronaut 0.7); the own body
of a marine or an astronaut is 3.5 ms (97 000 vertices). On Highline the marine, the ninja and the
xenomorph cost the same, about 3 ms of GPU for three at 3 m. On the moon three astronauts at 3 m
took 17.4 ms, three xenomorphs 16.3: the ninja's quilting, cloth, boots and brushed metal, which
never run there (the moon offers no ninja), slowed every pixel through the shader's registers.
`fragOf()` compiles them in only where he is offered (`#define NINJA`): 15.7 and 14.7 ms, the
pixels the same to the byte. Taking the skin's texture out too would win 1 ms more, but a head cut
off shows skin on the moon.

Then the scene's shader in parts (the user, 2026-11-19): one source compiled three times by
`fragOf()`, `LAND` for the map, the sky and the depth passes (no skin, armour wear, hair, chitin or
ninja), `FLESH` for the runners, the vehicles, the effects and the own body (no regolith), `ORB` for
the globe alone. Each program keeps its own uniforms: `uni()` keeps the last arguments of each and
`use()` sends a program what changed since it last drew. Three at 3 m, all in one program against
the parts, alternated on one build, the pixels the same to the byte:

| Three at 3 m            | One program | Parts      |
| ----------------------- | ----------- | ---------- |
| Tranquility, astronauts | 13.1, 13.2  | 11.8, 12.8 |
| Tranquility, xenomorphs | 12.3, 12.3  | 12.6, 12.5 |
| Highline, marines       | 12.6, 12.9  | 12.6, 11.5 |
| Highline, ninjas        | 10.9, 11.3  | 9.8, 9.4   |
| Highline, xenomorphs    | 12.1, 12.2  | 10.5, 10.9 |

The globe's own program did most of it: its code had stayed in the program that draws everything
else. Against the start of the day, three astronauts at 3 m on the moon went from 17.4 to about 12.3
ms, and looking down from a ship at any height is 13 ms at most.

Then where a frame's GPU goes. The shadow passes are 0.3 to 1.1 ms of it (the whole map's vertices
in the sun's pass included): caching the static shadows or culling what is out of view would win
half a millisecond at most on an M2. The pixels are the cost. The colour pass had alpha to coverage
on for everything, though only smoke and hair need it: it keeps the GPU from skipping the pixels
something in front hides (an M2's hidden surface removal). On only for what moves (`moving()`,
`still()`), the same pixels to the byte:

| Empty view, then three at 3 m | Before     | After     |
| ----------------------------- | ---------- | --------- |
| Highline, ninjas              | 8.3, 10.9  | 7.0, 9.9  |
| Tranquility, astronauts       | 11.4, 14.0 | 9.3, 12.8 |

4x MSAA costs 1 to 2 ms (1x instead): a filter in its place would take part of that back for less
clean edges, so it stays.

### The sun's near shadow window (2026-12-28)

Options > Display > Shadows, Fine (`options/shadows.ts`, `Renderer.shadows('fine')`) adds a second map
of the sun over 24 m round the player (`src/client/render/cascade/`), 2.3 cm a texel against the wide
window's 9.4 cm. It is a sixth layer of the same array (4 MB) and one more depth pass a frame. The
scene's programs get it as twins (`SHARP`). Standard is pixel-identical to the picture
before the option. Fine is the default since 2026-12-29 (the user): on Landfall the monkey's median was 16.7 ms, its
p99 17.7 ms (seed 1, Pixel High), at 60 fps.

- **Soft crowns.** The crowns of Landfall's palms go to a seventh layer (4 MB more, on that map
  alone) at the wide window's texel: at 2.3 cm their triangles were saw teeth on the sand. Their trunks
  (`Instances.hard`) are in the near map.
- **No runner twice.** One whole inside the near window's core is left out of the wide map, which the
  shader does not read there (`cascade/cull.ts`); so is one out of the wide window.
- **A level under.** Close up, a marine, a ninja or an astronaut casts in the near map with the skin and
  the armour of the level under (`Flesh.low`), if they are built: a frame builds nothing for a shadow.
- **Thin blades.** A katana edge-on to the sun is narrower than a texel: a strip of 14 points along it
  (`Draw.l`) is drawn at nine offsets of a texel, three texels wide, so the line has no beads.

Vertices of the sun's maps, all layers together, in one frame: one fighter at 3 m, then ten round
him (the `man3` cameras). Fine at first drew both maps whole:

| Map         | Fighters | Standard  | Fine at first | Fine    |
| ----------- | -------- | --------- | ------------- | ------- |
| Highline    | 1        | 155,163   | 312,669       | 127,575 |
| Highline    | 10       | 699,708   | 1,480,383     | 514,791 |
| Tranquility | 1        | 350,394   | 591,225       | 392,115 |
| Tranquility | 10       | 903,057   | 1,775,175     | 858,246 |
| Landfall    | 1        | 551,253   | 751,293       | 566,199 |
| Landfall    | 10       | 1,095,798 | 1,919,007     | 953,415 |
| Seraphfall  | 1        | 451,725   | 733,467       | 548,133 |
| Seraphfall  | 10       | 996,270   | 1,901,181     | 935,349 |

Fine is linked with the pixel mode's programs behind the loading bar. The first switch in a match
links the twins at once: 136 ms on Landfall (four programs, headless Chrome on Metal), with the menu open; the
next ones 0.2 ms. Both harnesses draw it by default (`npm run shots`, with the `shadows-*` targets; `npm run perf`, its
monkey and its counters); `--shadows standard` takes the other in either. Against a tree from before the option,
compare pixels with `--shadows standard`.

Under the rock (`Decor.sunlit`, the caves) the near pass follows the wide one's rule: none, and no
window for the shader, while no place in the sun can be seen (`cascade/sunless.test.ts`).

### The shadow maps' own program (2026-11-25)

The shadow maps drew with the colour programs, which returned at once in the depth pass (`Z<0`):
the colour's code still held the registers of every shadow map's pixel. They now draw with `DEPTH`,
the same `VERT` and a fragment shader that only discards the smoke and what casts no shadow. On the
M2 (Metal) at 1600 by 900, a frame's GPU (median, base then after, three runs each), the pixels the
same to the byte:

| Scene                                  | Before       | After        |
| -------------------------------------- | ------------ | ------------ |
| Highline, a marine, a ninja and a xeno | 14.3 to 14.5 | 13.9 to 14.1 |
| Highline, no runner                    | 7.4 to 8.1   | 7.2 to 7.5   |
| Tranquility, three astronauts at 3 m   | 20.2 to 20.9 | 18.7 to 19.7 |
| Tranquility, three xenomorphs at 3 m   | 16.9 to 17.7 | 16.4 to 17.1 |

### The scene's target in 11-11-10 bit floats (2026-11-25)

The scene drew into a 4x MSAA target in RGBA16F, 8 bytes a sample, resolved into a texture of the
same format. Nothing reads its alpha back (alpha to coverage and the blend take the shader's), so
both are now `R11F_G11F_B10F`, 4 bytes a sample. The globe keeps RGBA16F (the crater fades into it by
its alpha) and so do the bloom's blurs: at 11 and 10 bits their sums moved the halos by up to 15
levels of 255. On the M2 at 1600 by 900, a frame's GPU (median, base then after):

| Scene                                  | Before       | After        |
| -------------------------------------- | ------------ | ------------ |
| Highline, a marine, a ninja and a xeno | 14.5 to 14.6 | 13.1 to 13.4 |
| Tranquility, three astronauts at 3 m   | 18.8 to 18.9 | 17.9 to 18.0 |

A pixel changes by about one level of 255 (the blue, with a 5-bit mantissa, a little more), 9 at
most, on the brightest surfaces. Everything in the 11-11-10 format would save 0.5 ms more, with the
halos changed by up to 15 levels.

### The map drawn by the runs in view (2026-11-25)

Every pass drew the whole map: the sun's shadow window, about 90 m a side, got all of Highline's
216 000 vertices and Tranquility's 529 000. `cells()` (`render/cells.ts`) cuts the map's opaque vertices at
load (20 to 27 ms) into runs of neighbouring triangles, 48 m at most unless one triangle is bigger,
each with its bounds; `seen()` keeps the runs whose bounds reach into a pass's frustum and draws
through short gaps between them (25 to 130 µs a pass). The runs keep the triangles' order, so the
depth ties between coplanar faces fall as before, and a triangle outside a frustum gives no pixel:
the frames are the same to the byte. From the spawns the sun's pass draws 2 to 6 % of Highline and
about 20 % of Tranquility, the view a quarter to four fifths. On the M2 at 1600 by 900, a frame's
GPU (median, base then after):

| Scene                                  | Before       | After        |
| -------------------------------------- | ------------ | ------------ |
| Highline, a marine, a ninja and a xeno | 12.4 to 12.8 | 12.1 to 12.3 |
| Highline, no runner                    | 5.7 to 5.8   | 5.5 to 5.6   |
| Tranquility, three astronauts at 3 m   | 17.6         | 16.6 to 16.7 |
| Tranquility, three xenomorphs at 3 m   | 14.7 to 15.1 | 14.3 to 14.4 |

The renderer's tests read a pass's run draws as one draw of the whole map (`test/draws.ts`);
`render/cells.test.ts` checks the cut on Highline itself.

### The vision's code, only in its frames (2026-11-26)

A frame on the real GPU (headless Chrome, 8 bots, a timer query round the frame) was cut one part
of the fragment shader at a time: an early `return;` at successive points of `main()`, or a block
put behind `if(false)`, the shader rewritten in `shaderSource`. What came out of it, on Highline:
the sun's shadow, the reflections, the lights, the shadow pass and the bloom each cost 0.1 to
0.5 ms, but the xenomorph's and the Hunter's vision, the `if(Vn>0){...}` that never runs outside
it, cost 2.9 ms of a 7.5 ms frame (4.6 ms of a 9.2 ms one once the mirrors were in the shader).
Dead at run time, it still took registers from every pixel (the rule of fragOf()). It is now behind
`VISION`: the map's and the bodies' programs are linked without it, and a frame of a vision draws
with their twins that have it (`see()`, `sightOf()` in createRenderer), linked when a xenomorph or
a Hunter is in the match (`wear()`), or on the first frame of the vision if not.

| Map         | Before | After  |
| ----------- | ------ | ------ |
| Highline    | 9.2 ms | 4.6 ms |
| Tranquility | 8.5 ms | 7.1 ms |
| Landfall    | 9.3 ms | 9.2 ms |

The same method found the rest: the lights' loop at 0.5 ms (PR #426 took what could be taken), and
half the frame in the fragment shader. A segment timer per framebuffer does not work on the M-series
GPU: the passes overlap and the sums are above the frame.

## Moving the work to the GPU

The plan agreed on 2026-11-14 (the user), one step and one PR at a time, the size budget raised by
what each step costs:

1. **Rigid pieces through the store** (done): `render/store.ts` keeps a piece built once at the origin
   (`mesh()`); a frame lists where each one stands (`Pieces`: a turn, a place, a scale) and the scene's
   vertex shader places it (`R` in `VERT`), in the shadow passes and the scene alike. The runners'
   pads, collar, guard, helmets, pack, crotch panel, pouch and the ninja's blades go there (`soldier()`'s `list`,
   `pads()`'s). Without a list (the tests, the own body, a runner coming apart) the old path draws
   them into `out`, and the `store.highline*` and `store.moon*` tests check both give the same triangles. Measured: 202 000 to
   159 000 vertices written a match frame, the frame's CPU 9.7 to 8.7 ms in the browser, the GPU's
   time the same.
2. **Guns, katana, cars, and the own hands** (done): the gun's and the rail gun's and the rifle's
   bodies and the katana's blade go through the store when lit (`held()`'s and `sword()`'s
   `list`; while one comes on, its glow is dimmed on the CPU and it stays in `out`), and so do the
   cars (`traffic()`'s drawer, one piece by paint). The runners' hands were already found in
   `hand()`'s cache; the own body's were not: a grip's curl eased onto its 0.9 wandered in its last
   bits frame to frame and built both hands again each time, so `hand()` rounds its numbers to a
   billionth. Measured in Node: Highline 8.9 to 8.0 ms, Tranquility 8.2 to 6.4 ms (medians), its
   spikes of 120 ms gone.
3. **The runners' skin and armour, in the vertex shader** (done for the marine and the astronaut):
   they go together, since `armor()` reads the skinned skin back. `render/flesh.ts` puts a skin's vertices
   (place, normal, joints, weight, shade, and the face's channels as records), its corners and the
   armour's vertices (their skin triangle, each corner's weights and distance, the swell's slope) in
   `render/store.ts`'s `data`, a float texture read by `texelFetch` with no vertex array; a frame sends a
   runner's 25 dual quaternions, his palette and his face's weights. `VERT`'s modes 1 and 2 are
   `skin()` and `armor()` for one vertex; `test/flesh.ts` is their twin in JavaScript, and
   the `store.highline*` and `store.moon*` tests check it draws what the CPU draws: places within a tenth of a millimetre,
   colours as they are, a few armour walls' normals a degree or two off (slivers 1.5 mm tall whose
   own normal takes the floats' error). Measured in Node: Tranquility 5.9 to 3.8 ms a frame,
   Highline 7.0 to 6.3 ms (half the runners there being ninjas, still on the CPU).
4. **The ninja** (done): his hood (`dress()`) works out each head vertex from `scalp()`, too much
   for a shader, so `skinOf()` bakes it for each skin and each face's traits (a player's, constant):
   the skin at rest shaped by the traits, `dress()` on it, its pressed places taken as the rest's and
   its bare share kept per vertex (`hb` in `VERT`). The shader then adds only the expressions, none
   under the guard. `render/store.face.test.ts` holds every expression at its full, alone, within 0.1 mm of the
   CPU's (0.08 mm at most: the jaw stays behind the guard), and the hood's colour within a fraction of
   a level of 255. Measured in Node: Highline 6.2 to 4.0 ms a frame. The first build of it went
   through `skin()` with a plain array and slowed every `skin()` after it (the own body's too) by
   three milliseconds a frame: rule 9.

The own first-person body stays on the CPU: `relax()` smooths its shoulders once posed, which a
vertex shader cannot do. Its armour was most of its time (the audit of 2026-11-15: 3 of the
marine's 4 ms, 73 000 vertices): `armor()` worked out each triangle's three corners, and a corner
is shared by two or three triangles (73 000 corners, 26 600 distinct on the marine). It now works
out each distinct corner once (`shared()`, kept per wearer with the recipe), then writes the
triangles from them: the same floats, 4.0 to 2.3 ms for the marine, 1.5 to 1.2 ms for the ninja.
Leaving out the plates the eye never sees did not pay: drawn from the bots' states and the routes'
hangs and climbs at six pitches, the back plates and the shoulder blades do show (the camera sits
behind the head on a ledge), and what never showed (the belly's plate, the gusset, the hips' straps)
is 2.5 % of it.

## The xenomorph (2026-11-16)

An audit of the xenomorph (#279) found one runner of it five to twelve times dearer than an
astronaut, and up to fifteen people can play it on the moon. Measured in Node (`soldier()` with the
store's list, as in the game), one runner a frame, and the first frame of one in a fresh process:

| Measure                    | Before           | After            | Astronaut        |
| -------------------------- | ---------------- | ---------------- | ---------------- |
| Far (lod 0): CPU, vertices | 0.74 ms, 23 094  | 0.12 ms, 10 680  | 0.06 ms, 10 344  |
| Near (lod 1)               | 1.62 ms, 75 993  | 0.17 ms, 70 281  | 0.16 ms, 41 040  |
| Close (lod 3)              | 3.44 ms, 182 892 | 0.31 ms, 169 647 | 0.67 ms, 139 860 |
| Pieces drawn a pass        | 23               | 14 far, 17       | 9                |
| First frame of a close one | 104 ms           | 7 ms             |                  |
| Its own first-person body  | 2.9 ms           | 1.2 ms           | 2.9 ms           |

- **The spine and the neck's pipes were rebuilt every frame through `sheet()`**, which allocates per
  triangle: 60 % of its time. Both only follow joints, so the back's half of the spine and the pipes
  are baked into its skin (`backOf()` in `xeno/back.ts`, appended by `shape()`), each point on the two
  joints of the bones it lies between, and `flesh()` poses them. The tail was on the CPU
  (`tail()`, written straight into `out`; its first ring is the skin's last, on the pelvis alone,
  so there is no crack). It is now bent by the GPU, in the section below; `tail()` stays for the
  path without a store list.
- **Its rigid pieces were made on first sight**: 70 to 90 ms for the close skull. `partsOf()` lists
  them, one piece per joint where they were several, and `render.ts` makes them at the map's load.
  The skull works out each node of its grid once (it is the corner of six triangles), and its close
  grid is 50 by 72, packed harder round the eyes, where it was 64 by 92: the same steps round the
  orbits, a third fewer vertices.
- **Its far level kept most of the near one**: every rib row, every toe's knuckle and pad, the pipes.
  Far, every third row of ribs, the toes' digits and claws, no pipes; near, the veins' trunks alone.
  `soldier/kit.test.ts` holds the far one under 11 000 vertices and a quarter of the near one.
- **Hair-thin pieces cast no shadow**: a `Draw` with `s` (the veins, the teeth, the eyes' glow) is
  left out of the depth passes.
- **Its claws grew every hand vertex every frame**, about the wrist; `hand()` now grows its cached
  hand once (`grow`), hers too.

### Its tail on the GPU and the survival kill stalls (2026-12-01)

Survival stuttered from wave 4 (twelve xenomorphs from wave 2 with four humans), facing about ten
of them in melee. The simulation took under 1 ms a tick, so the cost was drawing.

- **Each kill stalled 20 to 55 ms.** `track()` in `ragdoll/limbs.ts` skinned a human limb with `sever()`
  and dropped it with `fall()` every frame (every point of the piece each step; 240 steps at once on
  `LIMB.BURST`), though a xenomorph's piece is never drawn: `soldier()` draws only the stump,
  `gash()`. `stump()` now builds just the place of the cut, where the acid sprays, and a xenomorph's
  pieces only age. Twelve close xenomorphs dying, each burst: 32 to 56 ms, now 4.5 ms.
- **The first kill of each limb stalled 18 to 104 ms**: `gash()` and `husk()` were built on first
  use. `warmSteps()` builds them at load for the levels 0, 1 and 3 (about 109 ms, with `straightOf()`
  about 21 ms). The first head: 104 ms, now 10 ms.
- **The tail moved to the GPU** (`xeno/bend.ts`, shader mode `Sm == 4`). It was 70 % of a
  xenomorph's CPU time and its 11 520 close vertices went up every frame. `straightOf(lod)` builds
  it once, straight along +z, in the store; `bent()` sends dual-quaternion frames (the first ring on
  the pelvis, one per ring in the first `DENSE` vertebrae, where the curve hairpins, then one per
  vertebra end: `FRAMES` at most, the size of `Sq`). A vertex's red holds the z it bends at; green
  and blue the part of a fin's chord that stretches with the tail. The stinger is a rigid piece.
  `tail()` was split, a pure move, into `shapeOf()`, `firstOf()`, `sweep()` and `stingOf()`. One
  small visual change: `sweep()` squares a fin's up to the tangent (it sheared fins by about 10 cm
  near the root), on the CPU path too.

Twelve xenomorphs on Tranquility, in Node, one frame (CPU, as `soldier()` with the store's list):

| Level | Before  | After   |
| ----- | ------- | ------- |
| Far   | 1.38 ms | 1.16 ms |
| Near  | 6.39 ms | 1.35 ms |
| Close | 5.78 ms | 3.21 ms |

The vertices uploaded a frame at close fell from 138 240 to 0. The totals did not change (turntable:
191 184 close, 72 990 near, 10 179 far); each xenomorph costs two more draw calls. Against `tail()`
the bent tube is within 9 mm (17 mm far), its fins within about 1 cm at rest and in a strike, and
3 to 6 cm only near the tip while the stinger aims. `xeno/bend.test.ts` holds it to 1.5 cm.

### A glory kill without the stall (2026-12-03)

The frame a katana took a limb off a marine in armour stalled by about half a second.

- **The armour of the cut body was cooked anew on its first draw.** A severed part was a body of
  its own, so its armour was built and sent to the GPU from scratch. `Skin.of` (`skin/lofts.ts`,
  set by `sever()` in `skin/severed.ts`) now ties a part to its whole body, and `render/flesh.ts` draws runs
  of the whole body's armour, already on the GPU (`wear.ts` lists its triangles limb by limb).
  `partial()` in `wear.ts` filters the recipe for the CPU path.
- **A human head burst by the fists or eaten by a xenomorph was skinned and dropped 240 steps at
  once**, though never drawn. `ragdoll/limbs.ts` now uses `stump()`, as for xenomorphs.

Kill frame, CPU in Node (Highline, close level, animate and draw), not browser timings:

| Kill                  | Before | After |
| --------------------- | ------ | ----- |
| Katana, first marine  | 530 ms | 25 ms |
| Katana, later marines | 10 ms  | 6 ms  |
| Fists                 | 40 ms  | 4 ms  |

The data sent to the GPU on a first beheading fell from 8 MB to 1.6 MB (measured after the recipe
filter, before sharing the armour).

- **The first beheading is warmed up at load.** `sever()` skins the limb into a kept `Verts`, and
  `outfit()` in `render/shots.ts` prepares the beheaded body and the head for the shader
  (`skinOf()`) at levels 0, 1 and 3. Other limbs are still prepared at their first cut (1.6 MB each
  close up). Katana kill frame, close level, two runs: the first kill about 20 ms to 11 ms (530 ms
  before this PR), later kills about 4 ms to 1.4 ms.
- **A dead marine's hands were built again every frame.** Going limp, they cost 4 to 5 ms a frame
  for the 60 frames after each death. `hands.ts` now rounds the fingers' curl to a twentieth
  (`notch()`) for every runner, as the ninja's and the xenomorph's hands already were: about
  0.5 ms. On a long gun, the other runners' fingertips move by 4 mm at most.
- **A beheading is rehearsed at load.** `warmSteps()` (`soldier/rehearse.ts`) draws a beheaded
  marine once, for nobody, a slice at a time, so the first kill finds the hands built and the code
  compiled (the man's build only; some 170 ms of the load in Node). Katana kill frame, close
  level, in Node: the first kill about 11 ms to 3 ms (530 ms before this PR; a woman's about
  4 ms), later kills about 1 ms.
- **A woman's limp hands too.** The rehearsal also builds her gloved hands at each step of their
  curl. Her first beheading, close level, in Node: the kill frame about 4 ms to 1 ms, the five
  frames after it about 4 ms to 0.5 ms each. The load steps' total did not change (about 1.9 s in
  Node).
- **Survival's rider and talons are built at load** (2026-12-13). The crawler on a zombie's head was
  laid on the skull anew each frame for its breathing, 1 ms a zombie: each of the breath's `RIDE_STEPS`
  is now a piece of the store, placed by the head (`survival/crawler/rider.ts`), and the latch's grip
  keeps the skin's slopes under it (`grip.ts`). `survival/warm.ts` also closes the dying man's hands
  and the zombie's talons through each step of their curl, which cost the latch and the rise 2 to 4 ms
  a frame. `survival/warm.test.ts` plays a rise and fails on any hand or piece it builds.
  It costs memory, in survival only. On Highline the piece store is filled with 102.5 MB instead of
  52.5 (the riders 33, for two head shapes, and the ninja's hands 17), and its GPU buffer, which
  doubles, goes from 67 to 134 MB. The hand cache holds `WARM_HANDS` more than its 128 hands
  (`keepHands()`, 0.4 MB each) until survival's scene goes; a later match in another mode keeps 128.
  The store's pieces stay for the page's life.

### Its chitin (2026-11-17)

The chitin's plates (`CHITIN`, #305) were a cellular noise worked out on every pixel of it: the
two nearest of 27 jittered points. Timed on Tranquility at fixed views (an M-series Mac, 1881 by
1103, medians of 160 frames, the GPU's time a frame):

| View                   | master  | 27 cells a pixel | 3D texture |
| ---------------------- | ------- | ---------------- | ---------- |
| The map, no xenomorph  | 12.1 ms | 12.5 ms          | 12.4–13.0  |
| One filling the screen | 13.6 ms | 15.4 ms          | 14.3–14.8  |
| Three at 3 m           | 14.7 ms | 17.0 ms          | 15.6–16.0  |
| Eight from 3 to 30 m   | 13.7 ms | 15.3 ms          | 14.4–14.9  |

Three at 3 m went past a frame at 60 Hz. The plates are now read from a 3D texture made at load
(`plates()` in `render/textures.ts`, unit 5): six cells a side that repeat, 16 texels a cell (at 8 the
V of the edge distance filled in between texels and the grooves lost their crisp line), read
along a turned axis so the repeat does not run along the body's. 175 ms at load. Searching 8
cells in place of 27 saved only 0.4 ms: the rest was the loop's weight on the whole program.

## The entry's weight

The menu paints once the entry (`dist/index.js`) is fetched and run, so its gzip size is a first
paint cost, not only a download. Measured on master with `npm run build && npm run size`:

| Step (PR)                                                       | Entry gzip | `classes` chunk | `weapons` chunk |
| --------------------------------------------------------------- | ---------- | --------------- | --------------- |
| Before (2026-12-07)                                             | 433,759 B  | none            | none            |
| The classes' models built once, in a lazy chunk (#663)          | 388,653 B  | 52,580 B        | none            |
| Their per-frame pose code too (#664)                            | 359,577 B  | 81,466 B        | none            |
| The melee hits and the wrecks, in a weapons chunk (#666)        | 355,914 B  | 81,756 B        | 4,561 B         |
| The tracer: beams, rockets, tesla, ninja's flight (#666)        | 344,418 B  | 82,883 B        | 17,900 B        |
| The vehicles: rovers, ships, dust, chase camera (#666)          | 336,482 B  | 83,227 B        | 26,634 B        |
| The own body in first person (`body/`) (#667)                   | 322,605 B  | 83,589 B        | 40,623 B        |
| The runners in third person (`soldier/`, `katana/`, ...) (#667) | 264,359 B  | 98,097 B        | 98,324 B        |
| The guns (`gun/`, the racks and combat's reads) (#667)          | 228,954 B  | 117,720 B       | 132,543 B       |

The entry lost 205 KB (47 %). The two chunks share the runners' and the guns' common code in
shared chunks, counted in each, so their sum overstates what is fetched; Landfall's and Seraphfall's
chunks also count the kit's shape helpers the guns took out of the entry (`shape/emit.ts`,
`grid.ts`, `sweep.ts`: +111 B and +806 B). The classes' chunk loads in the background after the menu's first picture and
a match waits for it (`loadClasses()`, see [lazy chunks](ARCHITECTURE.md#lazy-chunks)). Moving the
pose code behind `kit` costs one property lookup per call: the match frame's median stayed at
~9.37 ms on the bench, before and after (2026-12-07); so did moving the bodies and runners behind
`arms` (13 runners and 3 own bodies: ~9.3 to 9.7 ms on master and the branch alike, the vertices
bit-identical, 2026-12-07).

Then what each map alone draws went into its own decor chunk (`decor()`, the user, 2026-12-07);
the map chunks count the station's chunk, which Tranquility and Landfall share:

| Step                                                           | Entry gzip | `highline` | `landfall` | `tranquility` | `seraphfall` |
| -------------------------------------------------------------- | ---------- | ---------- | ---------- | ------------- | ------------ |
| Before                                                         | 228,954 B  | 14,834 B   | 47,215 B   | 31,203 B      | 24,358 B     |
| Seraphfall's motes (`Decor.motes`) (#668)                      | 227,829 B  | 14,834 B   | 47,234 B   | 31,203 B      | 25,498 B     |
| Highline's traffic (`Decor.traffic`) (#668)                    | 226,562 B  | 16,063 B   | 47,229 B   | 31,203 B      | 25,498 B     |
| Landfall's sand, sea and smoke (`Decor.sand`, ...) (#668)      | 225,086 B  | 16,063 B   | 48,693 B   | 31,203 B      | 25,498 B     |
| The stations' button and lamps (`Decor.station`) (#668)        | 222,466 B  | 16,063 B   | 51,202 B   | 33,697 B      | 25,498 B     |
| The skyline, street and trees (`Decor.city`) (#668)            | 220,205 B  | 18,195 B   | 51,203 B   | 33,697 B      | 25,498 B     |
| The maps' GLSL and shader capabilities (`Decor.shader`) (#668) | 214,430 B  | 18,215 B   | 54,479 B   | 35,351 B      | 26,653 B     |

Rules:

- Code only a match or a map needs goes in a chunk, not the entry; what the simulation, the
  prediction or combat use stays in the entry (the room and the predictor must not wait).
- A chunk is reached from the entry through a registry only (`kit`, a scenery's `load`).
  `npm run lint:lazy` fails on a run-time import that would pull a chunk's code back in.
- Moving code out lowers the entry's budget in `scripts/size.mjs` in the same PR, to just above the
  measured size, and sets the chunk's `LAZY` budget the same way.
- Never degrade the look to save bytes (the user, 2026-12-07): the turntable sheets stay
  pixel-identical across a move.

Next (agreed 2026-12-07): each map's decor into its map's chunk. Creating the room asynchronously, to take the maps' shared simulation out too, is
deferred.

## Rules for every change

1. **Count the vertices of what you add, at every level.** A runner is drawn at lod 3 within 4 m
   (`CLOSE`), lod 1 within 10 m (`NEAR`), lod 0 beyond (`render/constants.ts`, drawn by `render/fill.ts`); most runners in a match are
   lod 0. Any new piece on a runner takes the level (or a `far` flag) and its far version has about
   a quarter of the vertices or fewer. Say the counts in the PR. A test pins the far ninja under
   12 000 vertices (`soldier/soldier.test.ts`); keep it passing, lower it when you can.
2. **Build once, carry every frame.** A piece whose shape does not depend on the pose (pads, guard,
   hair, helmet, a gun) is built once at rest in its joint's space and only turned and moved per
   frame. A piece that depends on a few numbers (a hand on its curl) is cached by those numbers, rounded: an eased number wanders in its last bits and a key made of it misses every frame (the own hands did).
3. **Work per vertex, not per corner.** `skin()` writes three corners per triangle; anything that
   reads them back and computes from the position does it once per skin vertex (`s.t[h]`), as
   `dress()` does.
4. **No allocation inside a loop over vertices.** No array literals, destructuring of fresh arrays,
   `map`, `forEach` with closures, spread or `Math.hypot(...v)` there. Write the scalars out, one
   `const` each: `let [x, y, z] = [a, b, c]` reassigned in a loop is not optimised away (the pads
   took 40 % less once it was plain numbers). Write into `out` by index (`out[o] = …`) rather than
   `push(...)` with many arguments.
5. **Nothing over a few milliseconds in a frame of a match.** Anything built lazily on first use
   (skins, armour recipes, a model's mesh) is prepared when the map loads: `createRenderer()` for the
   man, `Renderer.wear()` for a build that appears in the roster. Time the first draw of what you add,
   not only the steady state. Always preload when it pays (the user, 2026-12-19): any piece whose
   first build takes over about 1 ms, or of which several can be built in one frame (a spawn), is
   warmed at load or in idle time. Warm only what the room can show (a ranked room's armour by
   rank and team colour, nothing of it elsewhere), from the lazy chunk that owns it.
   In a match under way (a woman or a Hunter who joins, a class changed), `render/late/wardrobe.ts`
   builds what the newcomer needs in slices of some 4 ms, one a frame, and draws him as he was, or as
   the map's man, until then. So a new step of `outfit()`, `hunterSteps()`, `fitting()` or `ownSteps()`
   comes in slices: a generator (`shape/slices.ts`) that yields every few milliseconds.
6. **Write into the frame's `Verts`, never a new array.** A model takes `out: Out` (`number[] |
   Verts`, `verts.ts`): `out.push(...)` for a few numbers, and for many, `const a = room(out, n)`
   (room for `n` numbers more), writes `a[w++] = …` from `w = out.length`, then `out.length = w`.
   Read back what is already there through `room(out, 0)`. Never keep `a` across a `push` or another
   model's call: the store may have moved. No `slice`, `splice`, `concat` or spread of the frame's
   vertices, and no temporary array per object to copy in afterwards.
7. **A runner's flesh goes through `flesh()`.** A new piece of the skin or the armour (a channel, a
   colour rule, a region) is written twice: in `skin()` or `armor()` and in `VERT`'s modes 1 and 2,
   and in `test/flesh.ts`, which the `store` tests hold to the CPU's output. A change to one alone
   shows as a runner that differs from the own body and the tests.
8. **A rigid piece goes through the store.** A piece that only follows a joint (no vertex of its
   own moving) is made once at the origin and drawn with `rigid()` in `soldier()` or a `list` of its
   own: its key names everything its vertices depend on (level, colours, build), never the pose. A
   piece that changes shape or colour each frame stays in `out`. Merge the pieces on one joint (one
   draw a pass each), make them at the map's load, and mark one too thin for a shadow (`thin`,
   `Draw.s`): the depth passes skip it.
9. **Hand a per-frame model only the frame's `Verts` in the game.** Tests pass plain arrays and that
   is fine there; in the game, if a plain array ever goes through the same index writes as the
   `Verts` (a mesh built once with `skin()`, say), V8 falls back to a generic path for good: the
   match frame went from 9.3 to 65 ms in Chrome after it happened once. That holds for what is built
   once too: `mesh()` and `skinOf()` build into a `Verts` of their own for that reason. The upload copies into one `Float32Array` kept from frame to frame (`floats`
   in `render/buffers.ts`); do not allocate one per frame or per object.
10. **Never pass a plain `number[]` to a builder that also draws the frame's `Verts`** (`skin`,
    `armor`, `gloves`, `hand`, `soldier`). Build into a temporary `Verts` and copy the floats out
    (`captain()` in `hulk/pilot.ts`, `seated()` in `bunker/corpse.ts`): a plain array once through
    them leaves their loops megamorphic for the whole match (30 times slower on the own hands).
    So did the Jarl's hands, built at load through `hand()`: 5 ms of each frame of his fight (2027-01-01).
11. **A pure speed-up changes no pixel.** Prove it: draw the same runners and body before and after
    and compare every float (the method is below). A level of detail is a visual change: show it
    from the distance it is used at, magnified, before and after.
12. **Measure, do not guess.** Profile before optimising; the hot spot was never where it looked.
13. **A pixel pays for what it computes, not for what it keeps.** In the fragment shader, work that
    only some pixels need (the skin's, the armour's wear) goes under an `if` on what tells them
    apart; multiplying it by a factor that is 0 elsewhere still pays for it on every pixel.
14. **What a map does not have is not compiled in.** Code for one map or one class only goes under
    an `#ifdef` that `fragOf()` defines where it is needed (`MOON`, `NINJA`), not behind a uniform
    at 0: unrun, it still slows the whole program. `render/glsl.test.ts` checks that Highline's shader
    has none of the moon's and the moon's none of the ninja's. What a part of the scene does not draw is not compiled into its program either (`LAND`, `FLESH`, `ORB`, and `DEPTH` for the shadow maps, whose fragment shader only discards): a material's code goes under `FL()` or `LD()`, or its own `#ifdef`. A class's code goes under its own `#define`, given by `rolesOf()` of the map (`NINJA`); a scene uniform is set with `uni()`, never on the GL (a test checks it), or only one program gets it.

15. **Look at a frame with the runners up close, on every map.** A cost that only shows when a few
    of them fill the screen (a close fight) is missed by a frame of the map alone, and that is when
    the player feels it. Time the GPU at fixed views with three runners at 3 m, as below.
16. **Small scenery runs the simple shader.** A pixel of a grille, a railing or a palm leaf costs
    as much as a pixel of a wall when it runs the full material shader, near or far. Landfall's palms ran
    the full ground shader and cost 4.8 ms of GPU (19.9 → 15.1 ms, 2026-12-02). Highline's
    detail (fire escapes, louvres, rivets, rails) cost about 3 ms at the `centre` camera; a level of
    detail that cut a third of its vertices beyond 50 m gained nothing, while drawing it with a flat
    colour (the simple program, now `render/detail/flat.ts`) cut the slow frames (p90) from 15.3–15.8 to 12.4–13.1 ms and
    left the median within noise (2026-12-06). Keep the full
    material for large surfaces, give small parts a vertex colour, light, received shadows and fog,
    and judge the cost by the pixels covered, not the vertex count. A level does so through
    `src/client/render/detail/`: it hands `layDetail()` its detail (simple-program parts, fine
    pieces and stand-ins, tile size, switch distance, its own GLSL hooks), and the renderer builds
    the simple program and draws the tiles near the eye for that level only.

## Animations and one-off events

A death, a cut, a weapon switch: the steady state says nothing of them. A glory kill stalled half a
second while match frames measured fine. Besides the rules above (2 and 5 most of all):

1. **Time the event, then the 60 frames after it**, not the loop alone.
2. **Vary the time step.** At a fixed 1/60 s an eased value repeats from run to run and a cache keyed
   on it seems to work; in the game it misses every frame.
3. **Time the first time, then the second**, for each build, role and level of detail, in armour
   (every map has it). The first shows what is built late, the second what is never kept.
4. **Draw a part out of the whole.** A body cut up wears runs of the whole one's armour (`Skin.of`,
   `runsOf()` in `render/flesh.ts`): build nothing anew for a piece of what is already there.
5. **Do not simulate what is never drawn.** A head that bursts has no piece to drop.
6. **Rehearse a rare, dear event at load**, a slice at a time, as `soldier/rehearse.ts` does.

## The hard limits (from AGENTS.md)

Moved from `AGENTS.md` (2026-12-17); the `render-engineer` agent reads this section.

- Before changing anything drawn each frame, read the rules above. Keep match-frame JavaScript
  under 8 ms. Build and warm up at load, reuse buffers and avoid per-vertex allocations.
- Compare vertices exactly for a pure speed-up, and show each changed level of detail from the
  appropriate distance.
- The vertex counts of every map and of every role's runner by level are pinned in
  `src/client/perf/vertices.data.ts`: a change that moves them updates the table on purpose and
  says why in the PR.
- A GLSL loop needs a constant bound (`npm run lint:glsl-loops`).
- Before adding or changing an animation or a one-off event (a death, a cut, a weapon switch),
  read the section above and time the event itself, with a varying time step.

## Map scenery

Moved from `AGENTS.md` (2026-12-17); read by the `level-designer` and the `render-engineer`.

Keep the full material shader (fine textures, procedural surface work) for large surfaces (walls,
floors, roofs, glass). Draw small details (grilles, railings, rivets, pipes, fine foliage) with the
simple shader: vertex colour, light, received shadows and fog. Judge the GPU cost of scenery by the
pixels it covers and the shader they run, not by its vertex count. Add a level of detail by
distance only when a measurement shows it gains time. Both go through the module
`src/client/render/detail/`: a level hands `layDetail()` its detail vertices (simple-program
parts, fine pieces and stand-ins, tile size, switch distance), and only that level gets the simple
program and the near-eye tiles. See rule 16 above.

## How to measure

### `npm run bench`: the benchmarks in CI

`bench/` holds Vitest benchmarks of the code that runs most, with no browser and no GPU: the host's
`Room.tick()` with 8 bots on every map (and in deathmatch and survival), the snapshot's encode and
decode, each map's world build, and the JavaScript of a match frame (runners animated and skinned,
the own body, the upload copy) and the client's prediction replaying 10 unacknowledged inputs
(`predict.bench.ts`). The CodSpeed workflow (`.github/workflows/codspeed.yml`) runs them
in CPU simulation on each merge to `master` only, never on a pull request, and never as a required
check (the user, 2026-12-20). When CodSpeed reports a loss (its check run fails), `codspeed-issue.yml`
opens a `priority:high` `factory` issue for the agents (https://app.codspeed.io/korial29/tiny-fps).

- `npm run bench` runs them locally with Vitest's own timings; one file with
  `npm run bench -- bench/room.bench.ts`, one benchmark with `-t <test name>`.
- Locally, under the simulation as CI measures:
  `codspeed run -m simulation -- npm run bench` (the `codspeed` CLI).
- The simulation counts instructions and memory accesses, the same from run to run, but not the GPU,
  system calls or garbage collection pauses: frame times in the browser stay `npm run perf`'s.
- Setup (rooms, warm-up frames) stays outside the function passed to `bench()`. Under the
  simulation, code runs tens of times slower, so a benchmark keeps its warm-up short and its own
  timeout (`TIMEOUT` in `bench/match.ts`).

### Scratch scripts

For the browser, use `npm run perf` below. For the JavaScript of a frame alone, scratch scripts, kept
out of the repo (put them in your scratchpad or delete them before committing). Bundle with esbuild so the profile keeps function names and lines:

```bash
npx esbuild bench.ts --bundle --platform=node --format=esm --outfile=/tmp/bench.mjs
node /tmp/bench.mjs
```

A match frame, in your scratch `bench.ts` (not in the repo):

```ts
import { MAPS } from './shared/maps';
import { build } from './shared/world';
import { spawn } from './shared/physics';
import { MODE } from './shared/types';
import { ROLE } from './shared/kit';
import { animate, soldier } from './client/soldier';
import type { Runner } from './client/soldier';
import { createBody } from './client/body';
import { Verts } from './client/verts';

const def = MAPS.highline;
const world = build(def);
const ps = Array.from({ length: 10 }, (_, i) => {
  const p = spawn(i + 1, world, i, i % 2);
  [p.vx, p.mode, p.ammo] = [3 + i, MODE.GROUND, 10];
  return p;
});
const book = new Map<number, Runner>();
const looks = new Map(ps.map((p, i) => [p.id, { role: i % 2 ? ROLE.NINJA : ROLE.MARINE }]));
const body = createBody(world);
const v = new Verts();
let floats = new Float32Array(0);
const frame = () => {
  animate(book, ps.slice(1), 1 / 60, world, undefined, [], new Map(), looks);
  v.length = 0;
  ps.slice(1).forEach((p, i) =>
    soldier(v, book.get(p.id)!, [0.9, 0.2, 0.1], i ? 0 : 1, false, true),
  );
  body.update(ps[0], 1 / 60, 0, 16 / 9);
  body.draw(v, [ps[0].x, ps[0].y + 1.6, ps[0].z], 0, 0);
  if (floats.length < v.length) {
    floats = new Float32Array(v.length * 2);
  }
  floats.set(v.a.subarray(0, v.length));
};
for (let i = 0; i < 60; i++) frame();
const t0 = performance.now();
for (let i = 0; i < 200; i++) frame();
console.log(((performance.now() - t0) / 200).toFixed(2), 'ms a frame');
```

- **Profile**: start `node:inspector/promises`' `Profiler` after the warm-up, write the profile to
  a `.cpuprofile` and sum self and inclusive time per function (or open it in Chrome's DevTools).
- **First-use cost**: time the first `soldier()` of each role, build and level, and the first
  `body.draw()`, in a fresh process.
- **Same pixels**: run the same runners (every role, both builds, every level, gun, katana, bare
  hands, both maps) and the own body, save every float to a file, change the code, run again and
  compare. A pure refactor must match exactly (worst difference 0).
- **Guards in CI, no GPU**: `src/client/perf/vertices.data.ts` pins the vertices of every map's
  scenery and every role's runner by level (`scenery.test.ts`, `runners.test.ts`), and the crawler's and
  the zombies' (`creatures.test.ts`); a change that moves them edits the table on purpose and says why. `npm run lint:glsl-loops` fails on a shader
  loop whose bound is not a compile-time constant (the 28 ms of #612); the skinning loop in
  `render/shader/vert.ts`, bounded by the skin texture, is its one known exception, to measure. The
  GPU work of a frame at the perf spots is pinned too: see the next section.

### Guards in CI, no GPU: the GPU work counters

`npm run perf -- --counters` (`scripts/perf/counters.mjs`) counts the GPU work of a frame at every
spot of the sweep (each map's base, busy, heavy and close): draw calls, the vertices they submit,
`useProgram` calls, the bytes handed to `bufferData` and `bufferSubData`, and the texture uploads
(`tex(Sub)Image2D/3D`, compressed or not), summed over 4 frames, in pixel art at the Fine grain
(`?art=1`, set in the URL) only: it is the game's reference render (the user, 2026-12-18), and
dropping the classic mode about halves the job's time. It runs the perf page in headless
Chrome on SwiftShader (`--use-angle=swiftshader`, the CPU), on Linux or macOS, in about 4 minutes (estimated), with
no GPU and no timer. The CI job `GPU work counters` (`ci.yml`, the runner's `google-chrome`) runs it on
every push to `master` and every pull request that changes a file the perf page may load
(`scripts/perf/affected.mjs`; the user, 2026-12-23); `verify` waits for it.

- **The frozen page.** `perf.html?counters=1` (`demo/perf-freeze.ts`) seeds `Math.random`, replaces
  `performance.now()` and `Date.now()` with a clock that moves a 60th of a second a step, runs the
  timers, `scheduler.postTask` and the frame callbacks from that clock, ticks the room in step with
  it, hides the GPU timer queries and loads the match's lazy chunks before it starts. The page is
  800 x 450 on every platform, set over DevTools (`Emulation.setDeviceMetricsOverride`): a window of
  that size gives a page of 800 x 363 on macOS; a different one on Linux is the suspected cause of
  Seraphfall's vertices differing between the two (2026-12-18, not yet confirmed by a run). Each spot is
  played 60 frames (counted, not drawn: SwiftShader takes a second for a frame of Landfall), then 4
  frames are drawn and counted. Two runs give the same numbers.
- **The table.** `src/client/perf/counters.data.ts` pins them by render mode and `<map>.<spot>`;
  `src/client/perf/counters.test.ts`, which the run starts on the numbers it wrote
  (`.perf/counters.json`, `PERF_COUNTERS`), fails on any difference, up or down, naming the spot and
  the counter (`pixel landfall.heavy draws: 2124 -> 2128`). Without a run, the test checks the table's shape.
- **Updating it on purpose.** A change that moves the GPU work (a new draw, a merged batch, a larger
  upload) edits the table in the same PR: run `npm run perf -- --counters`, check that each moved
  number is the one the change meant to move, paste the table the run prints (or edit the numbers by
  hand) and say in the PR which numbers moved and why. A gain is recorded the same way. Never edit a
  number to turn CI green without knowing why it moved. A table measured on macOS must match the
  Linux runner's; when they disagree, the runner's numbers rule and the difference is a bug of the
  frozen page to fix.
- **What it does not say.** Time: two equal counts can cost different GPU times (a shader, the pixels
  covered). Real GPU times stay with the headed `npm run perf`.
- `CHROME=<path>` picks the Chrome (default: the macOS app, else `google-chrome` on the path);
  `CHROME_LOG=1` prints Chrome's own log, for a crash.

### `npm run perf`: the browser measure

One harness measures a frame in a real match (`scripts/perf/`, the page `demo/perf.html`; it reuses
`scripts/shots/`' Chrome, servers and reference builds). It replaces the scratch pages and scripts
earlier sessions wrote each time.

- **What it plays.** A local CTF room of nine, the own player and one marine, ninja, xenomorph and
  hunter a side (the astronaut where the map has helmets), whose bots play on. The page owns the room:
  it holds the own player at a fixed spot by writing his state into each snapshot the host encodes, and
  turns his look to the spot's with the mouse events the game reads. The camera is therefore the game's
  own (its field of view, its hands, its bob), and the bundle carries no hook. The pointer lock is
  faked, so no pause menu draws.
- **What it measures**, per spot, from `requestAnimationFrame` callbacks wrapped before the game runs
  (`demo/perf-probe.ts`): the JavaScript time of the frame (median, p95, p99), the GPU time from
  `EXT_disjoint_timer_query_webgl2` (a frame the GPU disturbed is left out), draw calls and vertices (a
  wrapper on `drawArrays` and `drawElements`, instanced ones included), the frame interval and the long
  frames (more than 20 ms from the one before). The first 20 frames of a spot are dropped. It also gives
  the first draw of each map (from `tinyFps()` to the first frame drawn).
- **The frame interval (2026-12-18)** is read from `performance.now()` at the start of each recorded
  callback (`Rec.at`), as the median of the mean interval over each 10 consecutive frames (`frameOf()`
  in `stats.mjs`). It used to be the median of the steps between rAF timestamps. Those are the
  BeginFrame's time, not the callback's: uncapped, they fall on the display's ticks or come 0.1 ms
  apart in bursts, whatever the frame cost. A steady 25 ms frame (Fine, `tranquility.close` and
  `landfall.close`, `performance.now()` steps of 24 to 26 ms) read as steps of 16.7 and 33.3 ms with a
  median of 17.7 one round and 7 the next, and `landfall.busy` once read 0.1 ms over 608 frames in 10 s.
  The CPU barely moved, which gave it away. A window of 10 averages a burst out, and its median still
  leaves a rare stall to the `long` column. The bursts are still counted (`fast`, rAF steps under 1 ms)
  and a line after the table lists the spots that had some. `PERF_DUMP=<dir>` writes each spot's raw
  `at`, `dt`, CPU and GPU columns there, to look at a distribution.
- **Two regimes (2026-12-18).** With the timestamps fixed, a GPU-heavy spot can still read two
  frame intervals on the same build, from one round to the next: `landfall.busy` in Fine at 7.1 ms
  (GPU 18.5 ms, overlapped) or 24 to 25 ms (GPU 20 to 22 ms, steady frames of 24 to 26 ms), the CPU
  unchanged. It is in `performance.now()` too, so it is the machine, not the measure: `Page.bringToFront`
  with focus emulation, and the page's focus, changed nothing (the background throttles were already
  off), and the cause is not found. When a spot's rounds differ by more than 40 % of its frame interval
  (`regimes()` in `report.mjs`), a line after the table names it: run it again or with more rounds
  before reading its delta. `tranquility.busy` in Fine flipped once too (25.0, then 7.4 and 7.3 ms).
- **Spots.** Four a map (five with `hot`, below), from `perf` in `scripts/shots/cameras/<map>.mjs`: `base` (the camp), `busy`
  (where the bots meet), `heavy` (the widest view) and `close` (five runners in a row 3 m before the
  camera, one of each class the map offers in turn, so every class is there but only the astronaut on
  Tranquility, which has no marine or ninja). All of one map's spots are visited in one page load. Like
  the other cameras, they are fixed: never moved to flatter a result; add one under a new name.
- **The user's lag spots (`hot`, 2026-12-18).** The four spots above missed where the game really
  lags for the user, so each map he named has a fifth, `hot`, after `close` (Highline has none: it is
  smooth; `--spots hot` leaves it out). A camera stages its spot itself (`runners`, `ship` in
  `scripts/shots/cameras/<map>.mjs`, read by `mapSpots()`):
  - Landfall `hot_forest`: on red's path into the forest (x 100, z 187.5, the floor 2.8 m), looking
    inland along it: the palms' crowns stacked, the undergrowth close.
  - Seraphfall `hot_stairs`: on Hell's crust at the foot of red's stair (x 15, z 135, y -14), looking
    far across the river of lava, a foe ninja 2.5 m ahead and two more a step behind either side,
    facing the camera and cutting on and on
    (`attack: 'saber'`: the page wraps his bot's `think()`, the katana in hand and FIRE pressed for one
    step each time his swing is over, a cut from the left, the right, then from above).
  - Tranquility `hot_ship`: the own player at the stick of red's first ship, hovering still 120 m over
    red's base, the nose down over the crater (`ship`: the page boards him and writes the ship's
    place, speed nil and attitude into every snapshot; the stick's input with no key holds it between).
    The one-off events run at the last spot of a visit, so with `hot` in the run they are timed there
    (in the ship on Tranquility). `--quick` still takes `heavy` and `close`.
- **One-off events**, at the end of each visit, from the same match: a weapon switch (the wheel), a kill
  (the own player puts a bot down), the own death (his body and the kill camera). The cost is the worst
  CPU and GPU frame and the longest frame interval (the hitch) within 3 frames of the event. With
  `--ref` the base's events are recorded too (and cached with its numbers) and each event's line gives
  the base's figures and the change (2026-12-18; before, only the branch's were printed). An event is
  one frame a round: no spread, no flag, so repeat the run before reading a change of a few ms. A glory kill cannot be started on cue (it needs the
  ninja bots to catch a foe at low health): the page marks the first one it sees under a recording, and
  the report has no figure for it when none happened.
- **Why headed.** Headless Chrome never resolves the timer queries, and its `requestAnimationFrame` stalls
  (CVDisplayLink fails): the harness opens a real window (`--use-angle=metal`, its own profile,
  `--mute-audio`, `--window-position=0,0`, Retina scale 2, the background throttles off). It says so first:
  a window will appear. It refuses to run on battery (`pmset -g batt` must say `AC Power`; on Linux it reads
  `/sys/class/power_supply`: a Battery that is Discharging with no Mains or USB supply online is battery, a desktop is not), re-runs itself
  under `caffeinate -dimsu` (Linux: `systemd-inhibit --what=idle:sleep`, scripts/perf/power.mjs), runs one Chrome and one Vite at a time and kills both at the end, whatever
  happens. Every CDP wait has a watchdog.
- **Rounds.** One warm-up round, discarded, then two alternated rounds of 10 s a spot (base, branch, base,
  branch), as in the next section; a third round of a map when its rounds disagree by more than 0.5 ms, and
  a run that sat at 30 fps is redone once.
- **Base.** `--ref <sha>` builds that commit's page once (a cached worktree build, like `npm run shots`)
  and alternates it with the branch. Its numbers are kept in
  `.perf/cache/<sha>-<machine>-<target>-<map.spot>-<secs>-v<version>.json` (git-ignored; `none` without `--target`;
  `CACHE_VERSION` in `scripts/perf/cache.mjs` is bumped when the numbers change meaning, v2 for the uncapped run,
  v3 for the frame interval over windows and the events' frame)
  and reused while the sha, the target and the run length do not change; `--no-cache` measures it again.
  The cache goes stale between sessions (the Mac, its heat, Chrome): for a decision, use `--no-cache`, so
  base and branch alternate in the same run (2026-12-16: classic pixel-identical code read +1.25 ms
  against a cached base).
- **Uncapped, and the GPU query (2026-12-16).** Chrome runs with `--disable-gpu-vsync
  --disable-frame-rate-limit`. Under vsync the Apple GPU clocks down when a frame leaves it idle, so
  a change that removes work reads _longer_: on `landfall.close` in pixel mode, runners at level 1
  instead of 3 (-40 % vertices) read +2.4 ms of GPU, and the runners' shadows off read +3.5 ms. Uncapped
  the sign is right (level 1: -0.95 ms GPU, frame interval 9.0 to 8.0 ms). Never trust the sign of a
  GPU delta from a vsynced run; the frame interval column is the check. The CPU columns are the
  callback's own time, so more frames a second leave them comparable; the `frame` column is the
  interval between two drawn frames. The single `TIME_ELAPSED` query of a frame ends after the frame's
  first blit or draw into the canvas (the default framebuffer): the pixel mode's final copy, or the
  classic mode's post pass (bloom composite, tonemap), which is real work and stays in `GPU ms`
  (landfall.close classic: 15.4 ms with the query cut at the bind, 16.9 ms with the pass, under the
  17.4 ms interval; letting the query run to the frame's end read 21.7 ms, above the interval, as it
  caught the display wait). The wait after that last canvas operation is not counted. On odd frames the
  one query runs from the frame's first touch of the canvas to its end and fills the `canvas` column:
  the copy or post pass plus the display wait, so ignore it in a delta. The pixel mode's canvas copy
  is not work: a 1-pixel blit cost the same 3-4 ms, and frames were not faster without it. When
  GPU-bound, read `frame ms` (the uncapped interval) beside `GPU ms`.
- **GPU overlaps (2026-12-17).** On busy and close spots the GPU median can sit above the frame
  interval (Fine on `seraphfall.close`: 21 to 23 ms GPU against 8.6 to 9.4 ms a frame; a per-pass
  diagnosis found 10 to 11 ms of work). The query itself starts in its own frame, but the Apple tiled
  GPU overlaps vertex and fragment work of consecutive frames and the uncapped run keeps it frames
  behind, so the elapsed time counts work that is not the frame's own. Tried and dropped: `gl.finish()`
  before the query (Chrome does not wait on it: 23.6 ms against 22.7 ms, no change). Such a spot is
  flagged: `GPU ms` carries a `*`, a note follows the table, and the delta column then reads the
  CPU and the frame interval (marked `f`) instead of the GPU, on either side's overlap. Judge those
  spots on `frame ms`. A third round is asked on the CPU median, the frame interval and the GPU median
  of the rounds that do not overlap, never on an overlapped GPU median.
- **Traps for the next measure (2026-12-16).**
  - A change that removes work can read slower under vsync: trust a sign only from an uncapped run or
    the frame interval.
  - Do not add timer queries per pass: consecutive `TIME_ELAPSED` queries in one frame split the render
    pass on the Apple tiled GPU and inflate the times (15 to 24 ms with 3 sections, 64 ms with 11).
    One query a frame; measure a pass by ablation (toggle it off, alternated A/B).
  - Check `pmset -g batt` (AC) before any GPU run: on battery the GPU is throttled (two runs of that
    day found the Mac on battery).
- **Report.** `.perf/<stamp>/report.json` and a table, a row a spot: CPU median and p99, GPU median, the canvas step, the frame interval, draws,
  vertices, long frames, the change against the base, and `!` when the change is more than twice the
  spread of the rounds (or 0.05 ms). `--quick` keeps the map the diff touches and its two worst spots.

```bash
npm run perf -- --list                                   # the spots, and their levels of detail
npm run perf -- --maps highline --ref origin/master      # a map against master
npm run perf -- --quick --ref origin/master              # the touched map, two spots
npm run perf -- --maps all --pixel --ref origin/master  # the pixel-art mode (?pixel=1), base cached apart
npm run perf -- --maps highline --quick --game zone           # a game mode (ctf default; also assassination, escort, deathmatch, survival), base cached apart
npm run perf -- --maps highline --quick --champion            # the gold champion (Rules.champion), base cached apart
npm run perf -- --target marine --rank 5 --ref <base sha>     # a ranked room (Rules.ranked): player and bots rank 5 wear its armour (helmet from rank 2); rank kits replace racks; base cached apart; the ref's build gets the same page
```

**Monkey testing only (the user, 2026-12-23):** [`--monkey`](#monkey-testing), 10 minutes at most, is
the one measure to run, for a feature as for a hunt for lag. Never a fixed or staged camera again: dozens
of runs in front of a wall or a tree never found the cause of a slowdown. No comparison with master: the
feature's branch alone, against 60 fps (16.7 ms a frame). The modes below stay in the
harness and are described for the record; do not run them.

- **Quick**, to find where the lag is: `npm run perf -- --hot --pixel --art 1` (with `--maps tranquility` or
  `--ref <sha>` as needed). A tour of each map that has one: its `tour` cameras in turn
  (`scripts/shots/cameras/<map>.mjs`), about 5 s a scene, 4 or 5 scenes a map in one page load, the
  hot spot among them, high views and the middle with fighters. No scene is a still view (the user,
  2026-12-18: never a static wall): the eye and the look go along a fixed path to `move` and back,
  out and back in `MOVE_PERIOD` (10 s, `demo/perf-tour.ts`), the same every run, and the held player
  or the ship are given its speed; runners with `attack` face the eye and attack on and on (`saber`:
  the katana's cuts; `fire`: the class's weapon, FIRE held 20 ticks of 30). Tranquility's tour
  climbs in a ship from 60 to 160 m, walks red's camp, slides over the crater, stands in the field's
  middle with five runners firing, and pans across the runners up close. No warm-up round (each
  scene still drops its first 20 frames after a 1.5 s settle), the one-off events only where a saber
  fight is staged (Seraphfall), the base from the cache. After the table a line a map gives the
  medians over its scenes and its worst scene, and a `drop:` line names each scene over 16.7 ms or
  twice its map's median, with the command that replays it alone (`--target <map> --cams <camera>`
  keeps its path and fighters). About 10 minutes. Flags given beside it win (`--hot --secs 10`;
  `--hot --spots hot` measures the still hot spots alone).
- **Targeted**, when the user asks about one map: the map, its `hot` spot and one or two others, 10 s,
  with the events (`--maps landfall --spots heavy,hot`). About 15 minutes.
- **Full**, when the user asks for every map or a decision on a default: every map and spot
  (`--maps all`, with `--no-cache` for the decision). About 35 to 45 minutes.

**Targeted runs** (`--target`): to test a detail in situation, close up and far away.

- A **character** (`ninja`, `marine`, `hunter`, `xeno`, `astronaut`) is held on a map (`--map`, Highline
  by default) before the map's `close` camera, the others playing on: `close` 3 m (level 3), `near` 9 m
  (level 1), `far` 40 m (level 0) and `crowd` (eight of him, 6 to 9.5 m, level 1). The levels are the
  runner's: `d < 4` is 3, `d < 10` is 1, else 0 (`src/client/render/fill.ts`, `[NEAR, CLOSE]` in
  `render/constants.ts`); the report names each spot's level and `perf.test.mjs` reads the constants from
  the source. `npm run perf -- --target ninja --map landfall --ref origin/master` measures a ninja change.
- A survival **creature** (`crawler`, `zombie`) is held as a character is, at the same distances and from
  the same camera, in a survival room with its chunk loaded and warmed up: the wave is as many of them as
  the spot holds, walking, the zombies marines with the crawler on their head, and no bot fights. A base from before them has none, so `--ref`
  is not measured: the delta is against a xenomorph (crawler) or a marine (zombie) held there in the same
  room of the same build, as the report's second line says. All stand left of Highline's crate, which
  would hide a crawler (0.45 m) from 9 m on; a crawler's closest level is 2. Their one-off events replace
  the others: a crawler's `burst`, its `latch` onto the ally's face, the zombie's `rise` from his body
  and its `talons` growing, each the worst frame while it lasts (0.4 s or more), since the others are
  drawn some 100 ms late. `npm run perf -- --target crawler`, `npm run perf -- --target zombie`.
- A **map detail** is a point (`--at x,y,z`, a floor point; `--look x,y,z` or `--yaw <rad>` says which way
  the cameras face, `--yaw 0` toward -z by default): `close` 3 m, `near` 15 m, `far` 60 m (or 10 m past
  the scenery's switch distance), `over` (45 m up, 35 m back). The scenery's level is Highline's
  `DETAIL_NEAR` (50 m: fine pieces within it, stand-ins past it, `render/detail/`); the other maps have
  one level, and the report says so. `npm run perf -- --target highline --at 10,26,200 --ref origin/master`.
  `--cams a,b` measures named cameras of the target map instead.

Not measured: a glory kill on cue (above), and astronaut spots on a map without helmets. The `heavy` and
`busy` cameras of Tranquility and Seraphfall were picked from the maps' documents, not from a profile: the
first real runs should be checked against the shots harness and moved to the costliest views by adding
cameras under new names.

#### Monkey testing

`--monkey` (the user, 2026-12-18: "do monkey testing and isolate the big frame losses") plays a real
match of nine, bots fighting, with the own player driven by seeded random inputs instead of fixed
cameras: the drops a player meets, not the ones a camera was set up to find.

- **Inputs.** A plan from `--seed` (`plan()` in `demo/perf-monkey-plan.ts`): goals of 8 to 20 s (the
  nearest fight between two foes, the highest runner, a roaming direction, and on a map with ships a
  ship, 30 to 50 s, boarded then flown), each cut into actions of 1 to 3 s (walk toward it, strafe and
  fire at the nearest foe, jump, slide, dash, look round up to the sky and down to the feet, fire, switch
  weapons by the wheel or a digit; in the ship fly, climb, dive, turn, fire, then leave). The page
  (`demo/perf-monkey.ts`) presses them through the game's own input path: `KeyboardEvent.code` keys,
  mouse moves, buttons and the wheel on the document; never a camera moved by hand. On foot it walks the
  bots' own nav path (`path()` of `src/shared/nav.ts`), round walls and through doors. The same seed
  plans the same steps; only the aim follows the match (where the fight is, where the foe stands), so
  a replay presses the same keys in the same order, not to the millimetre the same place. The client's
  `Math.random` is seeded too (harness page only). The seed is printed; `--minutes 3` a map by default.
- **As players play (2026-12-18).** Chrome under vsync and the game's pacing on (`?pacing=1`), unlike
  the other modes: uncapped, the JavaScript runs ahead of the GPU, its queue fills, and every 5 to 7
  frames `bufferSubData` blocks 14 to 17 ms waiting for it (JS about 7 ms, GPU about 10 ms in Fine on
  Tranquility): long frames the harness makes. Capped, the same scenes held 16.7 ms with no long frame.
  `--uncapped` keeps the other modes' flags. Pixel art in Fine by default (`--no-pixel`, `--art`).
- **Drops** (`Detector`, run in the page as frames come, allocation-free): a frame interval (from
  `performance.now()` at each callback, as the probe reads it) of two refresh intervals or more (over
  1.5 times the rolling median of 120 frames, so over 25 ms at 60 Hz); long frames within 0.5 s are one
  drop, a `burst` when three or more. Uncapped: over twice the median (`spike`), over 16.7 ms while the
  median is under it (`slow`), or 3 of 10 frames over 1.5 times it (`burst`). Each drop keeps the seed and
  game second, the plan's step, the place, look and seat of the player, the runners within 30 m, what
  happened from 2 s before (downs and own kills, blasts and their distance, switches, boarding: the page
  wraps the room's `harm()` and `boom()`), a screenshot (`<out>/<stamp>-monkey/shots/<map>/`, at most 40,
  a second apart; no frame is judged from the drop to 300 ms after its capture) and the CPU and GPU of its worst frame (the worse
  of the two callbacks around it, the worst GPU query of the three frames up to it).
- **Isolate.** After the run, the seed is replayed `--tries` times (2) up to the last of the ten worst
  drops, their seconds recorded: a drop with one in the replays within 1.5 s, in at least half of them,
  `repeats`; else `once`. Each drop prints its command: `--monkey --seed n --from <s> --to <s>` plays the
  seed up to `to` and records `from`..`to` alone, 3 times by default, grouping the drops by time.
- **The browser's own drop, near t 99 s (2026-12-26).** V8 collects its whole heap 100 s after its last
  collection whatever happens (`memory reducer` in a trace of `disabled-by-default-v8.gc`): one frame of
  26 to 38 ms, 19 to 24 of them the pause, once a match, in the Dreadnought's fight as in a plain capture the
  flag on Highline. It `repeats`, since the clock brings it. No first use and no growing buffer; collecting the
  loading's 500 MB of garbage behind the bar left the pause at 19 ms (tried, dropped).
  Traced again on 2026-12-27 (`--trace-gc-nvp`, one run each), its cost over the frames it spans is the
  start of the marking (Chrome's DOM heap), the sweep of the dead `ArrayBuffer`s and the final pause:
  7.6 + 9.0 + 15.9 = 32.5 ms. Building in `scratch()` (`verts.ts`) and uploading without copies
  (`render/buffers.ts`) took the dead typed arrays from 409 to 61 MB, and the collection to
  5.6 + 7.7 + 11.7 = 25.0 ms. One frame of 33 ms still shows in 2 monkey plays of 3 (Highline, xeno, seed 7).
  What is left to gain is the DOM heap, which grows by 0.8 MB/s while name tags and markers move: with them
  hidden the collection takes 18.3 ms. Moving them by `translate` instead of `left` and `top` cut the
  layouts from 117 to 11 a second but not that growth, and `will-change` gave no clear gain. Drawing them
  on a canvas slowed that growth and the frame still skipped (#1204, dropped).
  Traced again on 2026-12-31 (Highline, xeno, seed 7, two plays each): moving live objects costs only
  1.4 ms, so a smaller live heap would not help. The garbage is made in the second after the load's last
  collection. `grown()` (`verts.ts`) gives back the store's old arrays at once and the hair is written in
  arrays of its size: pause 24.7 and 19.1 -> 14.3 and 16.8 ms, frame 36 and 47 -> 27 and 30 ms. It still
  skips. A collection forced over DevTools right after the load left no drop (one play): V8 then collected
  by itself every 50 s or so, 5 to 7 ms each. A page cannot do the same within reason: throwaway
  buffers are freed by the minor collections, and 1 GB of them held for 2.5 s started no full one (it took
  about 1.2 GB; dropped).
- **Report.** A block a map: the frame median, p99, long frames (over 20 ms) and frames over 16.7 ms of
  the whole run, the CPU and GPU medians, then the ten worst drops (frame ms and times the median, CPU,
  GPU, time, goal and action, runners near, what happened, place, repeats or once, screenshot, replay).
  `report.json` beside it keeps every drop, the event log and the plan.

```bash
npm run perf -- --monkey --maps tranquility --seed 1                    # 3 min, then 2 replays
npm run perf -- --monkey --maps landfall --game assault --seed 1         # the landing: --game picks the mode (ctf without it), --defend plays behind the bunkers
npm run perf -- --monkey --maps tranquility --seed 1 --orbit            # --orbit: a ship up to orbit and back all along; figures by height (ground, fade, orbit, and looking down at the moon), pictures on the first way down
npm run perf -- --monkey --maps highline --seed 7 --role xeno           # --role: the monkey's own class (marine, ninja, hunter, xeno)
npm run perf -- --monkey --maps fort --game assassination --holder krigare  # the night infiltration as conquest plays it, lives and clock given back; --holder: terran (default), hyoko, krigare
npm run perf -- --monkey --maps caves --minutes 6 --role hunter --seed 1  # the conquest's first level: a sixth of the minutes to each part, begun at its checkpoint with the weapons found by then; 10 s in the clearing and the ship's leave at the end; a window (--from, --to) wants the same --minutes
npm run perf -- --monkey --maps tranquility --seed 1 --from 38 --to 44  # one drop, 3 times
```

### Keep the Mac awake, and how many rounds

- **Run every browser measurement under `caffeinate`**: `caffeinate -dimsu <command>` keeps the
  display, the idle timer, the disk and the system awake for as long as the command runs, then
  stops with it (`-u` declares the user active, so the screen does not dim). Without it, the Mac
  dimmed or went to sleep during the runs of 2026-12-02: Chrome's frames locked at 30 fps, the
  GPU clocked down and stayed there, and the same view read two regimes some 4 ms apart from one
  run to the next. That noise was the reason for five rounds and a median of medians. Under
  `caffeinate`, no run out of 43 stuck at 30 fps and the rounds of a view agreed within about
  0.1 ms. Leave no `caffeinate` running when the measurement ends. The same holds for any long GPU job: a
  3D modelling loop, a screenshot harness, a Blender session.
  Another cause of "two regimes" (2026-12-18): under an uncapped Chrome the game's own pacing
  (`src/client/play/pacing.ts`) took the frame gaps for a fast screen and drew every other frame,
  giving 24 ms Fine frames. The perf page now turns it off (`pacing: false`).
- **Measure on mains power**: check `pmset -g batt` reports `AC Power` before a run. On battery
  (12 % on 2026-12-03) macOS throttled the GPU and every run sat at 30 fps, `caffeinate` or not.
- **Two rounds are enough**: throw away one warm-up run, then alternate the variants (A, B, A, B)
  in runs of 10 s. Add a third round only when the two disagree by more than 0.5 ms, or when a run
  sticks at 30 fps (redo it: something put the Mac to sleep). Runs shorter than 10 s have not been
  checked for the same agreement yet.

## The game server

The hosted server (Render's free plan: Frankfurt, about 0.1 CPU) steps each room at `TICK_HZ` (60 Hz)
and sends a snapshot every `SNAP_EVERY` ticks. A tick that passes 16.7 ms makes `Room.start()` run
several in one timer call: the snapshots then leave in bursts and the others stutter.

### How to read it

`GET /stats` on the server (`https://tiny-fps.onrender.com/stats`, or `http://localhost:8787/stats`)
answers in JSON, and the server logs one line a room every 60 s (src/server/stats.ts):

- per room (`Room.stats()`, src/shared/room/tickstats.ts), over the last 600 ticks (10 s):
  `tickP50`, `tickP99`, `tickMax` (ms a tick takes), `lateP99`, `lateMax` (ms the timer was late);
  since the room was made: `ticks`, `catchUps` (timer calls that ran more than one tick), `dropped`
  (ticks given up after a stall over `MAX_CATCH_UP`); `snapBytes` (the last snapshot), `humans`,
  `bots`;
- for the process: `loopP50`, `loopP99`, `loopMax` (event loop delay, ms), `cpu` (share of one core
  since the last reading), `rss` (bytes).

The server deploys by hand ("Manual Deploy" in Render's dashboard). Open a fresh room for each
measure, as the counters add up over a room's life, and play two minutes of real fighting first.

### Render's free plan, 2026-12-11

One human and the rest bots, after #777 and #778:

| Room       | tick p50 | tick p99 | tick max | catch-ups    | dropped | CPU | snapshot |
| ---------- | -------- | -------- | -------- | ------------ | ------- | --- | -------- |
| 1 + 3 bots | 0.46 ms  | 1.12 ms  | 1.67 ms  | 75 / 21 016  | 0       | 5 % | 333 B    |
| 1 + 7 bots | 0.79 ms  | 1.57 ms  | 47.2 ms  | 123 / 13 814 | 0       | 7 % | 661 B    |

The CPU is far from the budget up to 8 players: twice the players cost about 40 % more a tick. The
47 ms tick was a lone spike (event loop max 38 ms: a garbage collection or a neighbour on the shared
machine); the 100 ms `INTERP_DELAY` hides a gap under about 77 ms since the others are drawn on the
host's clock (#777). The user found the match smooth. A snapshot of 8 players is about 20 KB/s per
client, so delta snapshots are not worth their cost at this size. Measure again with several humans
on real connections before changing host, the input bank (`INPUT_BURST`) or the interpolation delay.
