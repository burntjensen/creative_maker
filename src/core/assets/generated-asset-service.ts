import 'dotenv/config';
import type {
  AdSize,
  BrandProfile,
  GeneratedDecorativeAsset,
  SceneGenerativeZone,
  SceneSpec,
} from '../../shared/types';
import {
  createGeneratedAssetCacheKey,
  readCachedGeneratedAsset,
  writeCachedGeneratedAsset,
} from './asset-cache';
import {
  buildGenerativeZonePrompt,
  createFallbackDecorativeAsset,
  resolveZonePixelBounds,
} from './generative-zones';

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const DEFAULT_MODEL = process.env.GEMINI_IMAGE_MODEL || 'gemini-3.1-flash-image-preview';
const REQUEST_TIMEOUT_MS = parseInt(process.env.GEMINI_DECORATIVE_TIMEOUT_MS || '25000', 10);
const MIN_MODEL_ZONE_EDGE_PX = 220;

function extractImageData(response: any): { mimeType: string; data: string } {
  const candidates = Array.isArray(response?.candidates) ? response.candidates : [];

  for (const candidate of candidates) {
    const parts = candidate?.content?.parts;
    if (!Array.isArray(parts)) continue;

    for (const part of parts) {
      if (part?.inlineData?.data) {
        return {
          mimeType: part.inlineData.mimeType || 'image/png',
          data: part.inlineData.data,
        };
      }
    }
  }

  throw new Error('Gemini did not return an image');
}

function getAspectRatio(width: number, height: number): string {
  const ratio = width / height;

  if (ratio > 2.1) return '16:9';
  if (ratio > 1.25) return '4:3';
  if (ratio < 0.65) return '3:4';
  return '1:1';
}

function shouldUseGemini(zone: SceneGenerativeZone, size: { width: number; height: number }, preferModel: boolean): boolean {
  if (!preferModel || !process.env.GEMINI_API_KEY) {
    return false;
  }

  return Math.min(size.width, size.height) >= MIN_MODEL_ZONE_EDGE_PX;
}

async function requestGeminiDecorativeAsset(opts: {
  prompt: string;
  width: number;
  height: number;
}): Promise<{ mimeType: string; data: string }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${GEMINI_API_BASE}/${DEFAULT_MODEL}:generateContent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': process.env.GEMINI_API_KEY as string,
      },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ parts: [{ text: opts.prompt }] }],
        generationConfig: {
          responseModalities: ['Image'],
          imageConfig: {
            aspectRatio: getAspectRatio(opts.width, opts.height),
            ...(DEFAULT_MODEL.includes('3.') ? { imageSize: '1K' } : {}),
          },
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`Gemini decorative asset generation failed: ${response.status} ${await response.text()}`);
    }

    return extractImageData(await response.json());
  } finally {
    clearTimeout(timeout);
  }
}

function buildAssetCacheKey(opts: {
  brand: BrandProfile;
  scene: SceneSpec;
  zone: SceneGenerativeZone;
  adSize: AdSize;
}): string {
  const bounds = resolveZonePixelBounds({
    scene: opts.scene,
    zone: opts.zone,
    adSize: opts.adSize,
  });

  return createGeneratedAssetCacheKey({
    version: 'phase3-v2',
    brandSlug: opts.brand.slug,
    familyId: opts.scene.familyId,
    variantId: opts.scene.variantId,
    aspectFamily: opts.scene.aspectFamily,
    paletteId: opts.scene.styleTokens.paletteId,
    surfaceStyle: opts.scene.styleTokens.surfaceStyle,
    motifPrimary: opts.scene.motifs.primary,
    motifSecondary: opts.scene.motifs.secondary,
    zoneId: opts.zone.id,
    boundsRef: opts.zone.boundsRef,
    purpose: opts.zone.purpose,
    density: opts.zone.density,
    freedom: opts.zone.freedom,
    fallbackStyle: opts.zone.fallbackStyle,
    blendMode: opts.zone.blendMode,
    opacity: opts.zone.opacity,
    width: bounds.width,
    height: bounds.height,
  });
}

function toGeneratedAsset(opts: {
  zone: SceneGenerativeZone;
  prompt: string;
  cacheKey: string;
  bounds: { width: number; height: number };
  payload: { mimeType: string; data: string };
}): GeneratedDecorativeAsset {
  return {
    zoneId: opts.zone.id,
    boundsRef: opts.zone.boundsRef,
    purpose: opts.zone.purpose,
    mimeType: opts.payload.mimeType,
    data: opts.payload.data,
    dataUri: `data:${opts.payload.mimeType};base64,${opts.payload.data}`,
    prompt: opts.prompt,
    source: 'gemini',
    cacheKey: opts.cacheKey,
    width: opts.bounds.width,
    height: opts.bounds.height,
  };
}

export async function generateDecorativeAssets(opts: {
  brand: BrandProfile;
  scene: SceneSpec;
  adSize: AdSize;
  cacheDir?: string;
  preferModel?: boolean;
  modelGenerator?: (opts: {
    prompt: string;
    zone: SceneGenerativeZone;
    width: number;
    height: number;
  }) => Promise<{ mimeType: string; data: string }>;
}): Promise<GeneratedDecorativeAsset[]> {
  const assets: GeneratedDecorativeAsset[] = [];

  for (const zone of opts.scene.generativeZones) {
    const bounds = resolveZonePixelBounds({
      scene: opts.scene,
      zone,
      adSize: opts.adSize,
    });
    const prompt = buildGenerativeZonePrompt({
      brand: opts.brand,
      scene: opts.scene,
      zone,
      adSize: opts.adSize,
    });
    const cacheKey = buildAssetCacheKey({
      brand: opts.brand,
      scene: opts.scene,
      zone,
      adSize: opts.adSize,
    });

    const cached = await readCachedGeneratedAsset({
      brandSlug: opts.brand.slug,
      cacheKey,
      cacheDir: opts.cacheDir,
    });

    if (cached) {
      assets.push({
        ...cached,
        source: 'cache',
      });
      continue;
    }

    const preferModel = opts.preferModel ?? true;
    const generator = opts.modelGenerator || (async ({ prompt: nextPrompt, width, height }) => requestGeminiDecorativeAsset({
      prompt: nextPrompt,
      width,
      height,
    }));

    try {
      if (!shouldUseGemini(zone, bounds, preferModel)) {
        throw new Error('Using bounded fallback asset');
      }

      const payload = await generator({
        prompt,
        zone,
        width: bounds.width,
        height: bounds.height,
      });
      const asset = toGeneratedAsset({
        zone,
        prompt,
        cacheKey,
        bounds,
        payload,
      });
      await writeCachedGeneratedAsset({
        brandSlug: opts.brand.slug,
        asset,
        cacheDir: opts.cacheDir,
      });
      assets.push(asset);
    } catch {
      const fallback = createFallbackDecorativeAsset({
        brand: opts.brand,
        scene: opts.scene,
        zone,
        adSize: opts.adSize,
        prompt,
        cacheKey,
      });
      await writeCachedGeneratedAsset({
        brandSlug: opts.brand.slug,
        asset: fallback,
        cacheDir: opts.cacheDir,
      });
      assets.push(fallback);
    }
  }

  return assets;
}
