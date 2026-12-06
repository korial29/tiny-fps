import type { Programs } from '../../render/programs';
import { HS, SURFACES } from './ids';
import { surfaces } from './index';

/**
 * Uploads Highline's surfaces (ids.ts) as a texture array on unit 3, the city's shader's Ha, finer
 * than the shared layers. Seen down long roofs at a grazing angle, they take all the anisotropy
 * the GPU has, up to 16. Unit 0 is active again after.
 */
export const upload = (
  gl: WebGL2RenderingContext,
  uni: Programs['uni'],
  aniso: EXT_texture_filter_anisotropic | null,
) => {
  uni('uniform1i', 'Ha', 3);
  gl.activeTexture(gl.TEXTURE3);
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, gl.createTexture());
  gl.texImage3D(
    gl.TEXTURE_2D_ARRAY,
    0,
    gl.RGBA8,
    HS,
    HS,
    SURFACES.length,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    surfaces(),
  );
  gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  if (aniso) {
    gl.texParameterf(
      gl.TEXTURE_2D_ARRAY,
      aniso.TEXTURE_MAX_ANISOTROPY_EXT,
      Math.min(16, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)),
    );
  }
  gl.activeTexture(gl.TEXTURE0);
};
