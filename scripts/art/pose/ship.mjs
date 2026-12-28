// Writes the game's dropship (demo/rts/dropship/) on the ground, its ramp down, for solid.py to light:
//   node scripts/art/pose/ship.mjs <folder>
// `<folder>/ship.f32` its triangles (mesh.ts STRIDE floats a vertex), `ship.json` its ramp's lip and its lights.
import { writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const [folder] = process.argv.slice(2);
if (!folder) {
  throw new Error('usage: node scripts/art/pose/ship.mjs <folder>');
}
const vite = await createServer({
  root,
  configFile: false,
  appType: 'custom',
  logLevel: 'error',
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, ws: false, watch: null },
});
try {
  const { drawShip } = await vite.ssrLoadModule('/demo/rts/dropship/draw.ts');
  const { LIGHTS } = await vite.ssrLoadModule('/src/shared/tactics/dropship/data.ts');
  const out = [];
  // A second after it has set down, the ramp is on the ground.
  drawShip(out, { team: 0, spot: [0, 0, 0], yaw: 0, lands: 0 }, 1, [0, 0, 0]);
  writeFileSync(join(folder, 'ship.f32'), Buffer.from(Float32Array.from(out).buffer));
  writeFileSync(join(folder, 'ship.json'), JSON.stringify([[0, 0, 6.9], ...LIGHTS]));
  console.log('ship', out.length / 30, 'triangles');
} finally {
  await vite.close();
}
