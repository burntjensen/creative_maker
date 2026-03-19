import crypto from 'node:crypto';
import type {
  AdSize,
  BrandProfile,
  GeneratedDecorativeAsset,
  SceneGenerativeZone,
  SceneSpec,
} from '../../shared/types';

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function normalizeHex(value: string, fallback: string): string {
  const normalized = value.trim();
  return /^#[0-9a-f]{3}$/i.test(normalized) || /^#[0-9a-f]{6}$/i.test(normalized) ? normalized : fallback;
}

function hexToRgb(hex: string): [number, number, number] {
  const normalized = normalizeHex(hex, '#0C1B54').replace('#', '');
  const expanded = normalized.length === 3
    ? normalized.split('').map(char => `${char}${char}`).join('')
    : normalized;
  const value = Number.parseInt(expanded, 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function rgba(hex: string, alpha: number): string {
  const [red, green, blue] = hexToRgb(hex);
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}

function createSeed(input: string): number {
  return Number.parseInt(crypto.createHash('sha256').update(input).digest('hex').slice(0, 8), 16);
}

function seededRandom(seed: number) {
  let current = seed >>> 0;
  return () => {
    current = (1664525 * current + 1013904223) >>> 0;
    return current / 0xffffffff;
  };
}

export function resolveZonePixelBounds(opts: {
  scene: SceneSpec;
  zone: SceneGenerativeZone;
  adSize: AdSize;
}): { width: number; height: number } {
  const component = opts.scene.components.find(entry => entry.id === opts.zone.boundsRef || entry.slot === opts.zone.boundsRef);
  if (!component) {
    throw new Error(`Scene ${opts.scene.familyId}/${opts.scene.variantId} is missing zone bounds ref ${opts.zone.boundsRef}`);
  }

  return {
    width: Math.max(160, Math.round(component.bounds.width * opts.adSize.width)),
    height: Math.max(160, Math.round(component.bounds.height * opts.adSize.height)),
  };
}

export function buildGenerativeZonePrompt(opts: {
  brand: BrandProfile;
  scene: SceneSpec;
  zone: SceneGenerativeZone;
  adSize: AdSize;
}): string {
  const { brand, scene, zone, adSize } = opts;
  const bounds = resolveZonePixelBounds({ scene, zone, adSize });
  const densityInstruction = zone.density === 'dense'
    ? 'rich layered detail'
    : zone.density === 'balanced'
      ? 'moderate layered detail'
      : 'sparse negative-space-forward detail';

  return [
    `Create a decorative ${zone.purpose} ingredient for a bounded ad region.`,
    `Brand: ${brand.name}. Tone: ${brand.tone}.`,
    `Family: ${scene.familyId}. Variant: ${scene.variantId}. Aspect: ${scene.aspectFamily}.`,
    `Prompt seed: ${zone.promptSeed}.`,
    `Canvas: ${bounds.width}x${bounds.height}.`,
    `Palette hints: ${zone.paletteHints.join(', ')}.`,
    `Visual density: ${densityInstruction}. Freedom: ${zone.freedom}.`,
    `Motif: ${scene.motifs.primary || 'abstract brand motif'}${scene.motifs.secondary ? ` with ${scene.motifs.secondary}` : ''}.`,
    `Safety constraints: no text, no letters, no numbers, no UI, no buttons, no logos, no watermarks.`,
    `Explicitly avoid: ${zone.prohibitedContent.join(', ')}.`,
    'Return a decorative layer only, suitable to sit under structured copy inside a fixed layout slot.',
  ].join(' ');
}

function buildGradientMesh(opts: {
  width: number;
  height: number;
  primary: string;
  secondary: string;
  accent: string;
  random: () => number;
}): string {
  const circles = Array.from({ length: 4 }, (_, index) => {
    const radius = (Math.min(opts.width, opts.height) * (0.20 + (opts.random() * 0.18))).toFixed(2);
    const x = (opts.width * (0.12 + (opts.random() * 0.76))).toFixed(2);
    const y = (opts.height * (0.12 + (opts.random() * 0.76))).toFixed(2);
    const color = [opts.primary, opts.secondary, opts.accent][index % 3];
    return `<circle cx="${x}" cy="${y}" r="${radius}" fill="${rgba(color, 0.26)}" />`;
  }).join('');

  return `
    <defs>
      <linearGradient id="mesh-fill" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${rgba(opts.primary, 0.32)}" />
        <stop offset="100%" stop-color="${rgba(opts.secondary, 0.16)}" />
      </linearGradient>
      <filter id="mesh-blur"><feGaussianBlur stdDeviation="${Math.max(18, Math.min(opts.width, opts.height) * 0.04)}" /></filter>
    </defs>
    <rect width="${opts.width}" height="${opts.height}" fill="url(#mesh-fill)" opacity="0.45" />
    <g filter="url(#mesh-blur)">${circles}</g>
  `;
}

function buildHaloGrid(opts: {
  width: number;
  height: number;
  primary: string;
  secondary: string;
  accent: string;
}): string {
  const ringCount = 3;
  const rings = Array.from({ length: ringCount }, (_, index) => {
    const inset = (index + 1) * Math.min(opts.width, opts.height) * 0.08;
    return `<ellipse cx="${opts.width * 0.56}" cy="${opts.height * 0.46}" rx="${(opts.width * 0.36) - inset}" ry="${(opts.height * 0.32) - inset}" fill="none" stroke="${rgba(index === 1 ? opts.accent : opts.secondary, 0.34)}" stroke-width="2" />`;
  }).join('');
  const columns = Array.from({ length: 5 }, (_, index) => {
    const x = ((opts.width / 6) * (index + 1)).toFixed(2);
    return `<line x1="${x}" y1="0" x2="${x}" y2="${opts.height}" stroke="${rgba(opts.primary, 0.18)}" stroke-width="1" />`;
  }).join('');

  return `
    <defs>
      <radialGradient id="halo-glow" cx="60%" cy="40%" r="60%">
        <stop offset="0%" stop-color="${rgba(opts.accent, 0.34)}" />
        <stop offset="60%" stop-color="${rgba(opts.secondary, 0.16)}" />
        <stop offset="100%" stop-color="rgba(255,255,255,0)" />
      </radialGradient>
    </defs>
    <rect width="${opts.width}" height="${opts.height}" fill="${rgba(opts.primary, 0.18)}" />
    <rect width="${opts.width}" height="${opts.height}" fill="url(#halo-glow)" />
    <g>${columns}</g>
    <g>${rings}</g>
  `;
}

function buildQuoteRibbon(opts: {
  width: number;
  height: number;
  primary: string;
  secondary: string;
  accent: string;
}): string {
  const h = opts.height;
  const w = opts.width;

  return `
    <defs>
      <linearGradient id="ribbon-fill" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${rgba(opts.secondary, 0.30)}" />
        <stop offset="100%" stop-color="${rgba(opts.primary, 0.22)}" />
      </linearGradient>
    </defs>
    <rect width="${w}" height="${h}" fill="${rgba(opts.primary, 0.14)}" />
    <path d="M ${w * 0.04} ${h * 0.72} C ${w * 0.24} ${h * 0.32}, ${w * 0.58} ${h * 0.94}, ${w * 0.96} ${h * 0.28}" stroke="url(#ribbon-fill)" stroke-width="${Math.max(28, w * 0.08)}" fill="none" stroke-linecap="round" opacity="0.9" />
    <path d="M ${w * 0.10} ${h * 0.22} C ${w * 0.34} ${h * 0.02}, ${w * 0.70} ${h * 0.44}, ${w * 0.90} ${h * 0.14}" stroke="${rgba(opts.accent, 0.24)}" stroke-width="${Math.max(18, w * 0.05)}" fill="none" stroke-linecap="round" />
  `;
}

function buildDashboardGlow(opts: {
  width: number;
  height: number;
  primary: string;
  secondary: string;
  accent: string;
  random: () => number;
}): string {
  const cards = Array.from({ length: 5 }, (_, index) => {
    const cardWidth = opts.width * (0.18 + (opts.random() * 0.14));
    const cardHeight = opts.height * (0.16 + (opts.random() * 0.20));
    const x = opts.width * (0.06 + ((index % 3) * 0.28));
    const y = opts.height * (0.08 + (Math.floor(index / 3) * 0.34));
    return `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${cardWidth.toFixed(2)}" height="${cardHeight.toFixed(2)}" rx="18" fill="${rgba(index % 2 === 0 ? opts.secondary : opts.accent, 0.18)}" stroke="${rgba('#ffffff', 0.12)}" />`;
  }).join('');

  return `
    <defs>
      <linearGradient id="dash-sheen" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${rgba(opts.primary, 0.28)}" />
        <stop offset="100%" stop-color="${rgba(opts.secondary, 0.16)}" />
      </linearGradient>
    </defs>
    <rect width="${opts.width}" height="${opts.height}" fill="url(#dash-sheen)" />
    ${cards}
    <circle cx="${opts.width * 0.78}" cy="${opts.height * 0.24}" r="${Math.min(opts.width, opts.height) * 0.18}" fill="${rgba(opts.accent, 0.22)}" />
  `;
}

function buildSoftGrain(opts: {
  width: number;
  height: number;
  primary: string;
  secondary: string;
  random: () => number;
}): string {
  const dots = Array.from({ length: 60 }, () => {
    const x = (opts.random() * opts.width).toFixed(2);
    const y = (opts.random() * opts.height).toFixed(2);
    const radius = (1 + (opts.random() * 2.8)).toFixed(2);
    const color = opts.random() > 0.5 ? opts.primary : opts.secondary;
    return `<circle cx="${x}" cy="${y}" r="${radius}" fill="${rgba(color, 0.10)}" />`;
  }).join('');

  return `
    <rect width="${opts.width}" height="${opts.height}" fill="${rgba(opts.primary, 0.10)}" />
    ${dots}
  `;
}

export function createFallbackDecorativeAsset(opts: {
  brand: BrandProfile;
  scene: SceneSpec;
  zone: SceneGenerativeZone;
  adSize: AdSize;
  prompt: string;
  cacheKey: string;
}): GeneratedDecorativeAsset {
  const { brand, scene, zone, adSize, prompt, cacheKey } = opts;
  const bounds = resolveZonePixelBounds({ scene, zone, adSize });
  const primary = normalizeHex(brand.colors.primary, '#0C1B54');
  const secondary = normalizeHex(brand.colors.secondary, '#18A9E7');
  const accent = normalizeHex(brand.colors.accent, '#F59E0B');
  const random = seededRandom(createSeed(`${cacheKey}:${zone.id}:${scene.variantId}`));

  let body = '';
  switch (zone.fallbackStyle) {
    case 'halo-grid':
      body = buildHaloGrid({ width: bounds.width, height: bounds.height, primary, secondary, accent });
      break;
    case 'quote-ribbon':
      body = buildQuoteRibbon({ width: bounds.width, height: bounds.height, primary, secondary, accent });
      break;
    case 'dashboard-glow':
      body = buildDashboardGlow({ width: bounds.width, height: bounds.height, primary, secondary, accent, random });
      break;
    case 'soft-grain':
      body = buildSoftGrain({ width: bounds.width, height: bounds.height, primary, secondary, random });
      break;
    case 'mesh-wave':
    default:
      body = buildGradientMesh({ width: bounds.width, height: bounds.height, primary, secondary, accent, random });
      break;
  }

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${bounds.width}" height="${bounds.height}" viewBox="0 0 ${bounds.width} ${bounds.height}" fill="none">
      <rect width="${bounds.width}" height="${bounds.height}" rx="${clamp(Math.round(Math.min(bounds.width, bounds.height) * 0.08), 16, 42)}" fill="transparent" />
      ${body}
    </svg>
  `.trim();

  const data = Buffer.from(svg, 'utf-8').toString('base64');
  const mimeType = 'image/svg+xml';

  return {
    zoneId: zone.id,
    boundsRef: zone.boundsRef,
    purpose: zone.purpose,
    mimeType,
    data,
    dataUri: `data:${mimeType};base64,${data}`,
    prompt,
    source: 'fallback',
    cacheKey,
    width: bounds.width,
    height: bounds.height,
  };
}
