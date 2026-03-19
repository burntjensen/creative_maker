import type {
  AdSize,
  CandidateLayoutFamily,
  CreativeIntent,
  StrictnessLevel,
  TemplateFamilyDefinition,
  VariationHistoryEntry,
} from '../../shared/types';
import { getAspectFamilies } from './aspect-utils';
import { listTemplateFamilies } from './template-registry';

function levelRank(value: StrictnessLevel): number {
  return value === 'high' ? 3 : value === 'medium' ? 2 : 1;
}

function noveltyRank(value: TemplateFamilyDefinition['noveltyProfile']): number {
  return value === 'bold' ? 3 : value === 'balanced' ? 2 : 1;
}

function grammarScore(family: TemplateFamilyDefinition, intent: CreativeIntent): number {
  return family.supportedMessageGrammars.includes(intent.messageGrammar) ? 30 : 0;
}

function productUiScore(family: TemplateFamilyDefinition, intent: CreativeIntent): number {
  if (intent.productUiRequired) {
    return family.supportsProductUi ? 20 : -1000;
  }
  return family.supportsProductUi ? 0 : 20;
}

function aspectScore(family: TemplateFamilyDefinition, adSizes: AdSize[]): number {
  const aspects = getAspectFamilies(adSizes);
  const supported = aspects.filter(aspect => family.supportedAspectFamilies.includes(aspect));
  if (supported.length === aspects.length) return 15;
  if (supported.length > 0) return 6;
  return -1000;
}

function textDensityScore(family: TemplateFamilyDefinition, intent: CreativeIntent): number {
  return family.supportedTextDensity.includes(intent.textDensity) ? 15 : 0;
}

function strictnessScore(family: TemplateFamilyDefinition, intent: CreativeIntent): number {
  const diff = Math.abs(levelRank(family.defaultStrictness) - levelRank(intent.structureStrictness));
  return diff === 0 ? 10 : diff === 1 ? 4 : 0;
}

function noveltyScore(family: TemplateFamilyDefinition, intent: CreativeIntent): number {
  const diff = Math.abs(noveltyRank(family.noveltyProfile) - levelRank(intent.noveltyTarget));
  return diff === 0 ? 10 : diff === 1 ? 5 : 0;
}

function historyPenalty(
  family: TemplateFamilyDefinition,
  history: VariationHistoryEntry[],
  currentJobFamilyIds: string[]
): number {
  let penalty = 0;
  const recent = history.slice(-5);
  if (recent.some(entry => entry.familyId === family.familyId)) {
    penalty -= 20;
  }

  const usedInJob = currentJobFamilyIds.includes(family.familyId);
  const unusedEligibleRemain = currentJobFamilyIds.length < listTemplateFamilies().length;
  if (usedInJob && unusedEligibleRemain) {
    penalty -= 10;
  }

  return penalty;
}

export function scoreFamily(opts: {
  family: TemplateFamilyDefinition;
  intent: CreativeIntent;
  adSizes: AdSize[];
  history: VariationHistoryEntry[];
  currentJobFamilyIds: string[];
}): number {
  return (
    grammarScore(opts.family, opts.intent) +
    productUiScore(opts.family, opts.intent) +
    aspectScore(opts.family, opts.adSizes) +
    textDensityScore(opts.family, opts.intent) +
    strictnessScore(opts.family, opts.intent) +
    noveltyScore(opts.family, opts.intent) +
    historyPenalty(opts.family, opts.history, opts.currentJobFamilyIds)
  );
}

export function selectCandidateFamilies(opts: {
  intent: CreativeIntent;
  adSizes: AdSize[];
  history: VariationHistoryEntry[];
  currentJobFamilyIds: string[];
  registry?: TemplateFamilyDefinition[];
}): CandidateLayoutFamily[] {
  const registry = opts.registry || listTemplateFamilies();

  return registry
    .map(family => ({
      familyId: family.familyId,
      name: family.name,
      supportedMessageGrammars: family.supportedMessageGrammars,
      supportsProductUi: family.supportsProductUi,
      supportedTextDensity: family.supportedTextDensity,
      aspectSupport: family.supportedAspectFamilies,
      strictness: family.defaultStrictness,
      noveltyProfile: family.noveltyProfile,
      score: scoreFamily({
        family,
        intent: opts.intent,
        adSizes: opts.adSizes,
        history: opts.history,
        currentJobFamilyIds: opts.currentJobFamilyIds,
      }),
    }))
    .filter(family => (family.score || 0) > -500)
    .sort((left, right) => (right.score || 0) - (left.score || 0));
}

export function selectVariantId(opts: {
  family: TemplateFamilyDefinition;
  history: VariationHistoryEntry[];
  variationIndex: number;
}): string {
  const recent = opts.history.slice(-5);
  const [primary, alternate] = opts.family.variants;
  const primaryUsed = recent.some(entry => entry.familyId === opts.family.familyId && entry.variantId === primary.id);
  const alternateUsed = recent.some(entry => entry.familyId === opts.family.familyId && entry.variantId === alternate.id);

  if (primaryUsed && !alternateUsed) return alternate.id;
  if (alternateUsed && !primaryUsed) return primary.id;
  return opts.variationIndex % 2 === 0 ? primary.id : alternate.id;
}
