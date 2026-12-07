# ADR 0001: Moving the renderer from WebGL2 to WebGPU

- **Status:** Proposed, deferred to 2027
- **Date:** 2026-12-03
- **Scope:** `src/client/render.ts`, `src/client/render/`, every GLSL shader in `src/client`

## Context

The game draws everything with raw WebGL2 ([README](../README.md), [AGENTS.md](../AGENTS.md)):
one shader program, one vertex buffer, up to 16 lights and up to 4 shadow maps drawn by the same
program. The renderer is about 2 500 lines (`render.ts` and `src/client/render/`) and calls
`drawArrays` or `drawElements` at about 20 places.

WebGL2 is frozen. It follows OpenGL ES 3.0, Khronos plans no WebGL 3, and only small extensions
still appear. It has no compute shaders, no geometry shaders and no tessellation shaders. Its
successor is WebGPU, a W3C API modelled on Vulkan, Metal and Direct3D 12, with its own shading
language, WGSL.

### Browser support

The newest status found on 2026-12-03 dates from August to October 2026
([gpuweb implementation status](https://github.com/gpuweb/gpuweb/wiki/Implementation-Status),
[Wikipedia](https://en.wikipedia.org/wiki/WebGPU)):

| Browser       | Windows and macOS                              | Linux                                        | Mobile                                                                  |
| ------------- | ---------------------------------------------- | -------------------------------------------- | ----------------------------------------------------------------------- |
| Chrome / Edge | Shipped in 113                                 | Intel Gen12+ (144), NVIDIA and Wayland (147) | Android 12+ on Qualcomm and ARM (121), Imagination on Android 16+ (139) |
| Safari        | Shipped in 26                                  | n/a                                          | iOS and iPadOS 26                                                       |
| Firefox       | Windows (141), Apple Silicon on macOS 26 (145) | Pre-release builds only                      | Android in pre-release builds only                                      |

Firefox on Linux and Android, Intel Macs in Firefox, AMD GPUs on Linux and older or less common
GPUs elsewhere are still not covered.

### Where the frame's time goes

The [performance notes](PERFORMANCE.md#where-the-time-went) set the budget: 8 ms of JavaScript for
a match frame. They also show where that time goes. It is not the WebGL calls. Every runner, the
own body and the vehicles are rebuilt on the CPU each frame: skin skinned in JavaScript, armour cut
out of it, hands, pads, helmet and guns placed vertex by vertex, then copied into a typed buffer
and uploaded. The cost is per vertex. On an M-series Mac the GPU takes about 8 ms a frame at
1.9 million pixels, mostly for the shadow maps that draw the whole level again and the 4x MSAA
scene in RGBA16F.

## What WebGPU would and would not change

What it would bring:

- **Cheaper draw calls.** Pipelines and bind groups are validated once, at creation, and render
  bundles replay a recorded list of draws almost for free. This counts when a frame issues hundreds
  or thousands of draws. This renderer issues few, from one program and one buffer, so the saving
  would be small.
- **Compute shaders.** They could move the per-vertex work the frame still does in JavaScript
  (skinning, armour, placing the attached pieces) to the GPU, as a continuation of
  [moving the work to the GPU](PERFORMANCE.md#moving-the-work-to-the-gpu). This is the real gain
  for this game. Part of it is already reachable in WebGL2 with vertex shaders and transform
  feedback.
- **Tessellation-like effects** such as footprints in snow, by subdividing or displacing geometry
  in a compute pass. WebGPU has no tessellation shader either. In WebGL2 the same effect works with a
  pre-subdivided grid around the camera, a trail texture and displacement in the vertex shader.
- **Less translation.** On macOS, WebGL goes through ANGLE to Metal, and WebGPU goes through Dawn
  (Chrome) or wgpu (Firefox) more directly.

What it would not change:

- **The cost of the pixels.** At equal shaders the GPU does the same work: lighting, fog, water,
  caustics, MSAA and shadow maps.
- **Simulation, prediction and networking.** They run in `src/shared` and `play/predict.ts`, and the
  API does not reach them.
- **Loading.** Shaders still compile and geometry is still built at load.

## Options

1. **Stay on WebGL2.** No cost, works everywhere. Keeps moving per-vertex work into WebGL2
   vertex shaders where that is possible.
2. **Move to WebGPU only.** Drops every player whose browser or GPU lacks WebGPU, including
   Firefox on Linux and Android today. Not acceptable while those gaps remain.
3. **WebGPU with a WebGL2 fallback.** Test `navigator.gpu` at start, request an adapter, and fall
   back to the current renderer when either fails. Two renderers and two sets of shaders (WGSL and
   GLSL) to keep in step on every visual change, and every visual change checked twice.
4. **WebGPU for compute only, WebGL2 for drawing.** Impractical: the two APIs share no buffers.
   Data can only cross through a canvas image or a readback, a copy every frame that would cost
   more than the compute saves.

## Decision

Stay on WebGL2 for now (option 1). Reconsider option 3 in 2027 when both conditions below hold.

1. **Coverage.** Firefox ships WebGPU on Linux and Android in a stable release, checked on the
   [gpuweb implementation status](https://github.com/gpuweb/gpuweb/wiki/Implementation-Status).
2. **Measured gain.** A profile of a match frame on Highline and Tranquility, following
   [how to measure](PERFORMANCE.md#how-to-measure), shows that a large share of the frame is either
   WebGL call overhead or per-vertex JavaScript that cannot move into WebGL2 vertex shaders. If the
   frame is bound by the GPU's pixels, WebGPU will not help.

## Consequences

- No change to the code now. The runtime stays dependency-free on raw WebGL2.
- New GPU work keeps to WebGL2. Prefer designs that would carry over to compute shaders later:
  data in flat typed buffers, work per vertex or per instance, no CPU readback in a frame.
- If option 3 goes ahead, the move follows the project's rules: the new renderer lives in its own
  folder (`src/client/webgpu/`), loads with `import()` so the WebGL2 path does not pay for it,
  passes the gzip budgets in [scripts/size.mjs](../scripts/size.mjs) or comes with a proposal to
  raise them, and is measured before and after (match-frame CPU, first draw, vertex counts far,
  near and close) on both maps. Shaders would be written once per API, by hand, with no generator
  that cuts one into the other.
- Without WebGPU the game must keep running exactly as it does today, as it does without WebGL2
  today (it stays connected and says so on screen).
