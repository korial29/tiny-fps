// Writes the staged bodies of a picture (dictator.ts) where its script traces them from:
//   node scripts/art/pose/dump.mjs <set> <folder>
// each `<folder>/<name>.f32` its triangles (mesh.ts STRIDE floats a vertex), `<name>.json` its joints.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const [set, folder] = process.argv.slice(2);
if (!folder) {
  throw new Error('usage: node scripts/art/pose/dump.mjs <set> <folder>');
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
  const { drawn } = await vite.ssrLoadModule('/scripts/art/pose/stage.ts');
  const stages = (await vite.ssrLoadModule(`/scripts/art/pose/${set}.ts`))[set.toUpperCase()];
  mkdirSync(folder, { recursive: true });
  for (const [name, stage] of Object.entries(stages)) {
    const { mesh, joints } = await drawn(stage);
    writeFileSync(join(folder, `${name}.f32`), Buffer.from(mesh.buffer));
    writeFileSync(join(folder, `${name}.json`), JSON.stringify(joints));
    console.log(name, mesh.length / 30, 'triangles');
  }
} finally {
  await vite.close();
}
