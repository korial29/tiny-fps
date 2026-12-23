import { STRIDE, unit } from '../../mesh';
import { stature } from '../constants';
import { bell } from '../marine';

// Lift the knee and pelvis from a planted foot; ease the rise out under the ribs.
// The derivative of the same curve transforms the normals of the fitted kit.
function legRise(y: number): [number, number] {
  if (y <= 0.085 || y >= 1.4) {
    return [0, 0];
  }
  if (y < 0.94) {
    const t = (y - 0.085) / 0.855;
    return [0.08 * t, 0.08 / 0.855];
  }
  if (y <= 1.04) {
    return [0.08, 0];
  }
  const t = (y - 1.04) / 0.36;
  return [0.08 * (1 - t * t * (3 - 2 * t)), (-0.08 * 6 * t * (1 - t)) / 0.36];
}

/** How far fit() lifts the head's parts (the helmet's, the bare head's) from their build's height. */
export const HEAD_RISE = (stature - 1) * 1.55 - 0.065;

export function fit(parts: Record<string, number[]>, bootCentres: Record<number, number>) {
  for (const [name, mesh] of Object.entries(parts)) {
    const head =
      ['Mandible shell', 'Visor grille', 'Cranial shell', 'Temple optics', 'Mask lining'].includes(
        name,
      ) ||
      name.startsWith('Dreads') ||
      name.startsWith('Swept temple rail');
    // The talons are the hands', whose skin they come out of.
    const anatomy = name === 'Marine anatomy' || name.startsWith('Talon');
    const trunkFit = anatomy || name === 'Rib guard';
    const legKit =
      /^(Thigh net|Leg straps|Shin plates|Shin seams|Ankle cuff|Patella|Boot lames|Boot side) /.test(
        name,
      );
    const bootKit = /^(Boot lames|Boot side) /.test(name);
    const beltKit = name.startsWith('Belt') || name === 'Flying disc';
    for (let i = 0; i < mesh.length; i += STRIDE) {
      if (beltKit) {
        mesh[i + 1] += 0.08;
      }
      if (trunkFit || legKit) {
        const x = mesh[i],
          y = mesh[i + 1];
        // The relaxed arms hang alongside the trunk at the height of the belt.
        const t = trunkFit ? Math.min(1, Math.max(0, (0.31 - Math.abs(x)) / 0.055)) : 1;
        if (t > 0 && y > 0.085 && y < 1.4) {
          const [rise, slope] = legRise(y);
          const weight = t * t * (3 - 2 * t);
          const dyDx = trunkFit ? (-Math.sign(x) * rise * 6 * t * (1 - t)) / 0.055 : 0;
          const ny = mesh[i + 4] / (1 + weight * slope);
          // Taper the upper thighs and their fitted net together under the straight belt strips.
          const thigh = bell((y - 0.78) / 0.17);
          const width = 1 - 0.155 * thigh * weight;
          mesh[i] *= width;
          const n = unit([mesh[i + 3] / width - ny * dyDx, ny, mesh[i + 5]]);
          mesh[i + 1] += weight * rise;
          mesh[i + 3] = n[0];
          mesh[i + 4] = n[1];
          mesh[i + 5] = n[2];
        }
      }
      if (bootKit || (anatomy && mesh[i + 1] < 0.135 && Math.abs(mesh[i]) < 0.31)) {
        const y = mesh[i + 1];
        const fit = Math.min(1, Math.max(0, (0.135 - y) / 0.055));
        const side = mesh[i] < 0 ? -1 : 1;
        const centre = bootCentres[side];
        const z = mesh[i + 2];
        const waist = bell((z + 0.048) / 0.056);
        const toe = Math.min(1, Math.max(0, (-z - 0.15) / 0.12));
        const width = 1 - fit * (0.11 + 0.19 * waist + 0.16 * toe);
        const height = 1 - fit * (0.03 + 0.12 * toe);
        const inner = Math.max(0, Math.min(1, (-side * (mesh[i] - centre)) / 0.06));
        const arch = 0.014 * waist * inner * fit;
        mesh[i] = centre + (mesh[i] - centre) * width - side * 0.009 * toe * fit;
        mesh[i + 1] = y * height + arch;
        const n = unit([mesh[i + 3] / width, mesh[i + 4] / height, mesh[i + 5]]);
        mesh[i + 3] = n[0];
        mesh[i + 4] = n[1];
        mesh[i + 5] = n[2];
      }
      if (head) {
        // Seat the mask over the neck, keeping the shell, optics and dreadlocks together.
        mesh[i + 1] += HEAD_RISE;
      } else {
        mesh[i] *= stature * 0.9;
        mesh[i + 1] *= stature;
        mesh[i + 2] *= stature * 0.92;
        const n = unit([mesh[i + 3] / 0.9, mesh[i + 4], mesh[i + 5] / 0.92]);
        mesh[i + 3] = n[0];
        mesh[i + 4] = n[1];
        mesh[i + 5] = n[2];
      }
    }
  }
}

export function splitArm(skin: number[], swordArm: number[]) {
  // Split at the upper arm ring hidden under the pauldron. All fitting and
  // shading used the joined skin, so the rest pose retains the same surface.
  const arm: number[] = [];
  let read = 0,
    kept = 0;
  for (const start of swordArm) {
    if (start > read) {
      skin.copyWithin(kept, read, start);
      kept += start - read;
    }
    read = start + 3 * STRIDE;
    for (let i = start; i < read; i++) {
      arm.push(skin[i]);
    }
  }
  skin.copyWithin(kept, read);
  skin.length = kept + skin.length - read;
  return arm;
}
