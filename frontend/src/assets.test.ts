import { describe, expect, it } from 'vitest';
import { ASSET_SPECS } from './assetSpecs';
import { unknownAssetFiles } from './assets';

describe('assets', () => {
  it('no hay archivos con nombres que el juego no conoce', () => {
    expect(unknownAssetFiles()).toEqual([]);
  });

  it('las claves y los archivos no se repiten', () => {
    expect(new Set(ASSET_SPECS.map((a) => a.key)).size).toBe(ASSET_SPECS.length);
    expect(new Set(ASSET_SPECS.map((a) => a.file)).size).toBe(ASSET_SPECS.length);
  });
});
