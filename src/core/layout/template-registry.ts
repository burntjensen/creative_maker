import type {
  TemplateFamilyDefinition,
  TemplateVariantDefinition,
} from '../../shared/types';

function variant(definition: TemplateVariantDefinition): TemplateVariantDefinition {
  return definition;
}

const proofHero: TemplateFamilyDefinition = {
  familyId: 'proof-hero',
  name: 'Proof Hero',
  supportedMessageGrammars: ['proof-led', 'problem-solution', 'other'],
  supportedAspectFamilies: ['wide', 'square', 'tall'],
  supportsProductUi: false,
  defaultStrictness: 'high',
  supportedTextDensity: ['low', 'medium'],
  noveltyProfile: 'safe',
  slots: [
    { id: 'badge', type: 'badge', required: false, constraints: { surface: 'glass', tone: 'light', maxChars: 28 } },
    { id: 'brand', type: 'logo', required: true, constraints: { surface: 'none', tone: 'light' } },
    { id: 'headline', type: 'text', required: true, constraints: { copyKey: 'headline', tone: 'light', fit: { minPx: 26, maxPx: 72, maxLines: 3, lineHeight: 1.02, letterSpacing: -0.04 }, maxChars: 72 } },
    { id: 'subheadline', type: 'text', required: true, constraints: { copyKey: 'subheadline', tone: 'light', fit: { minPx: 14, maxPx: 28, maxLines: 4, lineHeight: 1.22 }, maxChars: 132 } },
    { id: 'stats', type: 'stat', required: true, constraints: { tone: 'dark', surface: 'solid', requiredStatCount: 2 } },
    { id: 'cta', type: 'cta', required: true, constraints: { copyKey: 'cta', tone: 'dark', surface: 'solid', fit: { minPx: 12, maxPx: 22, maxLines: 1, lineHeight: 1 }, maxChars: 26 } },
    { id: 'ornament', type: 'ornament', required: false, constraints: { tone: 'light' } },
  ],
  typographyGroups: [
    { id: 'proof-copy', slotIds: ['headline', 'subheadline'], lockStyle: true, lockSize: false },
  ],
  generativeZones: [
    {
      id: 'proof-ornament',
      boundsRef: 'ornament',
      purpose: 'ornament',
      freedom: 'medium',
      density: 'balanced',
      promptSeed: 'halo grid, luminous proof arcs, editorial energy',
      prohibitedContent: ['text', 'letters', 'numbers', 'buttons', 'logos', 'product UI'],
      fallbackStyle: 'halo-grid',
      opacity: 0.9,
      blendMode: 'screen',
      layerTarget: 'panel-underlay',
    },
  ],
  variants: [
    variant({
      id: 'left-stats',
      name: 'Left Copy / Right Stats',
      ctaPlacement: 'below-copy',
      motifKey: 'halo-grid',
      surfaceStyle: 'glass-panels',
      aspectLayouts: {
        wide: [
          { slotId: 'brand', bounds: { x: 0.06, y: 0.08, width: 0.18, height: 0.08 }, textAlign: 'left' },
          { slotId: 'badge', bounds: { x: 0.76, y: 0.08, width: 0.18, height: 0.08 }, textAlign: 'right', surface: 'glass', tone: 'light' },
          { slotId: 'headline', bounds: { x: 0.06, y: 0.24, width: 0.47, height: 0.34 }, textAlign: 'left' },
          { slotId: 'subheadline', bounds: { x: 0.06, y: 0.60, width: 0.38, height: 0.16 }, textAlign: 'left' },
          { slotId: 'cta', bounds: { x: 0.06, y: 0.80, width: 0.18, height: 0.09 }, textAlign: 'center', surface: 'solid', tone: 'dark' },
          { slotId: 'stats', bounds: { x: 0.60, y: 0.22, width: 0.30, height: 0.52 }, surface: 'solid', tone: 'dark' },
          { slotId: 'ornament', bounds: { x: 0.58, y: 0.14, width: 0.34, height: 0.68 } },
        ],
        square: [
          { slotId: 'brand', bounds: { x: 0.08, y: 0.07, width: 0.24, height: 0.08 }, textAlign: 'left' },
          { slotId: 'badge', bounds: { x: 0.64, y: 0.08, width: 0.26, height: 0.08 }, textAlign: 'right', surface: 'glass', tone: 'light' },
          { slotId: 'headline', bounds: { x: 0.08, y: 0.20, width: 0.52, height: 0.26 }, textAlign: 'left' },
          { slotId: 'subheadline', bounds: { x: 0.08, y: 0.50, width: 0.48, height: 0.14 }, textAlign: 'left' },
          { slotId: 'cta', bounds: { x: 0.08, y: 0.68, width: 0.24, height: 0.08 }, textAlign: 'center', surface: 'solid', tone: 'dark' },
          { slotId: 'stats', bounds: { x: 0.58, y: 0.34, width: 0.30, height: 0.34 }, surface: 'solid', tone: 'dark' },
          { slotId: 'ornament', bounds: { x: 0.54, y: 0.18, width: 0.36, height: 0.56 } },
        ],
        tall: [
          { slotId: 'brand', bounds: { x: 0.10, y: 0.06, width: 0.32, height: 0.06 }, textAlign: 'left' },
          { slotId: 'badge', bounds: { x: 0.10, y: 0.15, width: 0.40, height: 0.06 }, textAlign: 'left', surface: 'glass', tone: 'light' },
          { slotId: 'headline', bounds: { x: 0.10, y: 0.26, width: 0.80, height: 0.20 }, textAlign: 'left' },
          { slotId: 'subheadline', bounds: { x: 0.10, y: 0.49, width: 0.72, height: 0.12 }, textAlign: 'left' },
          { slotId: 'cta', bounds: { x: 0.10, y: 0.66, width: 0.32, height: 0.06 }, textAlign: 'center', surface: 'solid', tone: 'dark' },
          { slotId: 'stats', bounds: { x: 0.10, y: 0.77, width: 0.80, height: 0.14 }, surface: 'solid', tone: 'dark' },
          { slotId: 'ornament', bounds: { x: 0.56, y: 0.10, width: 0.32, height: 0.26 } },
        ],
      },
    }),
    variant({
      id: 'center-strip',
      name: 'Centered Hero / Stat Strip',
      ctaPlacement: 'inline-footer',
      motifKey: 'beam-lines',
      surfaceStyle: 'gradient-strip',
      aspectLayouts: {
        wide: [
          { slotId: 'brand', bounds: { x: 0.06, y: 0.08, width: 0.18, height: 0.08 }, textAlign: 'left' },
          { slotId: 'badge', bounds: { x: 0.74, y: 0.08, width: 0.20, height: 0.08 }, textAlign: 'right', surface: 'glass', tone: 'light' },
          { slotId: 'headline', bounds: { x: 0.16, y: 0.24, width: 0.68, height: 0.26 }, textAlign: 'center' },
          { slotId: 'subheadline', bounds: { x: 0.24, y: 0.54, width: 0.52, height: 0.12 }, textAlign: 'center' },
          { slotId: 'stats', bounds: { x: 0.12, y: 0.74, width: 0.52, height: 0.14 }, surface: 'solid', tone: 'dark' },
          { slotId: 'cta', bounds: { x: 0.70, y: 0.75, width: 0.18, height: 0.10 }, textAlign: 'center', surface: 'solid', tone: 'dark' },
          { slotId: 'ornament', bounds: { x: 0.12, y: 0.18, width: 0.76, height: 0.54 } },
        ],
        square: [
          { slotId: 'brand', bounds: { x: 0.08, y: 0.08, width: 0.24, height: 0.08 }, textAlign: 'left' },
          { slotId: 'badge', bounds: { x: 0.62, y: 0.08, width: 0.28, height: 0.08 }, textAlign: 'right', surface: 'glass', tone: 'light' },
          { slotId: 'headline', bounds: { x: 0.14, y: 0.20, width: 0.72, height: 0.22 }, textAlign: 'center' },
          { slotId: 'subheadline', bounds: { x: 0.18, y: 0.45, width: 0.64, height: 0.12 }, textAlign: 'center' },
          { slotId: 'stats', bounds: { x: 0.10, y: 0.66, width: 0.48, height: 0.16 }, surface: 'solid', tone: 'dark' },
          { slotId: 'cta', bounds: { x: 0.64, y: 0.68, width: 0.22, height: 0.08 }, textAlign: 'center', surface: 'solid', tone: 'dark' },
          { slotId: 'ornament', bounds: { x: 0.10, y: 0.18, width: 0.80, height: 0.50 } },
        ],
        tall: [
          { slotId: 'brand', bounds: { x: 0.10, y: 0.06, width: 0.32, height: 0.06 }, textAlign: 'left' },
          { slotId: 'badge', bounds: { x: 0.48, y: 0.06, width: 0.42, height: 0.06 }, textAlign: 'right', surface: 'glass', tone: 'light' },
          { slotId: 'headline', bounds: { x: 0.10, y: 0.18, width: 0.80, height: 0.18 }, textAlign: 'center' },
          { slotId: 'subheadline', bounds: { x: 0.14, y: 0.38, width: 0.72, height: 0.10 }, textAlign: 'center' },
          { slotId: 'stats', bounds: { x: 0.10, y: 0.66, width: 0.80, height: 0.12 }, surface: 'solid', tone: 'dark' },
          { slotId: 'cta', bounds: { x: 0.30, y: 0.82, width: 0.40, height: 0.06 }, textAlign: 'center', surface: 'solid', tone: 'dark' },
          { slotId: 'ornament', bounds: { x: 0.12, y: 0.18, width: 0.76, height: 0.42 } },
        ],
      },
    }),
  ],
  repairPolicy: {
    allowScaleDown: true,
    allowCopySwap: true,
    fallbackFamilyIds: ['split-panel', 'product-card'],
  },
};

const splitPanel: TemplateFamilyDefinition = {
  familyId: 'split-panel',
  name: 'Split Panel',
  supportedMessageGrammars: ['problem-solution', 'comparison', 'before-after', 'other'],
  supportedAspectFamilies: ['wide', 'square', 'tall'],
  supportsProductUi: false,
  defaultStrictness: 'medium',
  supportedTextDensity: ['low', 'medium'],
  noveltyProfile: 'balanced',
  slots: [
    { id: 'brand', type: 'logo', required: true, constraints: { tone: 'light' } },
    { id: 'badge', type: 'badge', required: false, constraints: { surface: 'glass', tone: 'light', maxChars: 24 } },
    { id: 'headline', type: 'text', required: true, constraints: { copyKey: 'headline', tone: 'light', fit: { minPx: 24, maxPx: 64, maxLines: 3, lineHeight: 1.02, letterSpacing: -0.04 }, maxChars: 68 } },
    { id: 'subheadline', type: 'text', required: true, constraints: { copyKey: 'subheadline', tone: 'light', fit: { minPx: 13, maxPx: 24, maxLines: 4, lineHeight: 1.24 }, maxChars: 120 } },
    { id: 'cta', type: 'cta', required: true, constraints: { copyKey: 'cta', tone: 'dark', surface: 'solid', fit: { minPx: 12, maxPx: 20, maxLines: 1, lineHeight: 1 }, maxChars: 24 } },
    { id: 'visual', type: 'ornament', required: false, constraints: { tone: 'light' } },
    { id: 'divider', type: 'ornament', required: false, constraints: { tone: 'light' } },
  ],
  typographyGroups: [
    { id: 'split-copy', slotIds: ['headline', 'subheadline'], lockStyle: true, lockSize: false },
  ],
  generativeZones: [
    {
      id: 'split-visual',
      boundsRef: 'visual',
      purpose: 'illustration',
      freedom: 'medium',
      density: 'balanced',
      promptSeed: 'abstract split-panel illustration, directional motion, roomy negative space',
      prohibitedContent: ['text', 'letters', 'numbers', 'buttons', 'logos', 'labeled UI'],
      fallbackStyle: 'mesh-wave',
      opacity: 0.92,
      blendMode: 'overlay',
      layerTarget: 'panel-underlay',
    },
  ],
  variants: [
    variant({
      id: 'left-copy',
      name: 'Left Copy',
      ctaPlacement: 'below-copy',
      motifKey: 'split-left',
      surfaceStyle: 'gradient-panel',
      aspectLayouts: {
        wide: [
          { slotId: 'visual', bounds: { x: 0.52, y: 0.08, width: 0.40, height: 0.80 }, styleVariant: 'visual-right' },
          { slotId: 'divider', bounds: { x: 0.48, y: 0.10, width: 0.02, height: 0.76 }, styleVariant: 'divider-vertical' },
          { slotId: 'brand', bounds: { x: 0.06, y: 0.10, width: 0.20, height: 0.08 }, textAlign: 'left' },
          { slotId: 'badge', bounds: { x: 0.06, y: 0.22, width: 0.24, height: 0.08 }, textAlign: 'left', surface: 'glass', tone: 'light' },
          { slotId: 'headline', bounds: { x: 0.06, y: 0.34, width: 0.36, height: 0.24 }, textAlign: 'left' },
          { slotId: 'subheadline', bounds: { x: 0.06, y: 0.60, width: 0.34, height: 0.14 }, textAlign: 'left' },
          { slotId: 'cta', bounds: { x: 0.06, y: 0.78, width: 0.18, height: 0.10 }, textAlign: 'center', surface: 'solid', tone: 'dark' },
        ],
        square: [
          { slotId: 'visual', bounds: { x: 0.08, y: 0.58, width: 0.84, height: 0.26 }, styleVariant: 'visual-bottom' },
          { slotId: 'divider', bounds: { x: 0.08, y: 0.54, width: 0.84, height: 0.02 }, styleVariant: 'divider-horizontal' },
          { slotId: 'brand', bounds: { x: 0.08, y: 0.08, width: 0.24, height: 0.08 }, textAlign: 'left' },
          { slotId: 'badge', bounds: { x: 0.08, y: 0.20, width: 0.28, height: 0.08 }, textAlign: 'left', surface: 'glass', tone: 'light' },
          { slotId: 'headline', bounds: { x: 0.08, y: 0.30, width: 0.60, height: 0.18 }, textAlign: 'left' },
          { slotId: 'subheadline', bounds: { x: 0.08, y: 0.48, width: 0.56, height: 0.10 }, textAlign: 'left' },
          { slotId: 'cta', bounds: { x: 0.08, y: 0.72, width: 0.22, height: 0.08 }, textAlign: 'center', surface: 'solid', tone: 'dark' },
        ],
        tall: [
          { slotId: 'visual', bounds: { x: 0.10, y: 0.58, width: 0.80, height: 0.22 }, styleVariant: 'visual-bottom' },
          { slotId: 'divider', bounds: { x: 0.10, y: 0.54, width: 0.80, height: 0.02 }, styleVariant: 'divider-horizontal' },
          { slotId: 'brand', bounds: { x: 0.10, y: 0.08, width: 0.28, height: 0.06 }, textAlign: 'left' },
          { slotId: 'badge', bounds: { x: 0.10, y: 0.18, width: 0.36, height: 0.06 }, textAlign: 'left', surface: 'glass', tone: 'light' },
          { slotId: 'headline', bounds: { x: 0.10, y: 0.28, width: 0.72, height: 0.18 }, textAlign: 'left' },
          { slotId: 'subheadline', bounds: { x: 0.10, y: 0.48, width: 0.68, height: 0.10 }, textAlign: 'left' },
          { slotId: 'cta', bounds: { x: 0.10, y: 0.84, width: 0.30, height: 0.06 }, textAlign: 'center', surface: 'solid', tone: 'dark' },
        ],
      },
    }),
    variant({
      id: 'right-copy',
      name: 'Right Copy',
      ctaPlacement: 'below-copy',
      motifKey: 'split-right',
      surfaceStyle: 'gradient-panel',
      aspectLayouts: {
        wide: [
          { slotId: 'visual', bounds: { x: 0.06, y: 0.08, width: 0.40, height: 0.80 }, styleVariant: 'visual-left' },
          { slotId: 'divider', bounds: { x: 0.48, y: 0.10, width: 0.02, height: 0.76 }, styleVariant: 'divider-vertical' },
          { slotId: 'brand', bounds: { x: 0.60, y: 0.10, width: 0.20, height: 0.08 }, textAlign: 'left' },
          { slotId: 'badge', bounds: { x: 0.60, y: 0.22, width: 0.24, height: 0.08 }, textAlign: 'left', surface: 'glass', tone: 'light' },
          { slotId: 'headline', bounds: { x: 0.60, y: 0.34, width: 0.30, height: 0.24 }, textAlign: 'left' },
          { slotId: 'subheadline', bounds: { x: 0.60, y: 0.60, width: 0.28, height: 0.14 }, textAlign: 'left' },
          { slotId: 'cta', bounds: { x: 0.60, y: 0.78, width: 0.18, height: 0.10 }, textAlign: 'center', surface: 'solid', tone: 'dark' },
        ],
        square: [
          { slotId: 'visual', bounds: { x: 0.08, y: 0.10, width: 0.84, height: 0.26 }, styleVariant: 'visual-top' },
          { slotId: 'divider', bounds: { x: 0.08, y: 0.40, width: 0.84, height: 0.02 }, styleVariant: 'divider-horizontal' },
          { slotId: 'brand', bounds: { x: 0.08, y: 0.48, width: 0.24, height: 0.08 }, textAlign: 'left' },
          { slotId: 'badge', bounds: { x: 0.08, y: 0.58, width: 0.28, height: 0.08 }, textAlign: 'left', surface: 'glass', tone: 'light' },
          { slotId: 'headline', bounds: { x: 0.08, y: 0.68, width: 0.72, height: 0.14 }, textAlign: 'left' },
          { slotId: 'subheadline', bounds: { x: 0.08, y: 0.82, width: 0.56, height: 0.08 }, textAlign: 'left' },
          { slotId: 'cta', bounds: { x: 0.66, y: 0.82, width: 0.20, height: 0.08 }, textAlign: 'center', surface: 'solid', tone: 'dark' },
        ],
        tall: [
          { slotId: 'visual', bounds: { x: 0.10, y: 0.08, width: 0.80, height: 0.24 }, styleVariant: 'visual-top' },
          { slotId: 'divider', bounds: { x: 0.10, y: 0.35, width: 0.80, height: 0.02 }, styleVariant: 'divider-horizontal' },
          { slotId: 'brand', bounds: { x: 0.10, y: 0.44, width: 0.32, height: 0.06 }, textAlign: 'left' },
          { slotId: 'badge', bounds: { x: 0.10, y: 0.54, width: 0.38, height: 0.06 }, textAlign: 'left', surface: 'glass', tone: 'light' },
          { slotId: 'headline', bounds: { x: 0.10, y: 0.64, width: 0.76, height: 0.12 }, textAlign: 'left' },
          { slotId: 'subheadline', bounds: { x: 0.10, y: 0.78, width: 0.60, height: 0.08 }, textAlign: 'left' },
          { slotId: 'cta', bounds: { x: 0.58, y: 0.90, width: 0.28, height: 0.05 }, textAlign: 'center', surface: 'solid', tone: 'dark' },
        ],
      },
    }),
  ],
  repairPolicy: {
    allowScaleDown: true,
    allowCopySwap: true,
    fallbackFamilyIds: ['proof-hero', 'testimonial-stack'],
  },
};

const testimonialStack: TemplateFamilyDefinition = {
  familyId: 'testimonial-stack',
  name: 'Testimonial Stack',
  supportedMessageGrammars: ['social-proof', 'proof-led', 'other'],
  supportedAspectFamilies: ['wide', 'square', 'tall'],
  supportsProductUi: false,
  defaultStrictness: 'medium',
  supportedTextDensity: ['medium', 'high'],
  noveltyProfile: 'balanced',
  slots: [
    { id: 'brand', type: 'logo', required: true, constraints: { tone: 'light' } },
    { id: 'badge', type: 'badge', required: false, constraints: { surface: 'glass', tone: 'light', maxChars: 24 } },
    { id: 'headline', type: 'text', required: true, constraints: { copyKey: 'headline', tone: 'light', fit: { minPx: 18, maxPx: 42, maxLines: 2, lineHeight: 1.06, letterSpacing: -0.03 }, maxChars: 56 } },
    { id: 'body', type: 'text', required: true, constraints: { copyKey: 'body', tone: 'dark', fit: { minPx: 14, maxPx: 28, maxLines: 5, lineHeight: 1.28 }, maxChars: 160 } },
    { id: 'subheadline', type: 'text', required: true, constraints: { copyKey: 'subheadline', tone: 'dark', fit: { minPx: 12, maxPx: 20, maxLines: 3, lineHeight: 1.2 }, maxChars: 80 } },
    { id: 'cta', type: 'cta', required: true, constraints: { copyKey: 'cta', tone: 'dark', surface: 'solid', fit: { minPx: 12, maxPx: 18, maxLines: 1, lineHeight: 1 }, maxChars: 24 } },
    { id: 'quoteCard', type: 'ornament', required: false, constraints: { tone: 'dark', surface: 'glass' } },
  ],
  typographyGroups: [
    { id: 'testimonial-copy', slotIds: ['body', 'subheadline'], lockStyle: true, lockSize: false },
  ],
  generativeZones: [
    {
      id: 'quote-atmosphere',
      boundsRef: 'quoteCard',
      purpose: 'texture',
      freedom: 'low',
      density: 'balanced',
      promptSeed: 'soft testimonial ribbons, layered paper glow, premium editorial depth',
      prohibitedContent: ['text', 'letters', 'numbers', 'buttons', 'logos', 'dashboard UI'],
      fallbackStyle: 'quote-ribbon',
      opacity: 0.84,
      blendMode: 'screen',
      layerTarget: 'panel-underlay',
    },
  ],
  variants: [
    variant({
      id: 'card-stack',
      name: 'Card Stack',
      ctaPlacement: 'inline-footer',
      motifKey: 'stacked-cards',
      surfaceStyle: 'testimonial-cards',
      aspectLayouts: {
        wide: [
          { slotId: 'brand', bounds: { x: 0.06, y: 0.10, width: 0.18, height: 0.08 }, textAlign: 'left' },
          { slotId: 'badge', bounds: { x: 0.74, y: 0.10, width: 0.20, height: 0.08 }, textAlign: 'right', surface: 'glass', tone: 'light' },
          { slotId: 'headline', bounds: { x: 0.06, y: 0.22, width: 0.44, height: 0.16 }, textAlign: 'left' },
          { slotId: 'quoteCard', bounds: { x: 0.52, y: 0.18, width: 0.38, height: 0.54 }, surface: 'glass', tone: 'dark', styleVariant: 'stack-card' },
          { slotId: 'body', bounds: { x: 0.56, y: 0.28, width: 0.30, height: 0.22 }, textAlign: 'left', surface: 'glass', tone: 'dark' },
          { slotId: 'subheadline', bounds: { x: 0.56, y: 0.54, width: 0.26, height: 0.08 }, textAlign: 'left', surface: 'glass', tone: 'dark' },
          { slotId: 'cta', bounds: { x: 0.06, y: 0.78, width: 0.22, height: 0.10 }, textAlign: 'center', surface: 'solid', tone: 'dark' },
        ],
        square: [
          { slotId: 'brand', bounds: { x: 0.08, y: 0.08, width: 0.22, height: 0.08 }, textAlign: 'left' },
          { slotId: 'badge', bounds: { x: 0.62, y: 0.08, width: 0.28, height: 0.08 }, textAlign: 'right', surface: 'glass', tone: 'light' },
          { slotId: 'headline', bounds: { x: 0.08, y: 0.20, width: 0.74, height: 0.14 }, textAlign: 'left' },
          { slotId: 'quoteCard', bounds: { x: 0.08, y: 0.38, width: 0.84, height: 0.34 }, surface: 'glass', tone: 'dark', styleVariant: 'stack-card' },
          { slotId: 'body', bounds: { x: 0.14, y: 0.46, width: 0.72, height: 0.14 }, textAlign: 'left', surface: 'glass', tone: 'dark' },
          { slotId: 'subheadline', bounds: { x: 0.14, y: 0.62, width: 0.48, height: 0.06 }, textAlign: 'left', surface: 'glass', tone: 'dark' },
          { slotId: 'cta', bounds: { x: 0.14, y: 0.78, width: 0.24, height: 0.08 }, textAlign: 'center', surface: 'solid', tone: 'dark' },
        ],
        tall: [
          { slotId: 'brand', bounds: { x: 0.10, y: 0.08, width: 0.28, height: 0.06 }, textAlign: 'left' },
          { slotId: 'badge', bounds: { x: 0.48, y: 0.08, width: 0.42, height: 0.06 }, textAlign: 'right', surface: 'glass', tone: 'light' },
          { slotId: 'headline', bounds: { x: 0.10, y: 0.18, width: 0.76, height: 0.12 }, textAlign: 'left' },
          { slotId: 'quoteCard', bounds: { x: 0.10, y: 0.34, width: 0.80, height: 0.34 }, surface: 'glass', tone: 'dark', styleVariant: 'stack-card' },
          { slotId: 'body', bounds: { x: 0.16, y: 0.42, width: 0.68, height: 0.16 }, textAlign: 'left', surface: 'glass', tone: 'dark' },
          { slotId: 'subheadline', bounds: { x: 0.16, y: 0.60, width: 0.54, height: 0.06 }, textAlign: 'left', surface: 'glass', tone: 'dark' },
          { slotId: 'cta', bounds: { x: 0.16, y: 0.78, width: 0.30, height: 0.06 }, textAlign: 'center', surface: 'solid', tone: 'dark' },
        ],
      },
    }),
    variant({
      id: 'spotlight',
      name: 'Spotlight',
      ctaPlacement: 'below-copy',
      motifKey: 'spotlight-quote',
      surfaceStyle: 'spotlight-panel',
      aspectLayouts: {
        wide: [
          { slotId: 'brand', bounds: { x: 0.06, y: 0.10, width: 0.18, height: 0.08 }, textAlign: 'left' },
          { slotId: 'headline', bounds: { x: 0.06, y: 0.24, width: 0.36, height: 0.14 }, textAlign: 'left' },
          { slotId: 'quoteCard', bounds: { x: 0.28, y: 0.24, width: 0.46, height: 0.42 }, surface: 'glass', tone: 'dark', styleVariant: 'spotlight-card' },
          { slotId: 'body', bounds: { x: 0.34, y: 0.34, width: 0.34, height: 0.18 }, textAlign: 'center', surface: 'glass', tone: 'dark' },
          { slotId: 'subheadline', bounds: { x: 0.40, y: 0.54, width: 0.22, height: 0.06 }, textAlign: 'center', surface: 'glass', tone: 'dark' },
          { slotId: 'badge', bounds: { x: 0.74, y: 0.22, width: 0.18, height: 0.08 }, textAlign: 'center', surface: 'glass', tone: 'light' },
          { slotId: 'cta', bounds: { x: 0.74, y: 0.78, width: 0.18, height: 0.10 }, textAlign: 'center', surface: 'solid', tone: 'dark' },
        ],
        square: [
          { slotId: 'brand', bounds: { x: 0.08, y: 0.08, width: 0.24, height: 0.08 }, textAlign: 'left' },
          { slotId: 'headline', bounds: { x: 0.14, y: 0.18, width: 0.72, height: 0.10 }, textAlign: 'center' },
          { slotId: 'quoteCard', bounds: { x: 0.12, y: 0.34, width: 0.76, height: 0.34 }, surface: 'glass', tone: 'dark', styleVariant: 'spotlight-card' },
          { slotId: 'body', bounds: { x: 0.18, y: 0.42, width: 0.64, height: 0.16 }, textAlign: 'center', surface: 'glass', tone: 'dark' },
          { slotId: 'subheadline', bounds: { x: 0.24, y: 0.60, width: 0.52, height: 0.06 }, textAlign: 'center', surface: 'glass', tone: 'dark' },
          { slotId: 'badge', bounds: { x: 0.34, y: 0.72, width: 0.32, height: 0.08 }, textAlign: 'center', surface: 'glass', tone: 'light' },
          { slotId: 'cta', bounds: { x: 0.34, y: 0.84, width: 0.32, height: 0.08 }, textAlign: 'center', surface: 'solid', tone: 'dark' },
        ],
        tall: [
          { slotId: 'brand', bounds: { x: 0.10, y: 0.08, width: 0.30, height: 0.06 }, textAlign: 'left' },
          { slotId: 'headline', bounds: { x: 0.10, y: 0.18, width: 0.80, height: 0.10 }, textAlign: 'center' },
          { slotId: 'quoteCard', bounds: { x: 0.10, y: 0.32, width: 0.80, height: 0.34 }, surface: 'glass', tone: 'dark', styleVariant: 'spotlight-card' },
          { slotId: 'body', bounds: { x: 0.16, y: 0.42, width: 0.68, height: 0.16 }, textAlign: 'center', surface: 'glass', tone: 'dark' },
          { slotId: 'subheadline', bounds: { x: 0.22, y: 0.60, width: 0.56, height: 0.06 }, textAlign: 'center', surface: 'glass', tone: 'dark' },
          { slotId: 'badge', bounds: { x: 0.26, y: 0.72, width: 0.48, height: 0.06 }, textAlign: 'center', surface: 'glass', tone: 'light' },
          { slotId: 'cta', bounds: { x: 0.26, y: 0.84, width: 0.48, height: 0.06 }, textAlign: 'center', surface: 'solid', tone: 'dark' },
        ],
      },
    }),
  ],
  repairPolicy: {
    allowScaleDown: true,
    allowCopySwap: true,
    fallbackFamilyIds: ['proof-hero', 'split-panel'],
  },
};

const productCard: TemplateFamilyDefinition = {
  familyId: 'product-card',
  name: 'Product Card',
  supportedMessageGrammars: ['product-led', 'proof-led', 'other'],
  supportedAspectFamilies: ['wide', 'square', 'tall'],
  supportsProductUi: true,
  defaultStrictness: 'high',
  supportedTextDensity: ['medium', 'high'],
  noveltyProfile: 'safe',
  slots: [
    { id: 'brand', type: 'logo', required: true, constraints: { tone: 'light' } },
    { id: 'badge', type: 'badge', required: false, constraints: { surface: 'glass', tone: 'light', maxChars: 28 } },
    { id: 'headline', type: 'text', required: true, constraints: { copyKey: 'headline', tone: 'light', fit: { minPx: 22, maxPx: 58, maxLines: 3, lineHeight: 1.04, letterSpacing: -0.04 }, maxChars: 68 } },
    { id: 'subheadline', type: 'text', required: true, constraints: { copyKey: 'subheadline', tone: 'light', fit: { minPx: 13, maxPx: 22, maxLines: 4, lineHeight: 1.22 }, maxChars: 128 } },
    { id: 'cta', type: 'cta', required: true, constraints: { copyKey: 'cta', tone: 'dark', surface: 'solid', fit: { minPx: 12, maxPx: 20, maxLines: 1, lineHeight: 1 }, maxChars: 24 } },
    { id: 'stats', type: 'stat', required: true, constraints: { tone: 'dark', surface: 'solid', requiredStatCount: 2 } },
    { id: 'visual', type: 'ui', required: false, constraints: { tone: 'dark', surface: 'glass' } },
  ],
  typographyGroups: [
    { id: 'product-copy', slotIds: ['headline', 'subheadline'], lockStyle: true, lockSize: false },
  ],
  generativeZones: [
    {
      id: 'product-dashboard',
      boundsRef: 'visual',
      purpose: 'illustration',
      freedom: 'low',
      density: 'balanced',
      promptSeed: 'ambient dashboard glow, modular data blocks, abstract product depth',
      prohibitedContent: ['text', 'letters', 'numbers', 'buttons', 'logos', 'readable UI labels'],
      fallbackStyle: 'dashboard-glow',
      opacity: 0.9,
      blendMode: 'screen',
      layerTarget: 'panel-underlay',
    },
  ],
  variants: [
    variant({
      id: 'card-right',
      name: 'Card Right',
      ctaPlacement: 'below-copy',
      motifKey: 'dashboard-right',
      surfaceStyle: 'ui-card',
      aspectLayouts: {
        wide: [
          { slotId: 'brand', bounds: { x: 0.06, y: 0.10, width: 0.20, height: 0.08 }, textAlign: 'left' },
          { slotId: 'badge', bounds: { x: 0.06, y: 0.22, width: 0.22, height: 0.08 }, textAlign: 'left', surface: 'glass', tone: 'light' },
          { slotId: 'headline', bounds: { x: 0.06, y: 0.34, width: 0.38, height: 0.22 }, textAlign: 'left' },
          { slotId: 'subheadline', bounds: { x: 0.06, y: 0.58, width: 0.34, height: 0.14 }, textAlign: 'left' },
          { slotId: 'cta', bounds: { x: 0.06, y: 0.80, width: 0.18, height: 0.10 }, textAlign: 'center', surface: 'solid', tone: 'dark' },
          { slotId: 'visual', bounds: { x: 0.54, y: 0.18, width: 0.36, height: 0.48 }, surface: 'glass', tone: 'dark', styleVariant: 'dashboard-card' },
          { slotId: 'stats', bounds: { x: 0.58, y: 0.70, width: 0.28, height: 0.16 }, surface: 'solid', tone: 'dark' },
        ],
        square: [
          { slotId: 'brand', bounds: { x: 0.08, y: 0.08, width: 0.24, height: 0.08 }, textAlign: 'left' },
          { slotId: 'badge', bounds: { x: 0.08, y: 0.20, width: 0.26, height: 0.08 }, textAlign: 'left', surface: 'glass', tone: 'light' },
          { slotId: 'headline', bounds: { x: 0.08, y: 0.32, width: 0.50, height: 0.18 }, textAlign: 'left' },
          { slotId: 'subheadline', bounds: { x: 0.08, y: 0.52, width: 0.46, height: 0.12 }, textAlign: 'left' },
          { slotId: 'cta', bounds: { x: 0.08, y: 0.70, width: 0.22, height: 0.08 }, textAlign: 'center', surface: 'solid', tone: 'dark' },
          { slotId: 'visual', bounds: { x: 0.56, y: 0.28, width: 0.32, height: 0.30 }, surface: 'glass', tone: 'dark', styleVariant: 'dashboard-card' },
          { slotId: 'stats', bounds: { x: 0.56, y: 0.64, width: 0.32, height: 0.14 }, surface: 'solid', tone: 'dark' },
        ],
        tall: [
          { slotId: 'brand', bounds: { x: 0.10, y: 0.08, width: 0.30, height: 0.06 }, textAlign: 'left' },
          { slotId: 'badge', bounds: { x: 0.10, y: 0.18, width: 0.36, height: 0.06 }, textAlign: 'left', surface: 'glass', tone: 'light' },
          { slotId: 'headline', bounds: { x: 0.10, y: 0.28, width: 0.76, height: 0.14 }, textAlign: 'left' },
          { slotId: 'subheadline', bounds: { x: 0.10, y: 0.44, width: 0.72, height: 0.10 }, textAlign: 'left' },
          { slotId: 'visual', bounds: { x: 0.10, y: 0.58, width: 0.80, height: 0.16 }, surface: 'glass', tone: 'dark', styleVariant: 'dashboard-card' },
          { slotId: 'stats', bounds: { x: 0.10, y: 0.78, width: 0.80, height: 0.10 }, surface: 'solid', tone: 'dark' },
          { slotId: 'cta', bounds: { x: 0.10, y: 0.90, width: 0.30, height: 0.05 }, textAlign: 'center', surface: 'solid', tone: 'dark' },
        ],
      },
    }),
    variant({
      id: 'card-left',
      name: 'Card Left',
      ctaPlacement: 'below-copy',
      motifKey: 'dashboard-left',
      surfaceStyle: 'ui-card',
      aspectLayouts: {
        wide: [
          { slotId: 'visual', bounds: { x: 0.06, y: 0.18, width: 0.36, height: 0.48 }, surface: 'glass', tone: 'dark', styleVariant: 'dashboard-card' },
          { slotId: 'stats', bounds: { x: 0.10, y: 0.70, width: 0.28, height: 0.16 }, surface: 'solid', tone: 'dark' },
          { slotId: 'brand', bounds: { x: 0.56, y: 0.10, width: 0.20, height: 0.08 }, textAlign: 'left' },
          { slotId: 'badge', bounds: { x: 0.56, y: 0.22, width: 0.22, height: 0.08 }, textAlign: 'left', surface: 'glass', tone: 'light' },
          { slotId: 'headline', bounds: { x: 0.56, y: 0.34, width: 0.32, height: 0.22 }, textAlign: 'left' },
          { slotId: 'subheadline', bounds: { x: 0.56, y: 0.58, width: 0.28, height: 0.14 }, textAlign: 'left' },
          { slotId: 'cta', bounds: { x: 0.56, y: 0.80, width: 0.18, height: 0.10 }, textAlign: 'center', surface: 'solid', tone: 'dark' },
        ],
        square: [
          { slotId: 'visual', bounds: { x: 0.08, y: 0.22, width: 0.32, height: 0.30 }, surface: 'glass', tone: 'dark', styleVariant: 'dashboard-card' },
          { slotId: 'stats', bounds: { x: 0.08, y: 0.58, width: 0.32, height: 0.14 }, surface: 'solid', tone: 'dark' },
          { slotId: 'brand', bounds: { x: 0.48, y: 0.08, width: 0.28, height: 0.08 }, textAlign: 'left' },
          { slotId: 'badge', bounds: { x: 0.48, y: 0.20, width: 0.32, height: 0.08 }, textAlign: 'left', surface: 'glass', tone: 'light' },
          { slotId: 'headline', bounds: { x: 0.48, y: 0.34, width: 0.38, height: 0.16 }, textAlign: 'left' },
          { slotId: 'subheadline', bounds: { x: 0.48, y: 0.52, width: 0.34, height: 0.12 }, textAlign: 'left' },
          { slotId: 'cta', bounds: { x: 0.48, y: 0.72, width: 0.22, height: 0.08 }, textAlign: 'center', surface: 'solid', tone: 'dark' },
        ],
        tall: [
          { slotId: 'brand', bounds: { x: 0.10, y: 0.08, width: 0.30, height: 0.06 }, textAlign: 'left' },
          { slotId: 'badge', bounds: { x: 0.10, y: 0.18, width: 0.36, height: 0.06 }, textAlign: 'left', surface: 'glass', tone: 'light' },
          { slotId: 'visual', bounds: { x: 0.10, y: 0.30, width: 0.80, height: 0.16 }, surface: 'glass', tone: 'dark', styleVariant: 'dashboard-card' },
          { slotId: 'headline', bounds: { x: 0.10, y: 0.50, width: 0.76, height: 0.12 }, textAlign: 'left' },
          { slotId: 'subheadline', bounds: { x: 0.10, y: 0.64, width: 0.72, height: 0.10 }, textAlign: 'left' },
          { slotId: 'stats', bounds: { x: 0.10, y: 0.78, width: 0.80, height: 0.10 }, surface: 'solid', tone: 'dark' },
          { slotId: 'cta', bounds: { x: 0.10, y: 0.90, width: 0.30, height: 0.05 }, textAlign: 'center', surface: 'solid', tone: 'dark' },
        ],
      },
    }),
  ],
  repairPolicy: {
    allowScaleDown: true,
    allowCopySwap: true,
    fallbackFamilyIds: ['proof-hero'],
  },
};

export const TEMPLATE_FAMILY_REGISTRY: TemplateFamilyDefinition[] = [
  proofHero,
  splitPanel,
  testimonialStack,
  productCard,
];

export function listTemplateFamilies(): TemplateFamilyDefinition[] {
  return TEMPLATE_FAMILY_REGISTRY;
}

export function getTemplateFamily(familyId: string): TemplateFamilyDefinition {
  const family = TEMPLATE_FAMILY_REGISTRY.find(entry => entry.familyId === familyId);
  if (!family) {
    throw new Error(`Unknown template family: ${familyId}`);
  }
  return family;
}

export function validateTemplateRegistry(registry: TemplateFamilyDefinition[] = TEMPLATE_FAMILY_REGISTRY): string[] {
  const errors: string[] = [];
  const familyIds = new Set<string>();

  for (const family of registry) {
    if (familyIds.has(family.familyId)) {
      errors.push(`Duplicate family id: ${family.familyId}`);
    }
    familyIds.add(family.familyId);

    if (family.variants.length !== 2) {
      errors.push(`${family.familyId} must define exactly 2 variants`);
    }

    if (family.generativeZones.length === 0) {
      errors.push(`${family.familyId} must define at least 1 generative zone`);
    }

    for (const zone of family.generativeZones) {
      if (!family.slots.some(entry => entry.id === zone.boundsRef)) {
        errors.push(`${family.familyId} generative zone ${zone.id} references unknown bounds ref ${zone.boundsRef}`);
      }

      if (zone.prohibitedContent.length === 0) {
        errors.push(`${family.familyId} generative zone ${zone.id} must prohibit text/UI/logos explicitly`);
      }
    }

    for (const variant of family.variants) {
      for (const aspect of ['wide', 'square', 'tall'] as const) {
        const layouts = variant.aspectLayouts[aspect];
        if (!Array.isArray(layouts) || layouts.length === 0) {
          errors.push(`${family.familyId}/${variant.id} is missing ${aspect} layouts`);
          continue;
        }

        for (const slot of layouts) {
          if (!family.slots.some(entry => entry.id === slot.slotId)) {
            errors.push(`${family.familyId}/${variant.id} references unknown slot ${slot.slotId}`);
          }
        }
      }
    }
  }

  return errors;
}
