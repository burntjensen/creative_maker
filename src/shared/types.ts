// Brand profile stored in data/brands/{slug}/brand.json
export interface BrandProfile {
  slug: string;
  name: string;
  description: string;
  logoPath: string;
  colors: BrandColors;
  fonts: string[];
  tone: string;
  callsToAction: string[];
}

export interface BrandColors {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  text: string;
}

// Ad size definitions
export interface AdSize {
  id: string;
  name: string;
  width: number;
  height: number;
  platform: 'google' | 'facebook';
  category: string;
}

export type AspectFamily = 'wide' | 'square' | 'tall';
export type CreativeProcess = 'react-to-image' | 'nano-banana' | 'spec-led';
export type CopyPlacement = 'top-left' | 'top-center' | 'top-right' | 'middle-left' | 'middle-center' | 'middle-right' | 'bottom-left' | 'bottom-center' | 'bottom-right';
export type TextAlignMode = 'left' | 'center';
export type ContentSurface = 'none' | 'gradient' | 'glass' | 'solid';
export type BrandPlacement = 'corner' | 'above-copy' | 'inline-top';
export type CtaPlacement = 'below-copy' | 'inline-footer' | 'inline-top';
export type CopyDensity = 'tight' | 'balanced' | 'open';
export type CtaStyle = 'button' | 'pill' | 'link';
export type CopyRowItem = 'brand' | 'accent' | 'headline' | 'subheadline' | 'cta';
export type CopyRowAlign = 'start' | 'center' | 'end' | 'space-between';
export type CopyZoneDirection = 'row' | 'column';
export type CopyZoneJustify = 'start' | 'center' | 'end' | 'space-between';
export type CopyZoneTextAlign = 'left' | 'center' | 'right';
export type StrictnessLevel = 'low' | 'medium' | 'high';
export type NoveltyTarget = 'low' | 'medium' | 'high';
export type MessageGrammar =
  | 'problem-solution'
  | 'before-after'
  | 'proof-led'
  | 'product-led'
  | 'social-proof'
  | 'comparison'
  | 'other';
export type VariationLevel = 'low' | 'medium' | 'high';
export type NoveltyProfile = 'safe' | 'balanced' | 'bold';
export type TemplateSlotType = 'text' | 'stat' | 'cta' | 'logo' | 'image' | 'ui' | 'ornament' | 'badge';
export type SceneComponentType = 'brand' | 'badge' | 'headline' | 'subheadline' | 'body' | 'cta' | 'stat-blocks' | 'legal' | 'panel' | 'ornament';
export type ScenePriority = 'primary' | 'secondary' | 'supporting';
export type GenerativeZonePurpose = 'background' | 'texture' | 'illustration' | 'ornament';
export type GenerativeZoneDensity = 'sparse' | 'balanced' | 'dense';
export type GenerativeZoneBlendMode = 'normal' | 'screen' | 'overlay' | 'multiply';
export type GenerativeZoneFallbackStyle = 'halo-grid' | 'mesh-wave' | 'quote-ribbon' | 'dashboard-glow' | 'soft-grain';
export type GenerativeLayerTarget = 'panel-underlay' | 'background';
export type GeneratedDecorativeAssetSource = 'cache' | 'gemini' | 'fallback';

export interface CopyRow {
  items: CopyRowItem[];
  align: CopyRowAlign;
}

export interface CopyZone {
  anchor: CopyPlacement;
  items: CopyRowItem[];
  widthRatio: number;
  xOffset: number;
  yOffset: number;
  direction: CopyZoneDirection;
  justify: CopyZoneJustify;
  align: CopyZoneTextAlign;
  surface: ContentSurface;
  density: CopyDensity;
}

export interface CreativeDirection {
  summary: string;
  copyMode: string;
  primaryMessage: string;
  visualDirection: string;
  copyZones: CopyZone[];
  copyPlacement: CopyPlacement;
  textAlign: TextAlignMode;
  contentSurface: ContentSurface;
  brandPlacement: BrandPlacement;
  ctaPlacement: CtaPlacement;
  copyDensity: CopyDensity;
  ctaStyle: CtaStyle;
  copyRows: CopyRow[];
  ctaStrategy: string;
  mustInclude: string[];
  avoid: string[];
}

export interface CreativeIntent {
  campaignGoal: string;
  audience?: string;
  offer?: string;
  messageGrammar: MessageGrammar;
  tone: string[];
  visualMetaphor?: string;
  productUiRequired: boolean;
  textDensity: StrictnessLevel;
  structureStrictness: StrictnessLevel;
  noveltyTarget: NoveltyTarget;
  lockedContent: string[];
  optionalContent: string[];
  referenceSignals: string[];
}

export interface CandidateLayoutFamily {
  familyId: string;
  name: string;
  supportedMessageGrammars: MessageGrammar[];
  supportsProductUi: boolean;
  supportedTextDensity: StrictnessLevel[];
  aspectSupport: AspectFamily[];
  strictness: StrictnessLevel;
  noveltyProfile: NoveltyProfile;
  score?: number;
}

export interface VariationBudget {
  structureVariance: VariationLevel;
  skinVariance: VariationLevel;
  copyVariance: VariationLevel;
  decorativeVariance: VariationLevel;
}

export interface SceneBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SceneTextFitConfig {
  minPx: number;
  maxPx: number;
  maxLines: number;
  lineHeight: number;
  letterSpacing?: number;
}

export interface SceneStatBlock {
  label: string;
  value: string;
}

export interface SceneComponent {
  id: string;
  type: SceneComponentType;
  slot: string;
  priority: ScenePriority;
  locked: boolean;
  bounds: SceneBounds;
  copyKey?: 'headline' | 'subheadline' | 'body' | 'cta' | 'legal';
  textAlign?: CopyZoneTextAlign;
  stackDirection?: CopyZoneDirection;
  surface?: ContentSurface;
  tone?: 'light' | 'dark';
  fit?: SceneTextFitConfig;
  styleVariant?: string;
  linkedTypographyGroupId?: string;
}

export interface SceneGenerativeZone {
  id: string;
  boundsRef: string;
  purpose: GenerativeZonePurpose;
  freedom: StrictnessLevel;
  promptSeed: string;
  allowText: false;
  allowUi: false;
  allowLogos: false;
  density: GenerativeZoneDensity;
  paletteHints: string[];
  prohibitedContent: string[];
  fallbackStyle: GenerativeZoneFallbackStyle;
  opacity: number;
  blendMode: GenerativeZoneBlendMode;
  layerTarget: GenerativeLayerTarget;
}

export interface GeneratedDecorativeAsset {
  zoneId: string;
  boundsRef: string;
  purpose: GenerativeZonePurpose;
  mimeType: string;
  data: string;
  dataUri: string;
  prompt: string;
  source: GeneratedDecorativeAssetSource;
  cacheKey: string;
  width: number;
  height: number;
}

export interface SceneSpec {
  version: '1.0';
  familyId: string;
  variantId: string;
  aspectFamily: AspectFamily;
  content: {
    headline?: string;
    subheadline?: string;
    body?: string;
    cta?: string;
    statBlocks?: SceneStatBlock[];
    badges?: string[];
    legal?: string;
  };
  locks: {
    literalCopy: boolean;
    linkedTypographyGroups: string[];
    protectedComponents: string[];
  };
  motifs: {
    primary?: string;
    secondary?: string;
    density?: 'sparse' | 'balanced' | 'dense';
  };
  styleTokens: {
    paletteId: string;
    typeScaleId: string;
    spacingScaleId: string;
    surfaceStyle?: string;
    iconStyle?: string;
  };
  components: SceneComponent[];
  generativeZones: SceneGenerativeZone[];
}

export interface QaMetrics {
  overflowCount: number;
  overlapCount: number;
  contrastFailures: number;
  missingComponentCount: number;
  literalCopyFidelity: number;
}

export interface QaReport {
  passed: boolean;
  errors: string[];
  warnings: string[];
  metrics: QaMetrics;
}

export interface TemplateSlotConstraint {
  copyKey?: 'headline' | 'subheadline' | 'body' | 'cta' | 'legal';
  fit?: SceneTextFitConfig;
  textAlign?: CopyZoneTextAlign;
  surface?: ContentSurface;
  tone?: 'light' | 'dark';
  maxChars?: number;
  requiredStatCount?: number;
}

export interface TemplateSlotDefinition {
  id: string;
  type: TemplateSlotType;
  required: boolean;
  constraints: TemplateSlotConstraint;
}

export interface TypographyGroupDefinition {
  id: string;
  slotIds: string[];
  lockStyle: boolean;
  lockSize: boolean;
}

export interface TemplateGenerativeZoneDefinition {
  id: string;
  boundsRef: string;
  purpose: GenerativeZonePurpose;
  freedom: StrictnessLevel;
  density: GenerativeZoneDensity;
  promptSeed: string;
  prohibitedContent: string[];
  fallbackStyle: GenerativeZoneFallbackStyle;
  opacity: number;
  blendMode: GenerativeZoneBlendMode;
  layerTarget: GenerativeLayerTarget;
}

export interface TemplateVariantLayout {
  slotId: string;
  bounds: SceneBounds;
  surface?: ContentSurface;
  tone?: 'light' | 'dark';
  textAlign?: CopyZoneTextAlign;
  stackDirection?: CopyZoneDirection;
  styleVariant?: string;
}

export interface TemplateVariantDefinition {
  id: string;
  name: string;
  ctaPlacement: CtaPlacement;
  motifKey: string;
  surfaceStyle: string;
  aspectLayouts: Record<AspectFamily, TemplateVariantLayout[]>;
}

export interface TemplateFamilyDefinition {
  familyId: string;
  name: string;
  supportedMessageGrammars: MessageGrammar[];
  supportedAspectFamilies: AspectFamily[];
  supportsProductUi: boolean;
  defaultStrictness: StrictnessLevel;
  supportedTextDensity: StrictnessLevel[];
  noveltyProfile: NoveltyProfile;
  slots: TemplateSlotDefinition[];
  typographyGroups: TypographyGroupDefinition[];
  generativeZones: TemplateGenerativeZoneDefinition[];
  variants: [TemplateVariantDefinition, TemplateVariantDefinition];
  repairPolicy: {
    allowScaleDown: boolean;
    allowCopySwap: boolean;
    fallbackFamilyIds: string[];
  };
}

export interface VariationHistoryEntry {
  familyId: string;
  variantId: string;
  messageGrammar: MessageGrammar;
  ctaPlacement: CtaPlacement;
  motifKey: string;
  headlineFingerprint: string;
  createdAt: string;
}

// Job-level timing info
export interface JobTiming {
  startedAt: number;
  creativeDirectionMs?: number;
  templateValidationMs?: number;
  copyGenerationMs?: number;
  backgroundGenerationMs?: number;
  renderingMs?: number;
  qaMs?: number;
  repairMs?: number;
  totalMs?: number;
}

// Queue statistics snapshot
export interface QueueStats {
  browser?: { size: number; pending: number };
  satori: { size: number; pending: number };
  puppeteer: { size: number; pending: number };
  composition?: { size: number; pending: number };
}

// Renderer usage summary
export interface RendererStats {
  browserCount?: number;
  satoriCount: number;
  puppeteerCount: number;
  failedCount: number;
}

// Generation job
export interface GenerationJob {
  id: string;
  brandSlug: string;
  uploadId?: string;
  description: string;
  creativeProcess: CreativeProcess;
  pipelineMode?: 'spec-led';
  adSizes: AdSize[];
  variationCount: number;
  status: 'pending' | 'generating_template' | 'generating_variants' | 'rendering' | 'complete' | 'failed';
  error?: string;
  createdAt: string;
  timing?: JobTiming;
  rendererStats?: RendererStats;
  creativeIntent?: CreativeIntent;
  qaSummary?: QaReport;
  selectedFamilyIds?: string[];
  selectedVariantIds?: string[];
}

// A single copy variation rendered through the shared template
export interface CopyVariant {
  index: number;
  headline: string;
  subheadline: string;
  ctaText: string;
  rationale?: string;
}

// Shared template metadata for a generation job
export interface BaseTemplate {
  summary: string;
  layoutStyle: string;
  visualDirection: string;
  tone: string;
}

// Timing info for a single variation
export interface VariationTiming {
  startedAt?: number;
  transformMs?: number;
  assetGenerationMs?: number;
  renderMs?: number;
  writeMs?: number;
  totalMs?: number;
}

// A single variation result
export interface Variation {
  index: number;
  copyVariant: CopyVariant;
  adSize: AdSize;
  code: string;
  imagePath?: string;
  status: 'pending' | 'generating' | 'rendering' | 'success' | 'failed';
  error?: string;
  renderer?: 'satori' | 'puppeteer';
  timing?: VariationTiming;
  familyId?: string;
  variantId?: string;
  sceneSpec?: SceneSpec;
  qaReport?: QaReport;
  generatedAssets?: GeneratedDecorativeAsset[];
}

// SSE event types
export type SSEEvent =
  | { type: 'phase'; phase: string; status: string; count?: number }
  | { type: 'variation_started'; index: number; total: number }
  | { type: 'variation_code_generated'; index: number }
  | { type: 'variation_rendered'; index: number; adSize: string; imagePath: string }
  | { type: 'variation_failed'; index: number; error: string; retryable: boolean }
  | { type: 'job_failed'; error: string }
  | { type: 'batch_complete'; jobId: string; successCount: number; failureCount: number };

// API request/response types
export interface GenerateRequest {
  brandSlug: string;
  uploadId?: string;
  description?: string;
  creativeProcess?: CreativeProcess;
  adSizeIds: string[];
  variationCount: number;
}

export interface GenerateResponse {
  jobId: string;
}

export interface BrandDoc {
  filename: string;
  size: number;
  type: 'md' | 'pdf';
  uploadedAt: string;
}
