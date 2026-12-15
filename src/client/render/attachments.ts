// Which colour attachments of the scene's target a draw writes. The opaque draws write them all;
// a blended one (the sea, the glass, the smoke, the gauze, the puffs) the colour alone, attachment
// 0: it has no normal or depth of its own to give a G-buffer, and would blend into them.

/** gl.COLOR_ATTACHMENT0 up, and the lists of the first 1 to 4: made once, not on each draw. */
const ATTACHMENTS = [0x8ce0, 0x8ce1, 0x8ce2, 0x8ce3];
const FIRST = ATTACHMENTS.map((_, i) => ATTACHMENTS.slice(0, i + 1));

/**
 * Writes all the `layers` colour attachments of the bound target (`all`) or the colour alone. With
 * one attachment (Targets.layers, the scene's target today) both are the GL's default: no call.
 */
export const drawBuffers = (gl: WebGL2RenderingContext, layers: number, all: boolean) => {
  if (layers > 1) {
    gl.drawBuffers(FIRST[all ? layers - 1 : 0]);
  }
};
