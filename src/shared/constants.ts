import type { AdSize } from './types';

export const AD_SIZES: AdSize[] = [
  // Google Display Network
  { id: 'gdn-300x250', name: 'Medium Rectangle', width: 300, height: 250, platform: 'google', category: 'Rectangle' },
  { id: 'gdn-728x90', name: 'Leaderboard', width: 728, height: 90, platform: 'google', category: 'Leaderboard' },
  { id: 'gdn-160x600', name: 'Wide Skyscraper', width: 160, height: 600, platform: 'google', category: 'Skyscraper' },
  { id: 'gdn-320x50', name: 'Mobile Banner', width: 320, height: 50, platform: 'google', category: 'Mobile' },
  { id: 'gdn-320x100', name: 'Large Mobile Banner', width: 320, height: 100, platform: 'google', category: 'Mobile' },
  { id: 'gdn-970x250', name: 'Billboard', width: 970, height: 250, platform: 'google', category: 'Leaderboard' },

  // Facebook / Meta
  { id: 'fb-1080x1080', name: 'Feed Square', width: 1080, height: 1080, platform: 'facebook', category: 'Feed' },
  { id: 'fb-1080x1350', name: 'Feed Portrait', width: 1080, height: 1350, platform: 'facebook', category: 'Feed' },
  { id: 'fb-1080x1920', name: 'Stories', width: 1080, height: 1920, platform: 'facebook', category: 'Stories' },
];

export const DEFAULT_VARIATION_COUNT = 50;

export const SUPPORTED_DOC_TYPES = ['.md', '.pdf'] as const;

export const SUPPORTED_IMAGE_TYPES = ['.jpg', '.jpeg', '.png'] as const;
