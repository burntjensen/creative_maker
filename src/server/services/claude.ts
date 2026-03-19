import Anthropic from '@anthropic-ai/sdk';
import fs from 'node:fs';
import path from 'node:path';
import type { BrandProfile, CopyVariant, AdSize, CreativeDirection } from '../../shared/types';
import { getSatoriConstraintsPrompt } from '../../templates/satori-constraints';

const anthropic = new Anthropic();
const MODEL = process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-6';

export function getFallbackTemplateCode(brand: BrandProfile): string {
  return `export default function Ad({
  width,
  height,
  headline,
  subheadline,
  ctaText,
}: {
  width: number;
  height: number;
  headline: string;
  subheadline: string;
  ctaText: string;
}) {
  const isWide = width > height * 1.2;
  const padX = isWide ? 18 : 28;
  const padY = isWide ? 16 : 24;
  const headlineSize = isWide ? Math.max(20, Math.min(34, width * 0.085)) : Math.max(22, Math.min(42, width * 0.07));
  const subheadlineSize = isWide ? Math.max(11, Math.min(16, width * 0.04)) : Math.max(13, Math.min(20, width * 0.032));
  const ctaSize = isWide ? Math.max(11, Math.min(15, width * 0.038)) : Math.max(12, Math.min(18, width * 0.03));
  const badgeSize = isWide ? 10 : 11;

  return (
    <div
      style={{
        display: 'flex',
        width,
        height,
        flexDirection: 'column',
        justifyContent: 'space-between',
        position: 'relative',
        overflow: 'hidden',
        backgroundColor: '${brand.colors.primary}',
        color: '#FFFFFF',
        fontFamily: 'Inter',
        paddingLeft: padX,
        paddingRight: padX,
        paddingTop: padY,
        paddingBottom: padY,
      }}
    >
      <div
        style={{
          display: 'flex',
          position: 'absolute',
          top: -width * 0.15,
          right: -width * 0.1,
          width: width * 0.5,
          height: width * 0.5,
          borderRadius: width * 0.25,
          backgroundColor: '${brand.colors.secondary}',
          opacity: 0.14,
        }}
      />
      <div
        style={{
          display: 'flex',
          position: 'absolute',
          bottom: -width * 0.12,
          left: -width * 0.08,
          width: width * 0.38,
          height: width * 0.38,
          borderRadius: width * 0.19,
          backgroundColor: '${brand.colors.accent}',
          opacity: 0.12,
        }}
      />

      <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          <span
            style={{
              fontSize: badgeSize,
              fontWeight: 700,
              letterSpacing: 1.4,
              textTransform: 'uppercase',
              color: '${brand.colors.secondary}',
            }}
          >
            ${brand.name}
          </span>
          <div
            style={{
              display: 'flex',
              width: isWide ? 34 : 42,
              height: 3,
              backgroundColor: '${brand.colors.accent}',
              borderRadius: 999,
            }}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center' }}>
          <div
            style={{
              display: 'flex',
              width: isWide ? 24 : 30,
              height: isWide ? 24 : 30,
              borderRadius: isWide ? 12 : 15,
              backgroundColor: '${brand.colors.secondary}',
              border: '2px solid ${brand.colors.primary}',
              marginRight: -7,
            }}
          />
          <div
            style={{
              display: 'flex',
              width: isWide ? 24 : 30,
              height: isWide ? 24 : 30,
              borderRadius: isWide ? 12 : 15,
              backgroundColor: '${brand.colors.accent}',
              border: '2px solid ${brand.colors.primary}',
            }}
          />
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: isWide ? 10 : 14, flex: 1, justifyContent: 'center' }}>
        <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <div style={{ display: 'flex', width: 24, height: 3, backgroundColor: '${brand.colors.accent}', borderRadius: 999 }} />
          <div style={{ display: 'flex', width: 10, height: 3, backgroundColor: '${brand.colors.secondary}', borderRadius: 999 }} />
        </div>

        <div
          style={{
            display: 'flex',
            fontSize: headlineSize,
            lineHeight: 1.15,
            fontWeight: 800,
            letterSpacing: -0.6,
            color: '#FFFFFF',
          }}
        >
          {headline}
        </div>

        <div
          style={{
            display: 'flex',
            fontSize: subheadlineSize,
            lineHeight: 1.45,
            color: 'rgba(255,255,255,0.78)',
            maxWidth: isWide ? width * 0.58 : width * 0.86,
          }}
        >
          {subheadline}
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            paddingLeft: isWide ? 14 : 18,
            paddingRight: isWide ? 14 : 18,
            paddingTop: isWide ? 8 : 10,
            paddingBottom: isWide ? 8 : 10,
            borderRadius: 8,
            backgroundColor: '${brand.colors.accent}',
            color: '${brand.colors.primary}',
            fontSize: ctaSize,
            fontWeight: 800,
            gap: 6,
          }}
        >
          <span>{ctaText}</span>
          <span style={{ fontSize: ctaSize }}>></span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
          <div style={{ display: 'flex', flexDirection: 'row', gap: 3 }}>
            <div style={{ display: 'flex', width: 6, height: 6, backgroundColor: '${brand.colors.accent}', borderRadius: 2 }} />
            <div style={{ display: 'flex', width: 6, height: 6, backgroundColor: '${brand.colors.accent}', borderRadius: 2 }} />
            <div style={{ display: 'flex', width: 6, height: 6, backgroundColor: '${brand.colors.accent}', borderRadius: 2 }} />
            <div style={{ display: 'flex', width: 6, height: 6, backgroundColor: '${brand.colors.secondary}', borderRadius: 2 }} />
          </div>
          <span style={{ fontSize: 9, color: 'rgba(255,255,255,0.45)', letterSpacing: 0.6, textTransform: 'uppercase' }}>
            Enterprise Ready
          </span>
        </div>
      </div>
    </div>
  );
}`;
}

function extractJsonArrayCandidate(raw: string): string {
  const cleaned = raw.replace(/```json?\n?/g, '').replace(/```/g, '').trim();
  const firstBracket = cleaned.indexOf('[');
  const lastBracket = cleaned.lastIndexOf(']');

  if (firstBracket >= 0 && lastBracket > firstBracket) {
    return cleaned.slice(firstBracket, lastBracket + 1);
  }

  return cleaned;
}

function normalizeVariants(rawVariants: unknown, variationCount: number): CopyVariant[] {
  if (!Array.isArray(rawVariants)) {
    throw new Error('Variant response was not an array');
  }

  return rawVariants.slice(0, variationCount).map((variant, index) => {
    const value = variant && typeof variant === 'object' ? variant as Record<string, unknown> : {};

    return {
      index,
      headline: String(value.headline || ''),
      subheadline: String(value.subheadline || ''),
      ctaText: String(value.ctaText || ''),
      rationale: value.rationale ? String(value.rationale) : undefined,
    };
  });
}

function normalizeCopyText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function getVariantFingerprint(variant: Pick<CopyVariant, 'headline' | 'subheadline' | 'ctaText'>): string {
  return [
    normalizeCopyText(variant.headline),
    normalizeCopyText(variant.subheadline),
    normalizeCopyText(variant.ctaText),
  ].join(' | ');
}

function summarizeVariant(variant: Pick<CopyVariant, 'headline' | 'ctaText'>): string {
  return `"${variant.headline}" / "${variant.ctaText}"`;
}

function assertVariantBatchQuality(
  variants: CopyVariant[],
  variationCount: number,
  blockedFingerprints: Set<string> = new Set(),
  blockedHeadlines: Set<string> = new Set()
): void {
  if (variants.length !== variationCount) {
    throw new Error(`Expected ${variationCount} variants but received ${variants.length}`);
  }

  const seenFingerprints = new Map<string, number>();
  const seenHeadlines = new Map<string, number>();
  const duplicates: string[] = [];
  const repeatedHeadlines: string[] = [];

  for (const variant of variants) {
    if (!variant.headline.trim() || !variant.subheadline.trim() || !variant.ctaText.trim()) {
      throw new Error('Every variant must include headline, subheadline, and ctaText');
    }

    const fingerprint = getVariantFingerprint(variant);
    const headlineKey = normalizeCopyText(variant.headline);

    if (blockedFingerprints.has(fingerprint)) {
      duplicates.push(`${summarizeVariant(variant)} matches an earlier variation`);
    }

    if (seenFingerprints.has(fingerprint)) {
      duplicates.push(`${summarizeVariant(variant)} duplicates variation ${seenFingerprints.get(fingerprint)}`);
    } else {
      seenFingerprints.set(fingerprint, variant.index);
    }

    if (headlineKey && blockedHeadlines.has(headlineKey)) {
      repeatedHeadlines.push(`"${variant.headline}" repeats an earlier headline direction`);
    } else if (headlineKey && seenHeadlines.has(headlineKey)) {
      repeatedHeadlines.push(`"${variant.headline}" repeats the same headline direction`);
    } else if (headlineKey) {
      seenHeadlines.set(headlineKey, variant.index);
    }
  }

  if (duplicates.length || repeatedHeadlines.length) {
    const issues = [...duplicates, ...repeatedHeadlines].slice(0, 8).join('; ');
    throw new Error(`Copy variations were not distinct enough: ${issues}`);
  }
}

function extractJsonObjectCandidate(raw: string): string {
  const cleaned = raw.replace(/```json?\n?/g, '').replace(/```/g, '').trim();
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');

  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return cleaned.slice(firstBrace, lastBrace + 1);
  }

  return cleaned;
}

function getDefaultCopyZones(
  copyPlacement: CreativeDirection['copyPlacement'],
  textAlign: CreativeDirection['textAlign'],
  contentSurface: CreativeDirection['contentSurface'],
  brandPlacement: CreativeDirection['brandPlacement'],
  ctaPlacement: CreativeDirection['ctaPlacement'],
  copyDensity: CreativeDirection['copyDensity']
): CreativeDirection['copyZones'] {
  const zones: CreativeDirection['copyZones'] = [];
  const side = copyPlacement.endsWith('right') ? 'right' : copyPlacement.endsWith('center') ? 'center' : 'left';
  const align = side === 'right' ? 'right' : textAlign === 'center' ? 'center' : 'left';
  const mainWidthRatio = side === 'center' ? 0.72 : 0.48;

  if (brandPlacement === 'corner') {
    zones.push({
      anchor: side === 'right' ? 'top-right' : 'top-left',
      items: ['brand'],
      widthRatio: 0.22,
      xOffset: 0,
      yOffset: 0,
      direction: 'row',
      justify: 'start',
      align,
      surface: 'none',
      density: 'tight',
    });
  }

  const mainItems: CreativeDirection['copyZones'][number]['items'] = [];
  if (brandPlacement === 'above-copy' || brandPlacement === 'inline-top') {
    mainItems.push('brand');
  }
  mainItems.push('headline', 'subheadline');

  zones.push({
    anchor: copyPlacement,
    items: mainItems,
    widthRatio: mainWidthRatio,
    xOffset: 0,
    yOffset: 0,
    direction: 'column',
    justify: 'start',
    align,
    surface: contentSurface,
    density: copyDensity,
  });

  if (ctaPlacement === 'inline-top') {
    zones.push({
      anchor: side === 'right' ? 'top-left' : 'top-right',
      items: ['cta'],
      widthRatio: 0.24,
      xOffset: 0,
      yOffset: 0,
      direction: 'row',
      justify: side === 'right' ? 'start' : 'end',
      align: side === 'right' ? 'left' : 'right',
      surface: 'none',
      density: 'tight',
    });
  } else if (ctaPlacement === 'inline-footer') {
    zones.push({
      anchor: side === 'right' ? 'bottom-left' : 'bottom-right',
      items: ['cta'],
      widthRatio: 0.24,
      xOffset: 0,
      yOffset: 0,
      direction: 'row',
      justify: side === 'right' ? 'start' : 'end',
      align: side === 'right' ? 'left' : 'right',
      surface: 'none',
      density: 'tight',
    });
  } else {
    zones.push({
      anchor: copyPlacement,
      items: ['cta'],
      widthRatio: 0.24,
      xOffset: 0,
      yOffset: 0.16,
      direction: 'row',
      justify: 'start',
      align,
      surface: 'none',
      density: 'tight',
    });
  }

  return zones;
}

function getDefaultCopyRows(
  brandPlacement: CreativeDirection['brandPlacement'],
  ctaPlacement: CreativeDirection['ctaPlacement']
): CreativeDirection['copyRows'] {
  const rows: CreativeDirection['copyRows'] = [];

  if (brandPlacement === 'inline-top' || ctaPlacement === 'inline-top') {
    const items: CreativeDirection['copyRows'][number]['items'] = [];
    if (brandPlacement === 'inline-top') items.push('brand');
    if (ctaPlacement === 'inline-top') items.push('cta');
    if (items.length > 0) {
      rows.push({
        items,
        align: items.length > 1 ? 'space-between' : 'start',
      });
    }
  } else if (brandPlacement === 'above-copy') {
    rows.push({ items: ['brand'], align: 'start' });
  }

  rows.push({ items: ['headline'], align: 'start' });

  if (ctaPlacement === 'inline-footer') {
    rows.push({ items: ['subheadline', 'cta'], align: 'space-between' });
  } else {
    rows.push({ items: ['subheadline'], align: 'start' });
    rows.push({ items: ['cta'], align: 'start' });
  }

  return rows;
}

function normalizeCopyZones(
  rawZones: unknown,
  copyPlacement: CreativeDirection['copyPlacement'],
  textAlign: CreativeDirection['textAlign'],
  contentSurface: CreativeDirection['contentSurface'],
  brandPlacement: CreativeDirection['brandPlacement'],
  ctaPlacement: CreativeDirection['ctaPlacement'],
  copyDensity: CreativeDirection['copyDensity']
): CreativeDirection['copyZones'] {
  const allowedItems = new Set(['brand', 'accent', 'headline', 'subheadline', 'cta']);
  const allowedAnchors = new Set([
    'top-left', 'top-center', 'top-right',
    'middle-left', 'middle-center', 'middle-right',
    'bottom-left', 'bottom-center', 'bottom-right',
  ]);
  const allowedDirections = new Set(['row', 'column']);
  const allowedJustify = new Set(['start', 'center', 'end', 'space-between']);
  const allowedAlign = new Set(['left', 'center', 'right']);
  const allowedSurface = new Set(['none', 'gradient', 'glass', 'solid']);
  const allowedDensity = new Set(['tight', 'balanced', 'open']);
  const zones: CreativeDirection['copyZones'] = [];
  const seenItems = new Set<string>();

  if (!Array.isArray(rawZones)) {
    return getDefaultCopyZones(copyPlacement, textAlign, contentSurface, brandPlacement, ctaPlacement, copyDensity);
  }

  for (const rawZone of rawZones.slice(0, 6)) {
    if (!rawZone || typeof rawZone !== 'object') continue;
    const zone = rawZone as Record<string, unknown>;
    const items = Array.isArray(zone.items)
      ? zone.items
          .map(item => String(item))
          .filter(item => allowedItems.has(item))
          .filter(item => {
            if (seenItems.has(item)) return false;
            seenItems.add(item);
            return true;
          }) as CreativeDirection['copyZones'][number]['items']
      : [];

    if (items.length === 0) continue;

    const anchor = String(zone.anchor || copyPlacement);
    const widthRatioRaw = Number(zone.widthRatio);
    const xOffsetRaw = Number(zone.xOffset);
    const yOffsetRaw = Number(zone.yOffset);
    const direction = String(zone.direction || 'column');
    const justify = String(zone.justify || (items.length > 1 ? 'start' : 'start'));
    const align = String(zone.align || textAlign);
    const surface = String(zone.surface || contentSurface);
    const density = String(zone.density || copyDensity);

    zones.push({
      anchor: allowedAnchors.has(anchor) ? anchor as CreativeDirection['copyZones'][number]['anchor'] : copyPlacement,
      items,
      widthRatio: Number.isFinite(widthRatioRaw) ? Math.min(1, Math.max(0.18, widthRatioRaw)) : 0.4,
      xOffset: Number.isFinite(xOffsetRaw) ? Math.min(0.35, Math.max(-0.35, xOffsetRaw)) : 0,
      yOffset: Number.isFinite(yOffsetRaw) ? Math.min(0.35, Math.max(-0.35, yOffsetRaw)) : 0,
      direction: allowedDirections.has(direction) ? direction as CreativeDirection['copyZones'][number]['direction'] : 'column',
      justify: allowedJustify.has(justify) ? justify as CreativeDirection['copyZones'][number]['justify'] : 'start',
      align: allowedAlign.has(align) ? align as CreativeDirection['copyZones'][number]['align'] : (textAlign === 'center' ? 'center' : 'left'),
      surface: allowedSurface.has(surface) ? surface as CreativeDirection['copyZones'][number]['surface'] : contentSurface,
      density: allowedDensity.has(density) ? density as CreativeDirection['copyZones'][number]['density'] : copyDensity,
    });
  }

  if (!zones.length) {
    return getDefaultCopyZones(copyPlacement, textAlign, contentSurface, brandPlacement, ctaPlacement, copyDensity);
  }

  const fallbackZones = getDefaultCopyZones(copyPlacement, textAlign, contentSurface, brandPlacement, ctaPlacement, copyDensity);
  for (const fallbackZone of fallbackZones) {
    const missingItems = fallbackZone.items.filter(item => !seenItems.has(item));
    if (!missingItems.length) continue;
    for (const item of missingItems) {
      seenItems.add(item);
    }
    zones.push({
      ...fallbackZone,
      items: missingItems,
    });
  }

  return zones.slice(0, 6);
}

function normalizeCopyRows(
  rawRows: unknown,
  brandPlacement: CreativeDirection['brandPlacement'],
  ctaPlacement: CreativeDirection['ctaPlacement']
): CreativeDirection['copyRows'] {
  const allowedItems = new Set(['brand', 'accent', 'headline', 'subheadline', 'cta']);
  const allowedAlign = new Set(['start', 'center', 'end', 'space-between']);
  const rows: CreativeDirection['copyRows'] = [];
  const seenItems = new Set<string>();

  if (!Array.isArray(rawRows)) {
    return getDefaultCopyRows(brandPlacement, ctaPlacement);
  }

  for (const row of rawRows.slice(0, 4)) {
    if (!row || typeof row !== 'object') continue;
    const value = row as Record<string, unknown>;
    const items = Array.isArray(value.items)
      ? value.items
          .map(item => String(item))
          .filter(item => allowedItems.has(item))
          .filter(item => !(item === 'brand' && brandPlacement === 'corner'))
          .filter(item => {
            if (seenItems.has(item)) return false;
            seenItems.add(item);
            return true;
          }) as CreativeDirection['copyRows'][number]['items']
      : [];

    if (items.length === 0) continue;

    const align = String(value.align || '');
    rows.push({
      items,
      align: allowedAlign.has(align)
        ? align as CreativeDirection['copyRows'][number]['align']
        : items.length > 1
          ? 'space-between'
          : 'start',
    });
  }

  if (!seenItems.has('headline')) {
    rows.push({ items: ['headline'], align: 'start' });
    seenItems.add('headline');
  }

  if (!seenItems.has('subheadline')) {
    rows.push({ items: ['subheadline'], align: 'start' });
    seenItems.add('subheadline');
  }

  if (!seenItems.has('cta')) {
    rows.push({ items: ['cta'], align: 'start' });
    seenItems.add('cta');
  }

  if (brandPlacement !== 'corner' && brandPlacement !== 'inline-top' && brandPlacement === 'above-copy' && !seenItems.has('brand')) {
    rows.unshift({ items: ['brand'], align: 'start' });
  }

  return rows.slice(0, 4);
}

function normalizeCreativeDirection(raw: unknown): CreativeDirection {
  const value = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {};
  const copyPlacement = String(value.copyPlacement || 'bottom-left');
  const textAlign = String(value.textAlign || 'left');
  const contentSurface = String(value.contentSurface || 'gradient');
  const brandPlacement = String(value.brandPlacement || 'above-copy');
  const ctaPlacement = String(value.ctaPlacement || 'below-copy');
  const copyDensity = String(value.copyDensity || 'balanced');
  const ctaStyle = String(value.ctaStyle || 'button');
  const supportedPlacements = new Set([
    'top-left', 'top-center', 'top-right',
    'middle-left', 'middle-center', 'middle-right',
    'bottom-left', 'bottom-center', 'bottom-right',
  ]);
  const supportedTextAlign = new Set(['left', 'center']);
  const supportedSurfaces = new Set(['none', 'gradient', 'glass', 'solid']);
  const supportedBrandPlacements = new Set(['corner', 'above-copy', 'inline-top']);
  const supportedCtaPlacements = new Set(['below-copy', 'inline-footer', 'inline-top']);
  const supportedCopyDensity = new Set(['tight', 'balanced', 'open']);
  const supportedCtaStyles = new Set(['button', 'pill', 'link']);
  const normalizedCopyPlacement = supportedPlacements.has(copyPlacement) ? copyPlacement as CreativeDirection['copyPlacement'] : 'bottom-left';
  const normalizedTextAlign = supportedTextAlign.has(textAlign) ? textAlign as CreativeDirection['textAlign'] : 'left';
  const normalizedContentSurface = supportedSurfaces.has(contentSurface) ? contentSurface as CreativeDirection['contentSurface'] : 'gradient';
  const normalizedBrandPlacement = supportedBrandPlacements.has(brandPlacement) ? brandPlacement as CreativeDirection['brandPlacement'] : 'above-copy';
  const normalizedCtaPlacement = supportedCtaPlacements.has(ctaPlacement) ? ctaPlacement as CreativeDirection['ctaPlacement'] : 'below-copy';
  const normalizedCopyDensity = supportedCopyDensity.has(copyDensity) ? copyDensity as CreativeDirection['copyDensity'] : 'balanced';
  const normalizedCopyZones = normalizeCopyZones(
    value.copyZones,
    normalizedCopyPlacement,
    normalizedTextAlign,
    normalizedContentSurface,
    normalizedBrandPlacement,
    normalizedCtaPlacement,
    normalizedCopyDensity
  );

  return {
    summary: String(value.summary || ''),
    copyMode: String(value.copyMode || 'benefit-led'),
    primaryMessage: String(value.primaryMessage || ''),
    visualDirection: String(value.visualDirection || ''),
    copyZones: normalizedCopyZones,
    copyPlacement: normalizedCopyPlacement,
    textAlign: normalizedTextAlign,
    contentSurface: normalizedContentSurface,
    brandPlacement: normalizedBrandPlacement,
    ctaPlacement: normalizedCtaPlacement,
    copyDensity: normalizedCopyDensity,
    ctaStyle: supportedCtaStyles.has(ctaStyle) ? ctaStyle as CreativeDirection['ctaStyle'] : 'button',
    copyRows: normalizedCopyZones.length ? [] : normalizeCopyRows(value.copyRows, normalizedBrandPlacement, normalizedCtaPlacement),
    ctaStrategy: String(value.ctaStrategy || ''),
    mustInclude: Array.isArray(value.mustInclude) ? value.mustInclude.map(item => String(item)).filter(Boolean) : [],
    avoid: Array.isArray(value.avoid) ? value.avoid.map(item => String(item)).filter(Boolean) : [],
  };
}

function getCopyConstraintProfile(adSizes: AdSize[]) {
  const hasUltraCompact = adSizes.some(size =>
    size.height <= 100 || size.width <= 200 || size.width / size.height > 4.5 || size.height / size.width > 3.2
  );
  const hasCompact = adSizes.some(size =>
    size.height <= 160 || size.width <= 320 || size.width / size.height > 2.4 || size.height / size.width > 1.8
  );

  if (hasUltraCompact) {
    return {
      profile: 'ultra-compact',
      headlineMaxWords: 7,
      headlineMaxChars: 38,
      subheadlineMaxWords: 10,
      subheadlineMaxChars: 58,
      ctaMaxWords: 3,
    };
  }

  if (hasCompact) {
    return {
      profile: 'compact',
      headlineMaxWords: 9,
      headlineMaxChars: 52,
      subheadlineMaxWords: 14,
      subheadlineMaxChars: 82,
      ctaMaxWords: 3,
    };
  }

  return {
    profile: 'standard',
    headlineMaxWords: 12,
    headlineMaxChars: 72,
    subheadlineMaxWords: 18,
    subheadlineMaxChars: 110,
    ctaMaxWords: 4,
  };
}

async function repairVariantsJson(raw: string, variationCount: number, errorMessage: string): Promise<string> {
  const response = await callClaude({
    system: 'You repair malformed JSON. Return only valid JSON with no markdown fences, commentary, or omitted entries.',
    messages: [{
      role: 'user',
      content: `The following JSON array is malformed. Repair it into valid JSON.

Requirements:
- Return a JSON array with exactly ${variationCount} objects if enough entries are present.
- Preserve the original wording as much as possible.
- Every object must include: index, headline, subheadline, ctaText.
- rationale is optional.
- Return ONLY valid JSON.

Parse error:
${errorMessage}

Malformed JSON:
${raw}`,
    }],
    maxTokens: 8192,
  });

  return response.content[0].type === 'text' ? response.content[0].text : '';
}

// Caches for brand assets to avoid repeated file system reads
const brandDocsCache = new Map<string, string>();
const brandLogoCache = new Map<string, string | null>();

// Load all docs from a brand's docs/ folder (cached)
async function loadBrandDocs(brandSlug: string): Promise<string> {
  const cached = brandDocsCache.get(brandSlug);
  if (cached !== undefined) return cached;

  const docsDir = path.resolve(process.cwd(), 'data', 'brands', brandSlug, 'docs');

  if (!fs.existsSync(docsDir)) {
    brandDocsCache.set(brandSlug, '');
    return '';
  }

  const files = await fs.promises.readdir(docsDir);
  const docs: string[] = [];

  for (const file of files) {
    const filePath = path.join(docsDir, file);
    if (file.endsWith('.md')) {
      const content = await fs.promises.readFile(filePath, 'utf-8');
      docs.push(`--- ${file} ---\n${content}`);
    } else if (file.endsWith('.pdf')) {
      try {
        const pdfParse = (await import('pdf-parse')).default;
        const buffer = await fs.promises.readFile(filePath);
        const parsed = await pdfParse(buffer);
        docs.push(`--- ${file} ---\n${parsed.text}`);
      } catch (err) {
        console.warn(`Failed to parse PDF ${file}:`, err);
      }
    }
  }

  const result = docs.join('\n\n');
  brandDocsCache.set(brandSlug, result);
  return result;
}

// Load brand logo as base64 (cached)
async function loadBrandLogo(brand: BrandProfile): Promise<string | null> {
  const cacheKey = brand.slug;
  const cached = brandLogoCache.get(cacheKey);
  if (cached !== undefined) return cached;

  if (!brand.logoPath) {
    brandLogoCache.set(cacheKey, null);
    return null;
  }

  const logoPath = path.resolve(process.cwd(), 'data', 'brands', brand.slug, brand.logoPath);
  if (!fs.existsSync(logoPath)) {
    brandLogoCache.set(cacheKey, null);
    return null;
  }

  const buffer = await fs.promises.readFile(logoPath);
  const ext = path.extname(logoPath).toLowerCase();
  const mimeType = ext === '.png' ? 'image/png' : ext === '.svg' ? 'image/svg+xml' : 'image/jpeg';
  const result = `data:${mimeType};base64,${buffer.toString('base64')}`;
  brandLogoCache.set(cacheKey, result);
  return result;
}

export async function extractCreativeDirection(opts: {
  brand: BrandProfile;
  description: string;
  referenceImageBase64?: string;
  referenceImageMediaType?: string;
}): Promise<CreativeDirection> {
  const { brand, description, referenceImageBase64, referenceImageMediaType } = opts;
  const docsText = await loadBrandDocs(brand.slug);
  const content: Anthropic.MessageCreateParams['messages'][0]['content'] = [];

  if (referenceImageBase64 && referenceImageMediaType) {
    content.push({
      type: 'image',
      source: {
        type: 'base64',
        media_type: referenceImageMediaType as any,
        data: referenceImageBase64,
      },
    });
  }

  content.push({
    type: 'text',
    text: `Analyze this base creative direction for ${brand.name} and convert it into a compact JSON brief.

The user's description is the source of truth.
Do not invent a new campaign, offer, or copy angle.
Preserve the requested copy discipline. For example: if the brief implies product-feature copy, do not convert it into vague brand-awareness copy.

BRAND DESCRIPTION: ${brand.description}
BRAND TONE: ${brand.tone}
BASE CREATIVE DIRECTION:
${description || 'No explicit direction provided.'}

${docsText ? `BUSINESS CONTEXT DOCUMENTS:\n${docsText}` : ''}

${referenceImageBase64 ? 'A reference image is provided above. Use it to infer layout and visual cues only if it supports the written brief.' : ''}

Return one JSON object with exactly these fields:
{
  "summary": "One-sentence restatement of the brief",
  "copyMode": "Short label for the copy type such as feature-led, benefit-led, offer-led, proof-led, announcement, event, educational, or social-proof",
  "primaryMessage": "The core message that must stay consistent across variations",
  "visualDirection": "Short description of the intended visual treatment",
  "copyZones": [
    {
      "anchor": "One of: top-left, top-center, top-right, middle-left, middle-center, middle-right, bottom-left, bottom-center, bottom-right",
      "items": ["brand", "headline", "subheadline", "cta", "accent"],
      "widthRatio": 0.45,
      "xOffset": 0,
      "yOffset": 0,
      "direction": "One of: row, column",
      "justify": "One of: start, center, end, space-between",
      "align": "One of: left, center, right",
      "surface": "One of: none, gradient, glass, solid",
      "density": "One of: tight, balanced, open"
    }
  ],
  "copyPlacement": "One of: top-left, top-center, top-right, middle-left, middle-center, middle-right, bottom-left, bottom-center, bottom-right",
  "textAlign": "One of: left, center",
  "contentSurface": "One of: none, gradient, glass, solid",
  "brandPlacement": "One of: corner, above-copy, inline-top",
  "ctaPlacement": "One of: below-copy, inline-footer, inline-top",
  "copyDensity": "One of: tight, balanced, open",
  "ctaStyle": "One of: button, pill, link",
  "ctaStrategy": "Short description of the CTA style that matches the brief",
  "mustInclude": ["short required element"],
  "avoid": ["short thing to avoid"]
}

Guidance:
- copyZones are the source of truth for overlay composition
- Use multiple zones whenever the brief/reference distributes copy across the canvas
- Do not collapse everything into one stacked block unless the brief explicitly calls for one copy block
- Use copyZones to reflect split-screen headlines, footer bars, corner logos, offset CTAs, or other distributed compositions
- Each item should appear at most once across all zones
- Use up to 6 zones
- copyPlacement should describe the dominant copy area only as a broad fallback hint
- contentSurface should describe how much visual separation the text needs from the image
- brandPlacement and ctaPlacement should support the reference creative, not force a generic ad template
- If the logo should live separately in a corner, set brandPlacement to corner and place brand in its own zone
- If the CTA behaves like a text link or understated control, reflect that with ctaStyle and a light-touch zone placement
- Prefer preserving the reference composition over inventing a clean white panel

Return ONLY valid JSON.`,
  });

  const response = await callClaude({
    system: 'You extract structured creative direction from ad briefs. Always return valid JSON only.',
    messages: [{ role: 'user', content }],
    maxTokens: 2048,
  });

  const text = response.content[0].type === 'text' ? response.content[0].text : '';
  return normalizeCreativeDirection(JSON.parse(extractJsonObjectCandidate(text)));
}

async function requestVariantBatch(opts: {
  brand: BrandProfile;
  description: string;
  creativeDirection: CreativeDirection;
  referenceImageBase64?: string;
  referenceImageMediaType?: string;
  variationCount: number;
  adSizes: AdSize[];
  indexOffset: number;
  blockedFingerprints?: Set<string>;
  blockedHeadlines?: Set<string>;
}): Promise<CopyVariant[]> {
  const {
    brand,
    description,
    creativeDirection,
    referenceImageBase64,
    referenceImageMediaType,
    variationCount,
    adSizes,
    indexOffset,
    blockedFingerprints = new Set(),
    blockedHeadlines = new Set(),
  } = opts;

  const docsText = await loadBrandDocs(brand.slug);
  const logoBase64 = await loadBrandLogo(brand);
  const sizeList = adSizes.map(s => `${s.width}x${s.height} (${s.name})`).join(', ');
  const copyProfile = getCopyConstraintProfile(adSizes);

  const buildRequestContent = (additionalRules = ''): Anthropic.MessageCreateParams['messages'][0]['content'] => {
    const content: Anthropic.MessageCreateParams['messages'][0]['content'] = [];

    if (referenceImageBase64 && referenceImageMediaType) {
      content.push({
        type: 'image',
        source: {
          type: 'base64',
          media_type: referenceImageMediaType as any,
          data: referenceImageBase64,
        },
      });
    }

    content.push({
      type: 'text',
      text: `Generate ${variationCount} copy variations for a single ad template.

BRAND: ${brand.name}
BRAND DESCRIPTION: ${brand.description}
BRAND TONE: ${brand.tone}
CREATIVE DIRECTION SUMMARY: ${creativeDirection.summary}
COPY MODE: ${creativeDirection.copyMode}
PRIMARY MESSAGE TO PRESERVE: ${creativeDirection.primaryMessage}
VISUAL DIRECTION TO RESPECT: ${creativeDirection.visualDirection}
CTA STRATEGY: ${creativeDirection.ctaStrategy}
MUST INCLUDE: ${creativeDirection.mustInclude.join(', ') || 'None specified'}
AVOID: ${creativeDirection.avoid.join(', ') || 'None specified'}
BRAND COLORS:
  Primary: ${brand.colors.primary}
  Secondary: ${brand.colors.secondary}
  Accent: ${brand.colors.accent}
  Background: ${brand.colors.background}
  Text: ${brand.colors.text}
PREFERRED CTAs: ${brand.callsToAction.join(', ')}
${logoBase64 ? `LOGO: Available as base64 data URI (will be provided to component generator)` : 'LOGO: Not available'}

TARGET AD SIZES: ${sizeList}

AD CREATIVE DESCRIPTION:
${description}

${docsText ? `BUSINESS CONTEXT DOCUMENTS:\n${docsText}` : ''}

${referenceImageBase64 ? 'A reference image has been provided above. Use it as inspiration for the visual style and layout direction.' : ''}

The goal is NOT to invent new layouts. All outputs will reuse one shared React ad template based on the same reference creative and layout direction.
Generate copy variations that keep the same offer, same copy mode, and same primary message, but make small, meaningful changes to:
- headline phrasing
- subheadline phrasing
- CTA wording
- emphasis angle

Because one set of copy must work across all selected sizes, follow the tightest copy budget for this batch.
COPY SIZE PROFILE: ${copyProfile.profile}

Keep every field concise:
- headline: max ${copyProfile.headlineMaxWords} words and max ${copyProfile.headlineMaxChars} characters
- subheadline: max ${copyProfile.subheadlineMaxWords} words and max ${copyProfile.subheadlineMaxChars} characters
- ctaText: max ${copyProfile.ctaMaxWords} words
- rationale: max 10 words

Hard rules:
- Do not switch the copy into a different type of ad than requested
- Do not invent discounts, pricing, deadlines, or claims unless the brief explicitly asks for them
- Do not turn a feature/proof brief into vague lifestyle copy
- If the brief is specific, stay specific
- Every variation must be materially distinct from the others
- Do not repeat the same headline with minor punctuation or formatting changes

${additionalRules ? `ADDITIONAL OUTPUT RULES:\n${additionalRules}\n` : ''}

Return a JSON array with exactly ${variationCount} objects. Each object must have these fields:
{
  "index": number (0-based within this batch),
  "headline": "Primary headline text",
  "subheadline": "Supporting text or description",
  "ctaText": "Call-to-action button text",
  "rationale": "Short note about what changed"
}

Return ONLY the JSON array. No markdown fences. No explanation.`,
    });

    return content;
  };

  let lastError = 'Unknown concept generation error';
  let lastRaw = '';

  for (let attempt = 0; attempt < 3; attempt++) {
    const retryRules = [
      attempt === 0 ? '' : 'Every variation must be materially distinct. Do not reuse the same headline structure, opening words, or CTA phrasing across outputs.',
      attempt > 0 && blockedFingerprints.size
        ? `Avoid repeating any of these prior copy combinations:\n${Array.from(blockedFingerprints).slice(0, 20).join('\n')}`
        : '',
      attempt > 0 && blockedHeadlines.size
        ? `Avoid repeating any of these prior headline directions:\n${Array.from(blockedHeadlines).slice(0, 20).join('\n')}`
        : '',
      attempt > 1
        ? 'If the reference creative contains words, do not echo them verbatim unless they are explicitly required by the written brief.'
        : '',
    ].filter(Boolean).join('\n\n');

    const response = await callClaude({
      system: 'You are an expert ad copywriter creating tight copy variations for the same ad layout. Always return valid JSON.',
      messages: [{
        role: 'user',
        content: buildRequestContent(
          [
            attempt === 0
              ? ''
              : 'Return extra-compact valid JSON only. Escape any quotes inside strings. Do not include prose before or after the array.',
            retryRules,
          ].filter(Boolean).join('\n\n')
        ),
      }],
      maxTokens: 8192,
    });

    const text = response.content[0].type === 'text' ? response.content[0].text : '';
    const candidate = extractJsonArrayCandidate(text);
    lastRaw = candidate;

    try {
      const variants = normalizeVariants(JSON.parse(candidate), variationCount).map((variant, index) => ({
        ...variant,
        index: indexOffset + index,
      }));
      assertVariantBatchQuality(variants, variationCount, blockedFingerprints, blockedHeadlines);
      return variants;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      lastError = errorMessage;

      try {
        const repaired = await repairVariantsJson(candidate, variationCount, errorMessage);
        const variants = normalizeVariants(JSON.parse(extractJsonArrayCandidate(repaired)), variationCount).map((variant, index) => ({
          ...variant,
          index: indexOffset + index,
        }));
        assertVariantBatchQuality(variants, variationCount, blockedFingerprints, blockedHeadlines);
        return variants;
      } catch (repairErr) {
        lastError = `${errorMessage}; repair failed: ${repairErr instanceof Error ? repairErr.message : String(repairErr)}`;
      }
    }
  }

  throw new Error(`Failed to parse variants JSON: ${lastError}\nRaw: ${lastRaw.slice(0, 500)}`);
}

export async function generateCanonicalCopyVariant(opts: {
  brand: BrandProfile;
  description: string;
  creativeDirection: CreativeDirection;
  referenceImageBase64?: string;
  referenceImageMediaType?: string;
  adSizes: AdSize[];
}): Promise<CopyVariant> {
  const {
    brand,
    description,
    creativeDirection,
    referenceImageBase64,
    referenceImageMediaType,
    adSizes,
  } = opts;

  const docsText = await loadBrandDocs(brand.slug);
  const copyProfile = getCopyConstraintProfile(adSizes);
  const sizeList = adSizes.map(s => `${s.width}x${s.height} (${s.name})`).join(', ');
  const content: Anthropic.MessageCreateParams['messages'][0]['content'] = [];

  if (referenceImageBase64 && referenceImageMediaType) {
    content.push({
      type: 'image',
      source: {
        type: 'base64',
        media_type: referenceImageMediaType as any,
        data: referenceImageBase64,
      },
    });
  }

  content.push({
    type: 'text',
    text: `Create one canonical copy set for a generated ad. You are an editor, not a brainstormer.

BRAND: ${brand.name}
BRAND DESCRIPTION: ${brand.description}
BRAND TONE: ${brand.tone}
CREATIVE DIRECTION SUMMARY: ${creativeDirection.summary}
COPY MODE: ${creativeDirection.copyMode}
PRIMARY MESSAGE TO PRESERVE: ${creativeDirection.primaryMessage}
VISUAL DIRECTION TO RESPECT: ${creativeDirection.visualDirection}
CTA STRATEGY: ${creativeDirection.ctaStrategy}
MUST INCLUDE: ${creativeDirection.mustInclude.join(', ') || 'None specified'}
AVOID: ${creativeDirection.avoid.join(', ') || 'None specified'}
TARGET AD SIZES: ${sizeList}

USER BRIEF:
${description || 'No explicit direction provided.'}

${docsText ? `BUSINESS CONTEXT DOCUMENTS:\n${docsText}` : ''}

${referenceImageBase64 ? 'A reference image is provided above. Use it for composition/tone only, not for copying any visible text.' : ''}

Your job:
- Produce one strong copy set that preserves the written brief
- If the brief already implies specific wording, preserve it as closely as possible
- Do not invent alternate angles, campaigns, taglines, or fluffy marketing language
- Do not create multiple options
- This copy will be reused across multiple visual concepts, so keep it stable and brand-true

Copy limits:
- headline: max ${copyProfile.headlineMaxWords} words and max ${copyProfile.headlineMaxChars} characters
- subheadline: max ${copyProfile.subheadlineMaxWords} words and max ${copyProfile.subheadlineMaxChars} characters
- ctaText: max ${copyProfile.ctaMaxWords} words

Return one JSON object with exactly these fields:
{
  "headline": "Primary headline text",
  "subheadline": "Supporting text",
  "ctaText": "Call-to-action text",
  "rationale": "Short note on why this preserves the brief"
}

Return ONLY valid JSON.`,
  });

  const response = await callClaude({
    system: 'You create one concise, brief-faithful ad copy set. Return valid JSON only.',
    messages: [{ role: 'user', content }],
    maxTokens: 2048,
  });

  const text = response.content[0].type === 'text' ? response.content[0].text : '';
  const candidate = JSON.parse(extractJsonObjectCandidate(text)) as Record<string, unknown>;
  const variant: CopyVariant = {
    index: 0,
    headline: String(candidate.headline || ''),
    subheadline: String(candidate.subheadline || ''),
    ctaText: String(candidate.ctaText || ''),
    rationale: candidate.rationale ? String(candidate.rationale) : undefined,
  };

  assertVariantBatchQuality([variant], 1);
  return variant;
}

export async function generateCopyVariants(opts: {
  brand: BrandProfile;
  description: string;
  creativeDirection: CreativeDirection;
  referenceImageBase64?: string;
  referenceImageMediaType?: string;
  variationCount: number;
  adSizes: AdSize[];
}): Promise<CopyVariant[]> {
  const variants: CopyVariant[] = [];
  const batchSize = 25;
  const seenFingerprints = new Set<string>();
  const seenHeadlines = new Set<string>();

  for (let indexOffset = 0; indexOffset < opts.variationCount; indexOffset += batchSize) {
    const batchCount = Math.min(batchSize, opts.variationCount - indexOffset);
    const batch = await requestVariantBatch({
      ...opts,
      variationCount: batchCount,
      indexOffset,
      blockedFingerprints: seenFingerprints,
      blockedHeadlines: seenHeadlines,
    });

    for (const variant of batch) {
      seenFingerprints.add(getVariantFingerprint(variant));
      seenHeadlines.add(normalizeCopyText(variant.headline));
    }

    variants.push(...batch);
  }

  assertVariantBatchQuality(variants, opts.variationCount);
  return variants;
}

export async function generateTemplateCode(opts: {
  brand: BrandProfile;
  description: string;
  adSizes: AdSize[];
  logoBase64?: string | null;
  referenceImageBase64?: string;
  referenceImageMediaType?: string;
}): Promise<string> {
  const {
    brand,
    description,
    adSizes,
    logoBase64,
    referenceImageBase64,
    referenceImageMediaType,
  } = opts;

  const system = `You are an ad creative code generator. You produce React JSX component code that will be rendered to a PNG image using Satori.

${getSatoriConstraintsPrompt()}

FONTS AVAILABLE: ${brand.fonts.join(', ')}

BRAND COLORS:
  Primary: ${brand.colors.primary}
  Secondary: ${brand.colors.secondary}
  Accent: ${brand.colors.accent}
  Background: ${brand.colors.background}
  Text: ${brand.colors.text}

${logoBase64 ? `BRAND LOGO (use as img src): ${logoBase64}` : 'No logo available.'}

OUTPUT TEMPLATE:
export default function Ad({
  width,
  height,
  headline,
  subheadline,
  ctaText,
}: {
  width: number;
  height: number;
  headline: string;
  subheadline: string;
  ctaText: string;
}) {
  return (
    <div style={{
      display: 'flex',
      width: width,
      height: height,
      // ... your layout
    }}>
      {/* Ad content here */}
    </div>
  );
}

Return ONLY the code. No markdown fences. No explanation.`;

  const sizeList = adSizes.map(s => `${s.width}x${s.height} (${s.name})`).join(', ');
  const content: Anthropic.MessageCreateParams['messages'][0]['content'] = [];

  if (referenceImageBase64 && referenceImageMediaType) {
    content.push({
      type: 'image',
      source: {
        type: 'base64',
        media_type: referenceImageMediaType as any,
        data: referenceImageBase64,
      },
    });
  }

  content.push({
    type: 'text',
    text: `Create one reusable ad template component for these sizes: ${sizeList}

BRAND: ${brand.name}
DESCRIPTION: ${description}
TONE: ${brand.tone}
COLORS:
- Primary: ${brand.colors.primary}
- Secondary: ${brand.colors.secondary}
- Accent: ${brand.colors.accent}
- Background: ${brand.colors.background}
- Text: ${brand.colors.text}

This is a single base creative concept. Do not hardcode copy.
The component must use these props directly in the layout:
- headline
- subheadline
- ctaText

Design goals:
- closely follow the visual feel of the provided reference creative when present
- create one strong, brand-aligned layout that can hold many copy variations
- make the layout responsive across the requested sizes using width and height
- keep the headline, subheadline, and CTA areas stable so only the copy changes between renders
- keep the code concise and avoid unnecessary comments or repeated decorative elements

Return the complete component following all Satori constraints exactly.`,
  });

  const response = await callClaude({
    system,
    messages: [{ role: 'user', content }],
    maxTokens: 8192,
  });

  const text = response.content[0].type === 'text' ? response.content[0].text : '';
  // Strip any markdown fences if Claude adds them
  return text.replace(/```tsx?\n?/g, '').replace(/```/g, '').trim();
}

export async function retryGenerateTemplateCode(opts: {
  brand: BrandProfile;
  description: string;
  adSizes: AdSize[];
  previousCode: string;
  error: string;
  logoBase64?: string | null;
  referenceImageBase64?: string;
  referenceImageMediaType?: string;
}): Promise<string> {
  const {
    brand,
    description,
    adSizes,
    previousCode,
    error,
    logoBase64,
    referenceImageBase64,
    referenceImageMediaType,
  } = opts;

  const system = `You are an ad creative code generator. You produce React JSX component code that will be rendered to a PNG image using Satori.

${getSatoriConstraintsPrompt()}

FONTS AVAILABLE: ${brand.fonts.join(', ')}

BRAND COLORS:
  Primary: ${brand.colors.primary}
  Secondary: ${brand.colors.secondary}
  Accent: ${brand.colors.accent}
  Background: ${brand.colors.background}
  Text: ${brand.colors.text}

${logoBase64 ? `BRAND LOGO (use as img src): ${logoBase64}` : 'No logo available.'}

Return ONLY the code. No markdown fences. No explanation.`;

  const sizeList = adSizes.map(s => `${s.width}x${s.height} (${s.name})`).join(', ');
  const content: Anthropic.MessageCreateParams['messages'][0]['content'] = [];

  if (referenceImageBase64 && referenceImageMediaType) {
    content.push({
      type: 'image',
      source: {
        type: 'base64',
        media_type: referenceImageMediaType as any,
        data: referenceImageBase64,
      },
    });
  }

  content.push({
    type: 'text',
    text: `The reusable ad template code failed.

TARGET SIZES: ${sizeList}
DESCRIPTION: ${description}
ERROR: ${error}

The component must keep this prop-driven API:
- width
- height
- headline
- subheadline
- ctaText

PREVIOUS CODE:
${previousCode}

Regenerate the component, fixing the issue while keeping the design as a single reusable template for many copy variations.`,
  });

  const response = await callClaude({
    system,
    messages: [{ role: 'user', content }],
    maxTokens: 8192,
  });

  const text = response.content[0].type === 'text' ? response.content[0].text : '';
  return text.replace(/```tsx?\n?/g, '').replace(/```/g, '').trim();
}

// Core Claude API call with retry logic
async function callClaude(opts: {
  system: string;
  messages: Anthropic.MessageCreateParams['messages'];
  maxTokens: number;
  retries?: number;
}): Promise<Anthropic.Message> {
  const { system, messages, maxTokens, retries = 3 } = opts;

  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      return await anthropic.messages.create({
        model: MODEL,
        max_tokens: maxTokens,
        system,
        messages,
      });
    } catch (err: any) {
      if (err?.status === 429 && attempt < retries - 1) {
        const retryAfter = parseInt(err?.headers?.['retry-after'] || '0', 10) || Math.pow(2, attempt + 1);
        console.warn(`Rate limited, retrying in ${retryAfter}s (attempt ${attempt + 1}/${retries})`);
        await new Promise(r => setTimeout(r, retryAfter * 1000));
        continue;
      }
      throw err;
    }
  }

  throw new Error('Max retries exceeded');
}
