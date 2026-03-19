import type {
  AspectFamily,
  BrandProfile,
  ContentSurface,
  CopyVariant,
  CreativeIntent,
  SceneComponent,
  SceneGenerativeZone,
  SceneSpec,
  SceneStatBlock,
  TemplateFamilyDefinition,
  TemplateVariantDefinition,
  TemplateVariantLayout,
  VariationBudget,
} from '../../shared/types';

function normalizeHex(hex: string, fallback: string): string {
  return /^#[0-9a-f]{3,6}$/i.test(hex.trim()) ? hex.trim() : fallback;
}

function extractStatBlocks(description: string, intent: CreativeIntent): SceneStatBlock[] {
  const matches = Array.from(description.matchAll(/\b(\d+(?:\.\d+)?%?|\d+x)\s+([A-Za-z][A-Za-z\s]{1,18})/g));
  const fromDescription = matches.slice(0, 2).map(match => ({
    value: match[1],
    label: match[2].trim().replace(/\s+/g, ' '),
  }));

  if (fromDescription.length >= 2) {
    return fromDescription;
  }

  if (intent.messageGrammar === 'proof-led') {
    return [
      { value: '40%', label: 'lift' },
      { value: '2x', label: 'faster launch' },
    ];
  }

  if (intent.productUiRequired) {
    return [
      { value: '24/7', label: 'coverage' },
      { value: '1 hub', label: 'workspace' },
    ];
  }

  return [
    { value: 'Trusted', label: 'by growing teams' },
    { value: 'Clear', label: 'next step' },
  ];
}

function choosePaletteId(brand: BrandProfile, budget: VariationBudget, variant: TemplateVariantDefinition): string {
  if (budget.skinVariance === 'high') {
    return variant.id.includes('right') ? 'accent-contrast' : 'brand-contrast';
  }

  if (budget.skinVariance === 'medium') {
    return variant.id.includes('center') ? 'accent-soft' : 'brand-deep';
  }

  return normalizeHex(brand.colors.primary, '#0C1B54');
}

function resolveBody(copy: CopyVariant, family: TemplateFamilyDefinition): { body?: string; subheadline: string } {
  if (family.familyId === 'testimonial-stack') {
    return {
      body: copy.subheadline,
      subheadline: copy.rationale || 'Customer perspective',
    };
  }

  return { body: undefined, subheadline: copy.subheadline };
}

function buildBadges(intent: CreativeIntent, family: TemplateFamilyDefinition): string[] {
  const badges: string[] = [];
  if (intent.messageGrammar === 'proof-led') badges.push('Proof-led');
  if (intent.productUiRequired && family.supportsProductUi) badges.push('Product UI');
  if (intent.referenceSignals[0]) badges.push(intent.referenceSignals[0].replace(/-/g, ' '));
  return badges.slice(0, 2);
}

function resolveSurface(layout: TemplateVariantLayout, family: TemplateFamilyDefinition): ContentSurface {
  return layout.surface || family.slots.find(slot => slot.id === layout.slotId)?.constraints.surface || 'none';
}

function resolveZoneDensity(
  zoneDensity: SceneGenerativeZone['density'],
  budget: VariationBudget
): SceneGenerativeZone['density'] {
  if (budget.decorativeVariance === 'high') {
    return zoneDensity;
  }

  if (budget.decorativeVariance === 'medium') {
    return zoneDensity === 'dense' ? 'balanced' : zoneDensity;
  }

  if (zoneDensity === 'dense') {
    return 'balanced';
  }

  return zoneDensity === 'balanced' ? 'sparse' : 'sparse';
}

function buildGenerativeZones(opts: {
  family: TemplateFamilyDefinition;
  variant: TemplateVariantDefinition;
  brand: BrandProfile;
  intent: CreativeIntent;
  variationBudget: VariationBudget;
}): SceneGenerativeZone[] {
  const { family, variant, brand, intent, variationBudget } = opts;

  return family.generativeZones.map(zone => ({
    id: `${family.familyId}-${variant.id}-${zone.id}`,
    boundsRef: zone.boundsRef,
    purpose: zone.purpose,
    freedom: zone.freedom,
    promptSeed: [
      zone.promptSeed,
      variant.motifKey,
      intent.visualMetaphor,
      intent.referenceSignals[0],
      family.name,
    ].filter(Boolean).join(', '),
    allowText: false,
    allowUi: false,
    allowLogos: false,
    density: resolveZoneDensity(zone.density, variationBudget),
    paletteHints: [
      normalizeHex(brand.colors.primary, '#0C1B54'),
      normalizeHex(brand.colors.secondary, '#18A9E7'),
      normalizeHex(brand.colors.accent, '#F59E0B'),
      variationBudget.skinVariance,
      variant.surfaceStyle,
    ],
    prohibitedContent: [...zone.prohibitedContent],
    fallbackStyle: zone.fallbackStyle,
    opacity: zone.opacity,
    blendMode: zone.blendMode,
    layerTarget: zone.layerTarget,
  }));
}

function buildComponent(
  family: TemplateFamilyDefinition,
  layout: TemplateVariantLayout
): SceneComponent {
  const slot = family.slots.find(entry => entry.id === layout.slotId);
  if (!slot) {
    throw new Error(`Missing slot ${layout.slotId} in ${family.familyId}`);
  }

  const componentType = slot.id === 'brand'
    ? 'brand'
    : slot.id === 'badge'
      ? 'badge'
      : slot.id === 'headline'
        ? 'headline'
        : slot.id === 'subheadline'
          ? 'subheadline'
          : slot.id === 'body'
            ? 'body'
            : slot.id === 'cta'
              ? 'cta'
              : slot.id === 'stats'
                ? 'stat-blocks'
                : slot.type === 'ornament' || slot.type === 'ui'
                  ? 'panel'
                  : 'ornament';

  const group = family.typographyGroups.find(entry => entry.slotIds.includes(slot.id));

  return {
    id: slot.id,
    type: componentType,
    slot: slot.id,
    priority: slot.id === 'headline' || slot.id === 'body' ? 'primary' : slot.id === 'cta' || slot.id === 'stats' ? 'secondary' : 'supporting',
    locked: slot.required,
    bounds: layout.bounds,
    copyKey: slot.constraints.copyKey,
    textAlign: layout.textAlign || slot.constraints.textAlign || 'left',
    stackDirection: layout.stackDirection || 'column',
    surface: resolveSurface(layout, family),
    tone: layout.tone || slot.constraints.tone || 'light',
    fit: slot.constraints.fit,
    styleVariant: layout.styleVariant,
    linkedTypographyGroupId: group?.id,
  };
}

export function compileSceneSpec(opts: {
  family: TemplateFamilyDefinition;
  variant: TemplateVariantDefinition;
  aspectFamily: AspectFamily;
  brand: BrandProfile;
  intent: CreativeIntent;
  copy: CopyVariant;
  description: string;
  variationBudget: VariationBudget;
}): SceneSpec {
  const { family, variant, aspectFamily, brand, intent, copy, description, variationBudget } = opts;
  const bodyContent = resolveBody(copy, family);
  const layouts = variant.aspectLayouts[aspectFamily];

  return {
    version: '1.0',
    familyId: family.familyId,
    variantId: variant.id,
    aspectFamily,
    content: {
      headline: copy.headline,
      subheadline: bodyContent.subheadline,
      body: bodyContent.body,
      cta: copy.ctaText,
      statBlocks: family.slots.some(slot => slot.id === 'stats') ? extractStatBlocks(description, intent) : [],
      badges: buildBadges(intent, family),
      legal: intent.lockedContent.length ? intent.lockedContent[0] : undefined,
    },
    locks: {
      literalCopy: intent.lockedContent.length > 0,
      linkedTypographyGroups: family.typographyGroups.map(group => group.id),
      protectedComponents: family.slots.filter(slot => slot.required).map(slot => slot.id),
    },
    motifs: {
      primary: variant.motifKey,
      secondary: intent.visualMetaphor,
      density: variationBudget.skinVariance === 'high' ? 'dense' : variationBudget.skinVariance === 'medium' ? 'balanced' : 'sparse',
    },
    styleTokens: {
      paletteId: choosePaletteId(brand, variationBudget, variant),
      typeScaleId: family.defaultStrictness === 'high' ? 'tight-display' : 'balanced-display',
      spacingScaleId: variationBudget.structureVariance === 'low' ? 'steady' : 'expressive',
      surfaceStyle: variant.surfaceStyle,
      iconStyle: family.supportsProductUi ? 'product-ui' : 'brand-shape',
    },
    components: layouts.map(layout => buildComponent(family, layout)),
    generativeZones: buildGenerativeZones({
      family,
      variant,
      brand,
      intent,
      variationBudget,
    }),
  };
}
