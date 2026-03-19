import Anthropic from '@anthropic-ai/sdk';
import fs from 'node:fs';
import path from 'node:path';
import type { BrandProfile, CreativeIntent } from '../../shared/types';
import { buildHeuristicIntent, normalizeCreativeIntent } from './schemas';

const anthropic = new Anthropic();
const MODEL = process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-6';

const docsCache = new Map<string, string>();

function extractJsonObjectCandidate(raw: string): string {
  const cleaned = raw.replace(/```json?\n?/g, '').replace(/```/g, '').trim();
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return cleaned.slice(firstBrace, lastBrace + 1);
  }
  return cleaned;
}

async function loadBrandDocs(brandSlug: string): Promise<string> {
  const cached = docsCache.get(brandSlug);
  if (cached !== undefined) return cached;

  const docsDir = path.resolve(process.cwd(), 'data', 'brands', brandSlug, 'docs');
  if (!fs.existsSync(docsDir)) {
    docsCache.set(brandSlug, '');
    return '';
  }

  const files = await fs.promises.readdir(docsDir);
  const docs: string[] = [];

  for (const file of files) {
    const filePath = path.join(docsDir, file);
    if (file.endsWith('.md')) {
      docs.push(`--- ${file} ---\n${await fs.promises.readFile(filePath, 'utf-8')}`);
      continue;
    }

    if (file.endsWith('.pdf')) {
      try {
        const pdfParse = (await import('pdf-parse')).default;
        const buffer = await fs.promises.readFile(filePath);
        const parsed = await pdfParse(buffer);
        docs.push(`--- ${file} ---\n${parsed.text}`);
      } catch (error) {
        console.warn(`Failed to parse ${file}:`, error);
      }
    }
  }

  const text = docs.join('\n\n');
  docsCache.set(brandSlug, text);
  return text;
}

function shouldUseModel(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

async function callClaudeIntent(opts: {
  brand: BrandProfile;
  description: string;
  docsText: string;
  referenceImageBase64?: string;
  referenceImageMediaType?: string;
  fallback: CreativeIntent;
}): Promise<CreativeIntent> {
  const content: Anthropic.MessageCreateParams['messages'][0]['content'] = [];

  if (opts.referenceImageBase64 && opts.referenceImageMediaType) {
    content.push({
      type: 'image',
      source: {
        type: 'base64',
        media_type: opts.referenceImageMediaType as any,
        data: opts.referenceImageBase64,
      },
    });
  }

  content.push({
    type: 'text',
    text: `Interpret this ad brief into a typed creative intent object.

Brand: ${opts.brand.name}
Brand description: ${opts.brand.description}
Brand tone: ${opts.brand.tone}
User brief:
${opts.description || 'No explicit brief provided.'}

${opts.docsText ? `Brand docs:\n${opts.docsText}\n` : ''}
${opts.referenceImageBase64 ? 'A reference image is attached. Use it only for layout/style cues, not text extraction.\n' : ''}

Return one JSON object with exactly these fields:
{
  "campaignGoal": "string",
  "audience": "string or omitted",
  "offer": "string or omitted",
  "messageGrammar": "problem-solution | before-after | proof-led | product-led | social-proof | comparison | other",
  "tone": ["tone strings"],
  "visualMetaphor": "string or omitted",
  "productUiRequired": true,
  "textDensity": "low | medium | high",
  "structureStrictness": "low | medium | high",
  "noveltyTarget": "low | medium | high",
  "lockedContent": ["required literal phrases"],
  "optionalContent": ["optional content"],
  "referenceSignals": ["layout or style cues"]
}

Rules:
- Preserve the written brief as the source of truth.
- If the brief implies a product UI, set productUiRequired true.
- Locked content should only include phrases that appear explicitly fixed in the brief.
- Return JSON only.`,
  });

  const response = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 1200,
    system: 'You normalize ad briefs into typed JSON. Return valid JSON only.',
    messages: [{ role: 'user', content }],
  });

  const text = response.content[0]?.type === 'text' ? response.content[0].text : '';
  return normalizeCreativeIntent(JSON.parse(extractJsonObjectCandidate(text)), opts.fallback);
}

export async function interpretInput(opts: {
  brand: BrandProfile;
  description: string;
  referenceImageBase64?: string;
  referenceImageMediaType?: string;
}): Promise<CreativeIntent> {
  const fallback = buildHeuristicIntent({
    brand: opts.brand,
    description: opts.description,
    hasReferenceImage: Boolean(opts.referenceImageBase64 && opts.referenceImageMediaType),
  });

  if (!shouldUseModel()) {
    return fallback;
  }

  try {
    const docsText = await loadBrandDocs(opts.brand.slug);
    return await callClaudeIntent({
      brand: opts.brand,
      description: opts.description,
      docsText,
      referenceImageBase64: opts.referenceImageBase64,
      referenceImageMediaType: opts.referenceImageMediaType,
      fallback,
    });
  } catch (error) {
    console.warn('Falling back to heuristic intent extraction:', error);
    return fallback;
  }
}
