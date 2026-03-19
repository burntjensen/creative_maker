import type { CreativeIntent, VariationBudget } from '../../shared/types';

export function calculateVariationBudget(intent: CreativeIntent): VariationBudget {
  if (intent.noveltyTarget === 'high') {
    return {
      structureVariance: 'medium',
      skinVariance: 'high',
      copyVariance: 'high',
      decorativeVariance: 'high',
    };
  }

  if (intent.noveltyTarget === 'medium') {
    return {
      structureVariance: 'medium',
      skinVariance: 'medium',
      copyVariance: 'medium',
      decorativeVariance: 'medium',
    };
  }

  return {
    structureVariance: 'low',
    skinVariance: 'low',
    copyVariance: 'medium',
    decorativeVariance: 'low',
  };
}
