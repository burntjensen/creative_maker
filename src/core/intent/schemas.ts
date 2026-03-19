import type {
  BrandProfile,
  CreativeIntent,
  MessageGrammar,
  NoveltyTarget,
  StrictnessLevel,
} from '../../shared/types';

const MESSAGE_GRAMMARS: MessageGrammar[] = [
  'problem-solution',
  'before-after',
  'proof-led',
  'product-led',
  'social-proof',
  'comparison',
  'other',
];

const LEVELS: StrictnessLevel[] = ['low', 'medium', 'high'];
const NOVELTY_LEVELS: NoveltyTarget[] = ['low', 'medium', 'high'];

function includesAny(text: string, patterns: string[]): boolean {
  return patterns.some(pattern => text.includes(pattern));
}

export function normalizeText(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

export function normalizeList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map(item => normalizeText(String(item || ''))).filter(Boolean);
}

export function inferMessageGrammar(description: string): MessageGrammar {
  const text = description.toLowerCase();

  if (includesAny(text, ['testimonial', 'review', 'quote', 'social proof', 'customer story'])) {
    return 'social-proof';
  }

  if (includesAny(text, ['compare', 'comparison', 'vs ', 'versus', 'before', 'after'])) {
    return text.includes('before') && text.includes('after') ? 'before-after' : 'comparison';
  }

  if (includesAny(text, ['proof', 'results', 'increase', '%', 'roi', 'lift', 'conversion', 'faster'])) {
    return 'proof-led';
  }

  if (includesAny(text, ['dashboard', 'ui', 'interface', 'workflow', 'platform', 'product', 'feature'])) {
    return 'product-led';
  }

  if (includesAny(text, ['problem', 'pain', 'fix', 'solution', 'struggle'])) {
    return 'problem-solution';
  }

  return 'other';
}

export function inferTextDensity(description: string): StrictnessLevel {
  const text = description.toLowerCase();
  if (text.length > 320 || includesAny(text, ['bullet', 'detailed', 'multiple points', 'explain'])) {
    return 'high';
  }
  if (text.length > 140 || includesAny(text, ['supporting copy', 'subheadline', 'details'])) {
    return 'medium';
  }
  return 'low';
}

export function inferStrictness(description: string): StrictnessLevel {
  const text = description.toLowerCase();
  if (includesAny(text, ['exact', 'must', 'strict', 'preserve', 'locked', 'follow the reference'])) {
    return 'high';
  }
  if (includesAny(text, ['close to', 'similar to', 'aligned', 'brand safe'])) {
    return 'medium';
  }
  return 'low';
}

export function inferNovelty(description: string): NoveltyTarget {
  const text = description.toLowerCase();
  if (includesAny(text, ['bold', 'fresh', 'surprising', 'novel', 'experimental'])) {
    return 'high';
  }
  if (includesAny(text, ['different', 'varied', 'mix it up'])) {
    return 'medium';
  }
  return 'low';
}

export function inferTone(description: string, brand: BrandProfile): string[] {
  const combined = `${brand.tone} ${description}`.toLowerCase();
  const tone: string[] = [];

  if (includesAny(combined, ['enterprise', 'professional', 'trust'])) tone.push('professional');
  if (includesAny(combined, ['friendly', 'warm', 'community'])) tone.push('warm');
  if (includesAny(combined, ['bold', 'urgent', 'high energy'])) tone.push('energetic');
  if (includesAny(combined, ['minimal', 'clean', 'simple'])) tone.push('minimal');
  if (includesAny(combined, ['modern', 'future', 'innovation'])) tone.push('modern');

  return tone.length ? tone : [normalizeText(brand.tone || 'brand-aligned')];
}

export function buildHeuristicIntent(opts: {
  brand: BrandProfile;
  description: string;
  hasReferenceImage: boolean;
}): CreativeIntent {
  const description = normalizeText(opts.description);
  const messageGrammar = inferMessageGrammar(description);
  const referenceSignals = [
    opts.hasReferenceImage ? 'reference-image-provided' : '',
    includesAny(description.toLowerCase(), ['split', 'two panel', 'left and right']) ? 'split-layout-cue' : '',
    includesAny(description.toLowerCase(), ['testimonial', 'quote']) ? 'testimonial-cue' : '',
    includesAny(description.toLowerCase(), ['dashboard', 'ui', 'product']) ? 'product-ui-cue' : '',
  ].filter(Boolean);

  const lockedContent = normalizeList(
    description.match(/"([^"]+)"/g)?.map(value => value.replace(/"/g, '')) || []
  );

  return {
    campaignGoal: description || `${opts.brand.name} evergreen creative`,
    audience: undefined,
    offer: undefined,
    messageGrammar,
    tone: inferTone(description, opts.brand),
    visualMetaphor: includesAny(description.toLowerCase(), ['bridge', 'journey', 'growth', 'transformation'])
      ? 'transformation'
      : undefined,
    productUiRequired: includesAny(description.toLowerCase(), ['ui', 'dashboard', 'interface', 'product card', 'platform']),
    textDensity: inferTextDensity(description),
    structureStrictness: inferStrictness(description),
    noveltyTarget: inferNovelty(description),
    lockedContent,
    optionalContent: [],
    referenceSignals,
  };
}

export function normalizeCreativeIntent(
  raw: Record<string, unknown>,
  fallback: CreativeIntent
): CreativeIntent {
  const messageGrammar = MESSAGE_GRAMMARS.includes(String(raw.messageGrammar) as MessageGrammar)
    ? String(raw.messageGrammar) as MessageGrammar
    : fallback.messageGrammar;
  const textDensity = LEVELS.includes(String(raw.textDensity) as StrictnessLevel)
    ? String(raw.textDensity) as StrictnessLevel
    : fallback.textDensity;
  const structureStrictness = LEVELS.includes(String(raw.structureStrictness) as StrictnessLevel)
    ? String(raw.structureStrictness) as StrictnessLevel
    : fallback.structureStrictness;
  const noveltyTarget = NOVELTY_LEVELS.includes(String(raw.noveltyTarget) as NoveltyTarget)
    ? String(raw.noveltyTarget) as NoveltyTarget
    : fallback.noveltyTarget;

  return {
    campaignGoal: normalizeText(String(raw.campaignGoal || fallback.campaignGoal)),
    audience: raw.audience ? normalizeText(String(raw.audience)) : fallback.audience,
    offer: raw.offer ? normalizeText(String(raw.offer)) : fallback.offer,
    messageGrammar,
    tone: normalizeList(raw.tone).length ? normalizeList(raw.tone) : fallback.tone,
    visualMetaphor: raw.visualMetaphor ? normalizeText(String(raw.visualMetaphor)) : fallback.visualMetaphor,
    productUiRequired: typeof raw.productUiRequired === 'boolean' ? raw.productUiRequired : fallback.productUiRequired,
    textDensity,
    structureStrictness,
    noveltyTarget,
    lockedContent: normalizeList(raw.lockedContent).length ? normalizeList(raw.lockedContent) : fallback.lockedContent,
    optionalContent: normalizeList(raw.optionalContent),
    referenceSignals: normalizeList(raw.referenceSignals).length ? normalizeList(raw.referenceSignals) : fallback.referenceSignals,
  };
}
