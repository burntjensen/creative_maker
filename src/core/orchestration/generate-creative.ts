import fs from 'node:fs';
import path from 'node:path';
import type {
  AdSize,
  BrandProfile,
  CopyVariant,
  CreativeDirection,
  CreativeIntent,
  CtaPlacement,
  QaReport,
  RendererStats,
  Variation,
  VariationHistoryEntry,
  VariationTiming,
} from '../../shared/types';
import { generateCopyVariants } from '../../server/services/claude';
import { interpretInput } from '../intent/interpret-input';
import { deriveSlotBudgets, normalizeCandidateToBudgets, scoreCopyCandidate } from '../layout/fit-engine';
import { selectCandidateFamilies, selectVariantId } from '../layout/family-selector';
import { getAspectFamily } from '../layout/aspect-utils';
import { compileSceneSpec } from '../layout/scene-compiler';
import { getTemplateFamily } from '../layout/template-registry';
import { buildRepairAttempts } from '../qa/repair-loop';
import { renderScene } from '../render/browser-renderer';
import { appendVariationHistory, loadVariationHistory, normalizeHeadlineFingerprint } from '../variation/history-store';
import { calculateVariationBudget } from '../variation/variation-budget';
import type { GenerationState } from './job-types';

type ReferenceImage = {
  referenceImageBase64?: string;
  referenceImageMediaType?: string;
};

function emit(state: GenerationState, event: import('../../shared/types').SSEEvent) {
  for (const listener of state.listeners) {
    try {
      listener(event);
    } catch {
      // Listener cleanup is handled by the SSE route.
    }
  }
}

async function loadReferenceImage(uploadId?: string): Promise<ReferenceImage> {
  if (!uploadId) {
    return {};
  }

  const uploadDir = path.resolve(process.cwd(), 'uploads');
  const files = await fs.promises.readdir(uploadDir);
  const uploadFile = files.find(file => file.startsWith(uploadId));

  if (!uploadFile) {
    return {};
  }

  const filePath = path.join(uploadDir, uploadFile);
  const buffer = await fs.promises.readFile(filePath);
  const ext = path.extname(uploadFile).toLowerCase();
  const referenceImageMediaType = ext === '.png'
    ? 'image/png'
    : ext === '.webp'
      ? 'image/webp'
      : 'image/jpeg';

  return {
    referenceImageBase64: buffer.toString('base64'),
    referenceImageMediaType,
  };
}

function loadLogoBase64(brand: BrandProfile): string | null {
  if (!brand.logoPath) return null;
  const logoPath = path.resolve(process.cwd(), 'data', 'brands', brand.slug, brand.logoPath);
  if (!fs.existsSync(logoPath)) return null;
  const buffer = fs.readFileSync(logoPath);
  const ext = path.extname(logoPath).toLowerCase();
  const mime = ext === '.png' ? 'image/png' : ext === '.svg' ? 'image/svg+xml' : 'image/jpeg';
  return `data:${mime};base64,${buffer.toString('base64')}`;
}

function toLegacyCreativeDirection(intent: CreativeIntent, brand: BrandProfile): CreativeDirection {
  const ctaPlacement: CtaPlacement = intent.productUiRequired ? 'inline-footer' : 'below-copy';

  return {
    summary: intent.campaignGoal,
    copyMode: intent.messageGrammar,
    primaryMessage: intent.offer || intent.campaignGoal || brand.description,
    visualDirection: intent.referenceSignals.join(', ') || `${brand.name} branded scene`,
    copyZones: [],
    copyPlacement: intent.productUiRequired ? 'middle-left' : 'bottom-left',
    textAlign: intent.structureStrictness === 'high' ? 'left' : 'center',
    contentSurface: intent.productUiRequired ? 'glass' : 'gradient',
    brandPlacement: 'above-copy',
    ctaPlacement,
    copyDensity: intent.textDensity === 'high' ? 'tight' : intent.textDensity === 'medium' ? 'balanced' : 'open',
    ctaStyle: intent.productUiRequired ? 'pill' : 'button',
    copyRows: [],
    ctaStrategy: brand.callsToAction[0] || 'Learn More',
    mustInclude: intent.lockedContent,
    avoid: [],
  };
}

function extractSubject(intent: CreativeIntent, brand: BrandProfile): string {
  const source = intent.offer || intent.campaignGoal || brand.description || brand.name;
  const words = source.split(/\s+/).filter(Boolean).slice(0, 6);
  return words.length ? words.join(' ') : brand.name;
}

function buildHeuristicCopyVariant(opts: {
  brand: BrandProfile;
  intent: CreativeIntent;
  variationIndex: number;
  candidateIndex: number;
}): CopyVariant {
  const subject = extractSubject(opts.intent, opts.brand);
  const ctas = opts.brand.callsToAction.length ? opts.brand.callsToAction : ['Learn More', 'Get Started', 'Book Demo'];
  const tones = [
    `${subject} without the busywork`,
    `A clearer path to ${subject.toLowerCase()}`,
    `Proof that ${subject.toLowerCase()} can scale`,
    `${subject} built for real teams`,
  ];
  const proofHeads = [
    `Show the proof behind ${subject}`,
    `Turn results into momentum`,
    `Make ${subject.toLowerCase()} easier to trust`,
    `See the lift, not the guesswork`,
  ];
  const productHeads = [
    `${subject} in one clear view`,
    `The faster way to run ${subject.toLowerCase()}`,
    `A product card built for action`,
    `Everything your team needs in one place`,
  ];
  const testimonialHeads = [
    `Why teams stay with ${subject}`,
    `What customers say about ${subject}`,
    `A testimonial that feels earned`,
    `The proof customers repeat`,
  ];

  const headlines = opts.intent.messageGrammar === 'proof-led'
    ? proofHeads
    : opts.intent.productUiRequired
      ? productHeads
      : opts.intent.messageGrammar === 'social-proof'
        ? testimonialHeads
        : tones;

  const supporting = [
    opts.intent.campaignGoal,
    opts.brand.description,
    `Built for ${opts.intent.audience || 'growing teams'}`,
    `Structured to stay readable across every format`,
  ].map(value => value.trim()).filter(Boolean);

  const headline = headlines[(opts.variationIndex + opts.candidateIndex) % headlines.length];
  const subheadline = supporting[(opts.variationIndex * 2 + opts.candidateIndex) % supporting.length];
  const ctaText = ctas[(opts.variationIndex + opts.candidateIndex) % ctas.length];

  return {
    index: (opts.variationIndex * 3) + opts.candidateIndex,
    headline,
    subheadline,
    ctaText,
    rationale: `${opts.intent.messageGrammar} candidate ${opts.candidateIndex + 1}`,
  };
}

async function buildCopyCandidateSets(opts: {
  brand: BrandProfile;
  intent: CreativeIntent;
  description: string;
  referenceImageBase64?: string;
  referenceImageMediaType?: string;
  variationCount: number;
  adSizes: AdSize[];
}): Promise<CopyVariant[][]> {
  try {
    const variants = await generateCopyVariants({
      brand: opts.brand,
      description: opts.description,
      creativeDirection: toLegacyCreativeDirection(opts.intent, opts.brand),
      referenceImageBase64: opts.referenceImageBase64,
      referenceImageMediaType: opts.referenceImageMediaType,
      variationCount: opts.variationCount * 3,
      adSizes: opts.adSizes,
    });

    const grouped: CopyVariant[][] = [];
    for (let index = 0; index < opts.variationCount; index++) {
      grouped.push(variants.slice(index * 3, (index * 3) + 3));
    }
    return grouped;
  } catch (error) {
    console.warn('Falling back to heuristic copy generation:', error);
    return Array.from({ length: opts.variationCount }, (_, variationIndex) => (
      Array.from({ length: 3 }, (_, candidateIndex) => buildHeuristicCopyVariant({
        brand: opts.brand,
        intent: opts.intent,
        variationIndex,
        candidateIndex,
      }))
    ));
  }
}

async function writeRenderedVariation(opts: {
  outputDir: string;
  jobId: string;
  variation: Variation;
  buffer: Buffer;
}): Promise<void> {
  const filename = `variation-${String(opts.variation.index + 1).padStart(3, '0')}-${opts.variation.adSize.width}x${opts.variation.adSize.height}.png`;
  const filePath = path.join(opts.outputDir, filename);
  await fs.promises.writeFile(filePath, opts.buffer);
  opts.variation.imagePath = `/api/output/${opts.jobId}/${filename}`;
}

function createVariationHistoryEntry(opts: {
  familyId: string;
  variantId: string;
  messageGrammar: CreativeIntent['messageGrammar'];
  ctaPlacement: CtaPlacement;
  motifKey: string;
  headline: string;
}): VariationHistoryEntry {
  return {
    familyId: opts.familyId,
    variantId: opts.variantId,
    messageGrammar: opts.messageGrammar,
    ctaPlacement: opts.ctaPlacement,
    motifKey: opts.motifKey,
    headlineFingerprint: normalizeHeadlineFingerprint(opts.headline),
    createdAt: new Date().toISOString(),
  };
}

function buildGroupVariations(state: GenerationState, groupIndex: number): Variation[] {
  return state.job.adSizes.map((adSize, sizeIndex) => {
    const index = (groupIndex * state.job.adSizes.length) + sizeIndex;
    const variation: Variation = {
      index,
      copyVariant: {
        index: groupIndex,
        headline: '',
        subheadline: '',
        ctaText: '',
      },
      adSize,
      code: '',
      status: 'pending',
      timing: {},
    };

    state.variations.push(variation);
    return variation;
  });
}

async function attemptVariationGroup(opts: {
  state: GenerationState;
  outputDir: string;
  variations: Variation[];
  attemptFamilyId: string;
  attemptVariantId: string;
  candidateSet: CopyVariant[];
  description: string;
  variationBudget: ReturnType<typeof calculateVariationBudget>;
  logoBase64: string | null;
}): Promise<{
  success: boolean;
  copyVariant?: CopyVariant;
  qaReport?: QaReport;
  familyId: string;
  variantId: string;
  motifKey: string;
  ctaPlacement: CtaPlacement;
  assetGenerationMsTotal: number;
  error?: string;
}> {
  const family = getTemplateFamily(opts.attemptFamilyId);
  const variant = family.variants.find(entry => entry.id === opts.attemptVariantId) || family.variants[0];
  const aspectFamilies = Array.from(new Set(opts.variations.map(variation => getAspectFamily(variation.adSize))));
  const budgets = deriveSlotBudgets(family, aspectFamilies);
  const candidates = [...opts.candidateSet]
    .map(candidate => normalizeCandidateToBudgets(candidate, budgets))
    .sort((left, right) => scoreCopyCandidate(right, budgets) - scoreCopyCandidate(left, budgets));

  let lastError = 'No copy candidates available';
  let assetGenerationMsTotal = 0;

  for (const candidate of candidates) {
    const renderResults: Array<{
      variation: Variation;
      timing: VariationTiming;
      sceneSpec: ReturnType<typeof compileSceneSpec>;
      result: Awaited<ReturnType<typeof renderScene>>;
    }> = [];

    let failed = false;
    for (const variation of opts.variations) {
      variation.status = 'rendering';
      variation.copyVariant = candidate;
      variation.familyId = family.familyId;
      variation.variantId = variant.id;
      emit(opts.state, { type: 'variation_code_generated', index: variation.index });

      const startedAt = Date.now();
      const timing: VariationTiming = {
        startedAt,
      };
      const sceneSpec = compileSceneSpec({
        family,
        variant,
        aspectFamily: getAspectFamily(variation.adSize),
        brand: opts.state.brand,
        intent: opts.state.creativeIntent!,
        copy: candidate,
        description: opts.description,
        variationBudget: opts.variationBudget,
      });

      timing.transformMs = Date.now() - startedAt;
      const renderStart = Date.now();
      const result = await renderScene({
        adSize: variation.adSize,
        brand: opts.state.brand,
        scene: sceneSpec,
        logoDataUri: opts.logoBase64,
      });
      assetGenerationMsTotal += result.assetGenerationMs || 0;
      timing.renderMs = Date.now() - renderStart;
      timing.assetGenerationMs = result.assetGenerationMs;
      timing.totalMs = Date.now() - startedAt;

      renderResults.push({
        variation,
        timing,
        sceneSpec,
        result,
      });

      if (!result.success || !result.buffer) {
        failed = true;
        lastError = result.error || result.qaReport.errors.join('; ') || 'Render failed';
        break;
      }
    }

    if (failed) {
      continue;
    }

    let groupQaReport: QaReport | undefined;
    for (const entry of renderResults) {
      const writeStart = Date.now();
      await writeRenderedVariation({
        outputDir: opts.outputDir,
        jobId: opts.state.job.id,
        variation: entry.variation,
        buffer: entry.result.buffer!,
      });
      entry.timing.writeMs = Date.now() - writeStart;
      entry.timing.totalMs = Date.now() - (entry.timing.startedAt || Date.now());
      entry.variation.timing = entry.timing;
      entry.variation.sceneSpec = entry.sceneSpec;
      entry.variation.qaReport = entry.result.qaReport;
      entry.variation.generatedAssets = entry.result.generatedAssets;
      entry.variation.copyVariant = candidate;
      entry.variation.familyId = family.familyId;
      entry.variation.variantId = variant.id;
      entry.variation.renderer = 'puppeteer';
      entry.variation.status = 'success';
      groupQaReport = entry.result.qaReport;

      emit(opts.state, {
        type: 'variation_rendered',
        index: entry.variation.index,
        adSize: `${entry.variation.adSize.width}x${entry.variation.adSize.height}`,
        imagePath: entry.variation.imagePath!,
      });
    }

    return {
      success: true,
      copyVariant: candidate,
      qaReport: groupQaReport,
      familyId: family.familyId,
      variantId: variant.id,
      motifKey: variant.motifKey,
      ctaPlacement: variant.ctaPlacement,
      assetGenerationMsTotal,
    };
  }

  return {
    success: false,
    familyId: family.familyId,
    variantId: variant.id,
    motifKey: variant.motifKey,
    ctaPlacement: variant.ctaPlacement,
    assetGenerationMsTotal,
    error: lastError,
  };
}

export async function runSpecLedGeneration(state: GenerationState): Promise<void> {
  const { job, brand } = state;
  const outputDir = path.resolve(process.cwd(), 'output', job.id);
  await fs.promises.mkdir(outputDir, { recursive: true });

  const timing = job.timing!;
  const rendererStats = job.rendererStats as RendererStats;
  const logoBase64 = loadLogoBase64(brand);

  emit(state, { type: 'phase', phase: 'template', status: 'started' });
  job.status = 'generating_template';
  const intentStart = Date.now();
  const { referenceImageBase64, referenceImageMediaType } = await loadReferenceImage(job.uploadId);
  const intent = await interpretInput({
    brand,
    description: job.description,
    referenceImageBase64,
    referenceImageMediaType,
  });
  timing.creativeDirectionMs = Date.now() - intentStart;
  state.creativeIntent = intent;
  job.creativeIntent = intent;
  job.pipelineMode = 'spec-led';
  emit(state, { type: 'phase', phase: 'template', status: 'complete' });

  emit(state, { type: 'phase', phase: 'variants', status: 'started' });
  job.status = 'generating_variants';
  const copyStart = Date.now();
  const variationBudget = calculateVariationBudget(intent);
  const candidateSets = await buildCopyCandidateSets({
    brand,
    intent,
    description: job.description,
    referenceImageBase64,
    referenceImageMediaType,
    variationCount: job.variationCount,
    adSizes: job.adSizes,
  });
  timing.copyGenerationMs = Date.now() - copyStart;
  emit(state, { type: 'phase', phase: 'variants', status: 'complete', count: candidateSets.length });

  job.status = 'rendering';
  emit(state, { type: 'phase', phase: 'rendering', status: 'started' });

  const renderStart = Date.now();
  const totalVariations = job.variationCount * job.adSizes.length;
  const history = await loadVariationHistory(job.brandSlug);
  const historyToPersist: VariationHistoryEntry[] = [];
  const currentJobFamilyIds: string[] = [];
  const selectedVariantIds: string[] = [];
  let successCount = 0;
  let failureCount = 0;

  for (let groupIndex = 0; groupIndex < job.variationCount; groupIndex++) {
    const groupVariations = buildGroupVariations(state, groupIndex);
    for (const variation of groupVariations) {
      variation.status = 'generating';
      emit(state, { type: 'variation_started', index: variation.index, total: totalVariations });
    }

    const rankedFamilies = selectCandidateFamilies({
      intent,
      adSizes: job.adSizes,
      history: [...history, ...historyToPersist],
      currentJobFamilyIds,
    });

    if (!rankedFamilies.length) {
      const error = 'No eligible template families matched the brief';
      for (const variation of groupVariations) {
        variation.status = 'failed';
        variation.error = error;
        emit(state, { type: 'variation_failed', index: variation.index, error, retryable: false });
        failureCount += 1;
        rendererStats.failedCount += 1;
      }
      continue;
    }

    const selectedFamily = getTemplateFamily(rankedFamilies[0].familyId);
    const selectedVariantId = selectVariantId({
      family: selectedFamily,
      history: [...history, ...historyToPersist],
      variationIndex: groupIndex,
    });

    const repairAttempts = buildRepairAttempts({
      selectedFamily,
      selectedVariantId,
      rankedFamilies,
    });

    let finalResult: Awaited<ReturnType<typeof attemptVariationGroup>> | null = null;
    for (const attempt of repairAttempts) {
      finalResult = await attemptVariationGroup({
        state,
        outputDir,
        variations: groupVariations,
        attemptFamilyId: attempt.family.familyId,
        attemptVariantId: attempt.variant.id,
        candidateSet: candidateSets[groupIndex] || [],
        description: job.description,
        variationBudget,
        logoBase64,
      });
      timing.backgroundGenerationMs = (timing.backgroundGenerationMs || 0) + finalResult.assetGenerationMsTotal;

      if (finalResult.success) {
        break;
      }
    }

    if (finalResult?.success && finalResult.copyVariant && finalResult.qaReport) {
      state.copyVariants.push(finalResult.copyVariant);
      currentJobFamilyIds.push(finalResult.familyId);
      selectedVariantIds.push(finalResult.variantId);
      historyToPersist.push(createVariationHistoryEntry({
        familyId: finalResult.familyId,
        variantId: finalResult.variantId,
        messageGrammar: intent.messageGrammar,
        ctaPlacement: finalResult.ctaPlacement,
        motifKey: finalResult.motifKey,
        headline: finalResult.copyVariant.headline,
      }));

      for (const variation of groupVariations) {
        successCount += 1;
        rendererStats.puppeteerCount += 1;
        rendererStats.browserCount = (rendererStats.browserCount || 0) + 1;
      }

      job.selectedFamilyIds = [...new Set([...(job.selectedFamilyIds || []), finalResult.familyId])];
      job.selectedVariantIds = [...new Set([...(job.selectedVariantIds || []), finalResult.variantId])];
      job.qaSummary = finalResult.qaReport;
      continue;
    }

    const error = finalResult?.error || 'Failed to satisfy layout constraints';
    for (const variation of groupVariations) {
      variation.status = 'failed';
      variation.error = error;
      emit(state, { type: 'variation_failed', index: variation.index, error, retryable: false });
      failureCount += 1;
      rendererStats.failedCount += 1;
    }
  }

  timing.renderingMs = Date.now() - renderStart;
  timing.totalMs = Date.now() - timing.startedAt;
  await appendVariationHistory(job.brandSlug, historyToPersist);

  job.status = failureCount === totalVariations ? 'failed' : 'complete';
  if (job.status === 'failed') {
    job.error = state.variations.find(variation => variation.error)?.error || 'Generation failed';
    emit(state, { type: 'job_failed', error: job.error });
  }

  emit(state, {
    type: 'batch_complete',
    jobId: job.id,
    successCount,
    failureCount,
  });
}
