import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { GeneratedDecorativeAsset } from '../../shared/types';

const DEFAULT_CACHE_DIR = path.resolve(process.cwd(), 'data', 'generated-assets');

type CachedAssetRecord = Omit<GeneratedDecorativeAsset, 'dataUri'> & {
  createdAt: string;
};

function toDataUri(mimeType: string, data: string): string {
  return `data:${mimeType};base64,${data}`;
}

export function createGeneratedAssetCacheKey(input: Record<string, unknown>): string {
  const serialized = JSON.stringify(input);
  return crypto.createHash('sha256').update(serialized).digest('hex').slice(0, 24);
}

export function getGeneratedAssetCachePath(opts: {
  brandSlug: string;
  cacheKey: string;
  cacheDir?: string;
}): string {
  return path.join(opts.cacheDir || DEFAULT_CACHE_DIR, opts.brandSlug, `${opts.cacheKey}.json`);
}

export async function readCachedGeneratedAsset(opts: {
  brandSlug: string;
  cacheKey: string;
  cacheDir?: string;
}): Promise<GeneratedDecorativeAsset | null> {
  const cachePath = getGeneratedAssetCachePath(opts);
  if (!fs.existsSync(cachePath)) {
    return null;
  }

  const parsed = JSON.parse(await fs.promises.readFile(cachePath, 'utf-8')) as CachedAssetRecord;
  return {
    ...parsed,
    dataUri: toDataUri(parsed.mimeType, parsed.data),
  };
}

export async function writeCachedGeneratedAsset(opts: {
  brandSlug: string;
  asset: GeneratedDecorativeAsset;
  cacheDir?: string;
}): Promise<void> {
  const cachePath = getGeneratedAssetCachePath({
    brandSlug: opts.brandSlug,
    cacheKey: opts.asset.cacheKey,
    cacheDir: opts.cacheDir,
  });

  await fs.promises.mkdir(path.dirname(cachePath), { recursive: true });

  const record: CachedAssetRecord = {
    zoneId: opts.asset.zoneId,
    boundsRef: opts.asset.boundsRef,
    purpose: opts.asset.purpose,
    mimeType: opts.asset.mimeType,
    data: opts.asset.data,
    prompt: opts.asset.prompt,
    source: opts.asset.source,
    cacheKey: opts.asset.cacheKey,
    width: opts.asset.width,
    height: opts.asset.height,
    createdAt: new Date().toISOString(),
  };

  await fs.promises.writeFile(cachePath, JSON.stringify(record, null, 2), 'utf-8');
}
