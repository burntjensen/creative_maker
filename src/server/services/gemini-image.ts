import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import type { AdSize, BrandProfile, CopyVariant, CreativeDirection } from '../../shared/types';
import { renderComposite } from '../../renderer';

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const DEFAULT_MODEL = process.env.GEMINI_IMAGE_MODEL || 'gemini-3.1-flash-image-preview';
// Default to 600s (10 minutes) to allow slower Gemini image generation requests to complete.
const REQUEST_TIMEOUT_MS = parseInt(process.env.GEMINI_IMAGE_TIMEOUT_MS || '600000', 10);

function loadBrandLogoDataUri(brand: BrandProfile): string | null {
  if (!brand.logoPath) return null;

  const logoPath = path.resolve(process.cwd(), 'data', 'brands', brand.slug, brand.logoPath);
  if (!fs.existsSync(logoPath)) return null;

  const buffer = fs.readFileSync(logoPath);
  const ext = path.extname(logoPath).toLowerCase();
  const mimeType = ext === '.svg'
    ? 'image/svg+xml'
    : ext === '.png'
    ? 'image/png'
    : ext === '.webp'
      ? 'image/webp'
      : 'image/jpeg';

  return `data:${mimeType};base64,${buffer.toString('base64')}`;
}

function getGenerationAspectRatio(adSize: AdSize): string {
  const ratio = adSize.width / adSize.height;

  if (ratio > 3) return '21:9';
  if (ratio > 1.3) return '16:9';
  if (ratio < 0.5) return '9:16';
  if (ratio < 0.8) return '3:4';
  return '1:1';
}

function buildBackgroundPrompt(opts: {
  brand: BrandProfile;
  description: string;
  creativeDirection: CreativeDirection;
  adSize: AdSize;
  hasReferenceImage: boolean;
}): string {
  const { brand, description, creativeDirection, adSize, hasReferenceImage } = opts;
  const ratio = adSize.width / adSize.height;
  const layoutDirection = ratio > 2.2 ? 'extra-wide horizontal banner visual' : ratio < 0.7 ? 'tall vertical editorial visual' : 'balanced square or standard promotional visual';
  const copyZoneSummary = creativeDirection.copyZones
    .map(zone => `${zone.items.join(' + ')} at ${zone.anchor}, width ${Math.round(zone.widthRatio * 100)}%, ${zone.direction}, ${zone.surface}`)
    .join('; ') || 'distributed overlay zones';

  return `Create a premium branded advertising background for ${brand.name}.

Brand description: ${brand.description}
Brand tone: ${brand.tone}
Creative direction summary: ${creativeDirection.summary}
Copy mode to support: ${creativeDirection.copyMode}
Primary message to support: ${creativeDirection.primaryMessage}
Visual direction to respect: ${creativeDirection.visualDirection}
Must support these required elements: ${creativeDirection.mustInclude.join(', ') || 'None specified'}
Avoid: ${creativeDirection.avoid.join(', ') || 'None specified'}
Primary color: ${brand.colors.primary}
Secondary color: ${brand.colors.secondary}
Accent color: ${brand.colors.accent}
Background color: ${brand.colors.background}
Target format: ${adSize.width}x${adSize.height} (${adSize.name} for ${adSize.platform})
Creative brief: ${description || 'Create a strong evergreen brand campaign visual.'}
Layout intent: ${layoutDirection}
Preferred copy placement: ${creativeDirection.copyPlacement}
Preferred text alignment: ${creativeDirection.textAlign}
Preferred text surface treatment: ${creativeDirection.contentSurface}
Preferred brand placement: ${creativeDirection.brandPlacement}
Preferred CTA placement: ${creativeDirection.ctaPlacement}
Preferred copy density: ${creativeDirection.copyDensity}
Preferred CTA style: ${creativeDirection.ctaStyle}
Reserved overlay zones: ${copyZoneSummary}

Art direction:
- Create a strong visual scene or abstract branded illustration only
- Respect the brand palette and overall tone
- Keep clear negative space for the reserved overlay zones so copy can be overlaid later
- Use generous negative space and avoid crowding edges
- The renderer will add all final copy later, so leave typography out of the image entirely
- No words, no letters, no UI labels, no CTA buttons, no watermarks
- Do not reproduce, paraphrase, or imitate any text that appears in the reference image
- If the reference contains typography or UI labels, replace them with blank space, abstract shapes, or unlabeled interface blocks
- No logos baked into the image
- No product screenshots with text inside them
${hasReferenceImage ? '- Use the supplied reference image as inspiration for composition and style' : ''}

Return only the final background image.`;
}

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

const MAX_GEMINI_RETRIES = 3;

function isRetryableGeminiError(status: number): boolean {
  return status === 429 || status === 500 || status === 502 || status === 503 || status === 504;
}

async function requestGeminiBackgroundImage(opts: {
  brand: BrandProfile;
  description: string;
  creativeDirection: CreativeDirection;
  adSize: AdSize;
  referenceImageBase64?: string;
  referenceImageMediaType?: string;
}): Promise<{ mimeType: string; data: string }> {
  const prompt = buildBackgroundPrompt({
    brand: opts.brand,
    description: opts.description,
    creativeDirection: opts.creativeDirection,
    adSize: opts.adSize,
    hasReferenceImage: Boolean(opts.referenceImageBase64 && opts.referenceImageMediaType),
  });

  const parts: Array<Record<string, unknown>> = [{ text: prompt }];

  if (opts.referenceImageBase64 && opts.referenceImageMediaType) {
    parts.push({
      inlineData: {
        mimeType: opts.referenceImageMediaType,
        data: opts.referenceImageBase64,
      },
    });
  }

  const requestBody = JSON.stringify({
    contents: [{ parts }],
    generationConfig: {
      responseModalities: ['Image'],
      imageConfig: {
        aspectRatio: getGenerationAspectRatio(opts.adSize),
        ...(DEFAULT_MODEL.includes('3.') ? { imageSize: '2K' } : {}),
      },
    },
  });

  let lastError: Error | null = null;

  for (let attempt = 0; attempt < MAX_GEMINI_RETRIES; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    let response: Response;

    try {
      response = await fetch(`${GEMINI_API_BASE}/${DEFAULT_MODEL}:generateContent`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': process.env.GEMINI_API_KEY as string,
        },
        body: requestBody,
        signal: controller.signal,
      });
    } catch (error) {
      clearTimeout(timeout);
      if (error instanceof Error && error.name === 'AbortError') {
        lastError = new Error(`Gemini image generation timed out after ${Math.round(REQUEST_TIMEOUT_MS / 1000)} seconds.`);
        if (attempt < MAX_GEMINI_RETRIES - 1) {
          const backoffMs = Math.pow(2, attempt + 1) * 1000;
          console.warn(`Gemini timeout, retrying in ${backoffMs / 1000}s (attempt ${attempt + 1}/${MAX_GEMINI_RETRIES})`);
          await new Promise(r => setTimeout(r, backoffMs));
          continue;
        }
        throw lastError;
      }
      throw error;
    }
    clearTimeout(timeout);

    if (!response.ok) {
      const body = await response.text();
      const status = response.status;

      if (isRetryableGeminiError(status) && attempt < MAX_GEMINI_RETRIES - 1) {
        const retryAfter = parseInt(response.headers.get('retry-after') || '0', 10);
        const backoffMs = retryAfter > 0 ? retryAfter * 1000 : Math.pow(2, attempt + 1) * 1000;
        console.warn(`Gemini ${status} error, retrying in ${backoffMs / 1000}s (attempt ${attempt + 1}/${MAX_GEMINI_RETRIES})`);
        await new Promise(r => setTimeout(r, backoffMs));
        lastError = new Error(`Gemini image generation failed: ${status} ${body}`);
        continue;
      }

      if (status === 429) {
        throw new Error('Gemini image generation quota exceeded for this API key/project. Check Google AI Studio billing and rate limits.');
      }

      throw new Error(`Gemini image generation failed: ${status} ${body}`);
    }

    const payload = await response.json();
    return extractImageData(payload);
  }

  throw lastError || new Error('Gemini image generation failed after retries');
}

export function assertGeminiConfigured() {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured. If you just added it to .env, restart the Creative Maker server.');
  }
}

export async function generateBackgroundWithGemini(opts: {
  brand: BrandProfile;
  description: string;
  creativeDirection: CreativeDirection;
  adSize: AdSize;
  referenceImageBase64?: string;
  referenceImageMediaType?: string;
}): Promise<{ mimeType: string; data: string }> {
  assertGeminiConfigured();
  return requestGeminiBackgroundImage({
    brand: opts.brand,
    description: opts.description,
    creativeDirection: opts.creativeDirection,
    adSize: opts.adSize,
    referenceImageBase64: opts.referenceImageBase64,
    referenceImageMediaType: opts.referenceImageMediaType,
  });
}

export async function composeCreativeOnBackground(opts: {
  brand: BrandProfile;
  creativeDirection: CreativeDirection;
  adSize: AdSize;
  copyVariant: CopyVariant;
  backgroundImage: { mimeType: string; data: string };
}): Promise<Buffer> {
  const logoSrc = loadBrandLogoDataUri(opts.brand);
  const dataUri = `data:${opts.backgroundImage.mimeType};base64,${opts.backgroundImage.data}`;

  // Use the queued composition renderer to prevent unbounded Puppeteer page spawning
  const composed = await renderComposite({
    backgroundSrc: dataUri,
    width: opts.adSize.width,
    height: opts.adSize.height,
    headline: opts.copyVariant.headline,
    subheadline: opts.copyVariant.subheadline,
    ctaText: opts.copyVariant.ctaText,
    logoSrc,
    brandName: opts.brand.name,
    copyPlacement: opts.creativeDirection.copyPlacement,
    textAlign: opts.creativeDirection.textAlign,
    contentSurface: opts.creativeDirection.contentSurface,
    brandPlacement: opts.creativeDirection.brandPlacement,
    ctaPlacement: opts.creativeDirection.ctaPlacement,
    copyDensity: opts.creativeDirection.copyDensity,
    ctaStyle: opts.creativeDirection.ctaStyle,
    copyZones: opts.creativeDirection.copyZones,
    copyRows: opts.creativeDirection.copyRows,
    colors: opts.brand.colors,
  });

  if (!composed.success || !composed.buffer) {
    throw new Error(composed.error || 'Composition failed');
  }

  return composed.buffer;
}

export async function generateCreativeWithGemini(opts: {
  brand: BrandProfile;
  description: string;
  creativeDirection: CreativeDirection;
  adSize: AdSize;
  copyVariant: CopyVariant;
  referenceImageBase64?: string;
  referenceImageMediaType?: string;
}): Promise<Buffer> {
  const backgroundImage = await generateBackgroundWithGemini({
    brand: opts.brand,
    description: opts.description,
    creativeDirection: opts.creativeDirection,
    adSize: opts.adSize,
    referenceImageBase64: opts.referenceImageBase64,
    referenceImageMediaType: opts.referenceImageMediaType,
  });

  return composeCreativeOnBackground({
    brand: opts.brand,
    creativeDirection: opts.creativeDirection,
    adSize: opts.adSize,
    copyVariant: opts.copyVariant,
    backgroundImage,
  });
}
