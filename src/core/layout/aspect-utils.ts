import type { AdSize, AspectFamily } from '../../shared/types';

export function getAspectFamily(adSize: AdSize): AspectFamily {
  const ratio = adSize.width / adSize.height;
  if (ratio > 1.4) return 'wide';
  if (ratio < 0.7) return 'tall';
  return 'square';
}

export function getAspectFamilies(adSizes: AdSize[]): AspectFamily[] {
  return Array.from(new Set(adSizes.map(getAspectFamily)));
}

export function selectMasterSizesByAspectFamily(adSizes: AdSize[]): Map<AspectFamily, AdSize> {
  const groups = new Map<AspectFamily, AdSize[]>();

  for (const size of adSizes) {
    const family = getAspectFamily(size);
    const list = groups.get(family) || [];
    list.push(size);
    groups.set(family, list);
  }

  const masters = new Map<AspectFamily, AdSize>();
  for (const [family, sizes] of groups) {
    const master = [...sizes].sort((left, right) => (right.width * right.height) - (left.width * left.height))[0];
    masters.set(family, master);
  }

  return masters;
}

export function sortAdSizesByComplexity(adSizes: AdSize[]): AdSize[] {
  return [...adSizes].sort((left, right) => {
    const leftRatio = left.width / left.height;
    const rightRatio = right.width / right.height;
    const leftScore = Math.abs(leftRatio - 1);
    const rightScore = Math.abs(rightRatio - 1);

    if (leftScore !== rightScore) {
      return rightScore - leftScore;
    }

    return (left.width * left.height) - (right.width * right.height);
  });
}
