import type {
  AspectFamily,
  CopyVariant,
  TemplateFamilyDefinition,
  TemplateSlotDefinition,
} from '../../shared/types';

export interface SlotBudgets {
  headlineMaxChars: number;
  subheadlineMaxChars: number;
  bodyMaxChars: number;
  ctaMaxChars: number;
}

function trimText(text: string, maxChars: number): string {
  const normalized = text.trim().replace(/\s+/g, ' ');
  if (normalized.length <= maxChars) return normalized;

  const sliced = normalized.slice(0, Math.max(0, maxChars - 1));
  const safeBreak = sliced.lastIndexOf(' ');
  const base = safeBreak > Math.floor(maxChars * 0.6) ? sliced.slice(0, safeBreak) : sliced;
  return `${base.trim()}…`;
}

function slotBudget(slot: TemplateSlotDefinition, fallback: number): number {
  return slot.constraints.maxChars || fallback;
}

export function deriveSlotBudgets(
  family: TemplateFamilyDefinition,
  _aspectFamilies: AspectFamily[]
): SlotBudgets {
  const headline = family.slots.find(slot => slot.id === 'headline');
  const subheadline = family.slots.find(slot => slot.id === 'subheadline');
  const body = family.slots.find(slot => slot.id === 'body');
  const cta = family.slots.find(slot => slot.id === 'cta');

  return {
    headlineMaxChars: headline ? slotBudget(headline, 68) : 68,
    subheadlineMaxChars: subheadline ? slotBudget(subheadline, 120) : 120,
    bodyMaxChars: body ? slotBudget(body, 160) : 160,
    ctaMaxChars: cta ? slotBudget(cta, 24) : 24,
  };
}

export function normalizeCandidateToBudgets(copy: CopyVariant, budgets: SlotBudgets): CopyVariant {
  return {
    ...copy,
    headline: trimText(copy.headline, budgets.headlineMaxChars),
    subheadline: trimText(copy.subheadline, budgets.subheadlineMaxChars),
    ctaText: trimText(copy.ctaText, budgets.ctaMaxChars),
  };
}

export function scoreCopyCandidate(copy: CopyVariant, budgets: SlotBudgets): number {
  let score = 100;

  if (!copy.headline.trim()) score -= 100;
  if (!copy.subheadline.trim()) score -= 40;
  if (!copy.ctaText.trim()) score -= 80;

  score -= Math.max(0, copy.headline.length - budgets.headlineMaxChars) * 2;
  score -= Math.max(0, copy.subheadline.length - budgets.subheadlineMaxChars);
  score -= Math.max(0, copy.ctaText.length - budgets.ctaMaxChars) * 3;

  return score;
}
