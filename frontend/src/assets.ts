import { ASSET_BY_KEY, ASSET_SPECS } from './assetSpecs';

// Vite resolves only the files that exist, so a missing PNG never produces a 404.
const found = import.meta.glob('./assets/**/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

/** Return the URL of an asset if its file is present. */
export function assetUrl(key: string): string | undefined {
  const spec = ASSET_BY_KEY[key];
  return spec ? found[`./assets/${spec.file}`] : undefined;
}

export function presentAssets() {
  return ASSET_SPECS.filter((a) => assetUrl(a.key));
}

/** Return files in src/assets that do not match any spec (usually a typo in the name). */
export function unknownAssetFiles(): string[] {
  const known = new Set(ASSET_SPECS.map((a) => `./assets/${a.file}`));
  return Object.keys(found).filter((f) => !known.has(f));
}
