// Command line of `npm run shots`.
import { resolve } from 'node:path';

export const USAGE = `usage: npm run shots -- --target <name> [options]
  --target <name>       ninja | marine | astro | hunter | xeno | highline | landfall | tranquility | seraphfall | tesla
  --scene <name>        a preset of the flags below for the target (bowdraw, throw, overhead, fp, idle...);
                        flags given too win over it; \`--scene list\` prints every target's scenes
  --mode <game mode>    a map's variant in that mode (tranquility in survival has no station or ships);
                        a runner in survival or deathmatch wears that mode's look
  --color '#ffffff'     the runner's colour (over the target's own)
  --seed <n>            a generated variant of the map drawn from that seed (src/shared/gen/; targets highline-gen, tranquility-gen, landfall-gen, seraph-gen)
  --palette <n>         with --seed: that seed's layout as drawn, in palette n (gen/highline/data.ts, gen/moon/data.ts, gen/beach/data.ts, gen/seraph/data.ts PALETTES)
  --cams a,b,c          cameras (default: the target's own list); see scripts/shots/cameras/
  --ref <git ref>       also render this ref (built once per commit, cached) and put the two side by side
  --out <dir>           output folder (default $SHOTS_OUT, else .shots/ at the worktree root)
  --size 800x450        picture size
  --pixel               draw in the pixel-art mode (Renderer.pixel()); a --ref without the mode draws
                        its classic picture, the base to compare with
  --art <n>             the pixel mode's quality (options/pixel.ts PIXEL_SIZES): 2 Low, 1.5 Medium, 1 High
                        (the default), 0 Ultra, which needs --dpr 2 to differ from High
  --dpr <n>             the page's device pixel ratio (default 1); given, each still is a capture of the
                        page in device pixels (--size times n), what the screen shows, the canvas
                        stretched by the browser where it is smaller; motion frames stay the canvas's own
  --aa <mode>           anti-aliasing (Renderer.aa()): fxaa, msaa2, msaa4 or smaa; without it the renderer's
                        own from before the option (MSAA 4x classic, none in pixel art); a --ref without
                        the option draws its own
  --detail <level>      the Details option: low, medium, high (the default) or ultra: the cameras' marks of shots, and the sun's
                        light in the air (ultra, with --pixel); a --ref from before a level draws its high
  --shadows <level>     the sun's shadows (Renderer.shadows()): fine (the default, the game's own) or standard;
                        a --ref from before the option draws the standard ones: compare it with --shadows standard
  --sheet-width 800     contact sheet width
  --diff <runDir>       per camera, the % of pixels changed against an earlier run (unchanged ones: skip)
  --threshold 8         channel difference (0-255) that counts as changed
  --frames N --fps 60   motion: N consecutive frames per camera, as GIFs and a frame strip
  --speed 7             motion: the runner's speed in m/s (0: on the spot)
  --set a:1,b:2         PlayerState fields for the runner (over the target's own)
  --keys K:a-b,...      motion: hold KEY K from a to b s after the reset, on the spot, with the real
                        weapon step (FIRE:1-2.5,FIRE:3.5-5: draw, loose, nock, draw again)
  --move <name>         play a pose-report move (vault, slide, climb, jump...) in its yard, real physics, kit on as the
                        standing cameras (--move climb --frames 120: arms up at the ledge hang)
  --pin <name>          lay a fixed pose over the runner (demo/shots-pins.ts: wartable), for a picture to trace
  --warmup 60           motion: frames played before the first one kept (1 for a move from its start)
  --sweep NAME=v1,v2    render once per value of \`export const NAME\` (rewritten in the working tree, restored
                        after), one column per value; separate with ; when a value has commas (arrays:
                        STAND=[0.1,-0.2];[0.3,0.4]); with --ref the ref's column comes first
  --file <path>         the file of the swept constant (default: the one file of src/ that declares it)
  --crop torso|hands|head|feet|x,y,w,h
                        every sheet cell (and, with --frames or a --sheet-only motion run, every frame,
                        GIF and strip tile) shows this part of the frame, scaled up: a named part of a model's
                        far/near/front/side/back cameras (cameras/model.mjs), or x,y,w,h fractions 0-1;
                        \`feet\` there is the lowest band (soles cut): see the feet and feet-side cameras.
                        A name on any other camera exits before rendering: use numbers, e.g. the ninja's
                        shoulder and chest on drawr: --cams drawr --frames 20 --crop 0.2,0.5,0.5,0.5
  --overlay <png>       blend this picture over the branch cells (proportions against a reference)
  --overlay-alpha 0.4   its opacity
  --overlay-box x,y,w,h where the picture lies in the frame, fractions (default 0,0,1,1)
  --sheet-only <runDir> rebuild the sheet from a run's renders (refused when stale)
  --static <dir>        serve this built folder instead of Vite's dev server
  --port <n>            port of the server (default 5199)`;

const FLAGS = new Set(['help', 'pixel']);

/** The sun's shadows a run draws: those asked for, else the game's own (render/cascade/levels.ts SHADOW_DEFAULT). */
export const shadowsOf = ({ shadows = 'fine' }) => {
  if (!['standard', 'fine'].includes(shadows)) {
    throw new Error(`unknown shadows ${shadows}: fine or standard`);
  }
  return shadows;
};

export const parseArgs = argv => {
  const o = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) {
      throw new Error(`unexpected argument ${a}`);
    }
    const key = a.slice(2);
    o[key] = FLAGS.has(key) ? true : argv[++i];
    if (o[key] === undefined) {
      throw new Error(`--${key} needs a value`);
    }
  }
  return o;
};

/** `FIRE:1-2.5,JUMP:3-3.1` as [['FIRE', 1, 2.5], ['JUMP', 3, 3.1]] (seconds from the reset). */
export const parseKeys = text =>
  text?.split(',').map(part => {
    const m = /^([A-Z]+):([\d.]+)-([\d.]+)$/.exec(part);
    if (!m) {
      throw new Error(`--keys wants KEY:from-to, not ${part}`);
    }
    return [m[1], +m[2], +m[3]];
  });

/** Output folder: `--out`, else `$SHOTS_OUT`, else `.shots/` at the worktree root (readable by agents). */
export const outDir = (root, o, env) => resolve(root, o.out ?? env.SHOTS_OUT ?? '.shots');
