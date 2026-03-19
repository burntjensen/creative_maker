import type {
  CandidateLayoutFamily,
  TemplateFamilyDefinition,
  TemplateVariantDefinition,
} from '../../shared/types';
import { getTemplateFamily } from '../layout/template-registry';

export interface RepairAttempt {
  family: TemplateFamilyDefinition;
  variant: TemplateVariantDefinition;
  reason: 'fit-adjustment' | 'variant-fallback' | 'family-fallback';
}

export function buildRepairAttempts(opts: {
  selectedFamily: TemplateFamilyDefinition;
  selectedVariantId: string;
  rankedFamilies: CandidateLayoutFamily[];
}): RepairAttempt[] {
  const primaryVariant = opts.selectedFamily.variants.find(variant => variant.id === opts.selectedVariantId) || opts.selectedFamily.variants[0];
  const alternateVariant = opts.selectedFamily.variants.find(variant => variant.id !== primaryVariant.id) || opts.selectedFamily.variants[0];

  const attempts: RepairAttempt[] = [
    {
      family: opts.selectedFamily,
      variant: primaryVariant,
      reason: 'fit-adjustment',
    },
    {
      family: opts.selectedFamily,
      variant: alternateVariant,
      reason: 'variant-fallback',
    },
  ];

  const nextFamily = opts.rankedFamilies
    .map(entry => getTemplateFamily(entry.familyId))
    .find(family => family.familyId !== opts.selectedFamily.familyId);

  if (nextFamily) {
    attempts.push({
      family: nextFamily,
      variant: nextFamily.variants[0],
      reason: 'family-fallback',
    });
  }

  return attempts;
}
