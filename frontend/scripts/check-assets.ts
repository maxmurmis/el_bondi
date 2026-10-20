// Lists which art files are present, missing or wrong. Run: npm run assets
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { ASSET_SPECS } from '../src/assetSpecs';

const ROOT = join(import.meta.dirname, '..', 'src', 'assets');

/** Read width, height and whether the PNG has an alpha channel from its header. */
function pngInfo(path: string) {
  const b = readFileSync(path);
  if (b.toString('ascii', 1, 4) !== 'PNG') return null;
  const colorType = b[25];
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20), alpha: colorType === 4 || colorType === 6 || b.includes('tRNS') };
}

function walk(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

let ok = 0;
const problems: string[] = [];
const missing: string[] = [];
for (const spec of ASSET_SPECS) {
  const path = join(ROOT, spec.file);
  if (!existsSync(path)) {
    missing.push(`${spec.file}  (${spec.width}×${spec.height}${spec.transparent ? ', fondo transparente' : ''}) — ${spec.description}`);
    continue;
  }
  const info = pngInfo(path);
  if (!info) problems.push(`${spec.file}: no es un PNG`);
  else {
    if (info.width !== spec.width || info.height !== spec.height) problems.push(`${spec.file}: mide ${info.width}×${info.height}, se esperaba ${spec.width}×${spec.height}`);
    if (spec.transparent && !info.alpha) problems.push(`${spec.file}: no tiene transparencia`);
    if (info.width === spec.width && info.height === spec.height && (!spec.transparent || info.alpha)) ok++;
  }
}
const known = new Set(ASSET_SPECS.map((a) => a.file));
for (const f of walk(ROOT)) {
  const rel = relative(ROOT, f).split('\\').join('/');
  if (!rel.startsWith('.') && !known.has(rel)) problems.push(`${rel}: el juego no conoce este archivo (¿nombre mal escrito?)`);
}
console.log(`✔ ${ok} de ${ASSET_SPECS.length} assets listos`);
if (problems.length) console.log(`\n✘ Problemas:\n  ${problems.join('\n  ')}`);
if (missing.length) console.log(`\n… Faltan:\n  ${missing.join('\n  ')}`);
process.exitCode = problems.length ? 1 : 0;
