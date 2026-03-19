import PQueue from 'p-queue';
import type { Page } from 'puppeteer';
import type {
  AdSize,
  BrandProfile,
  GeneratedDecorativeAsset,
  QaMetrics,
  QaReport,
  SceneComponent,
  SceneGenerativeZone,
  SceneSpec,
} from '../../shared/types';
import { generateDecorativeAssets } from '../assets/generated-asset-service';
import { buildQaReport } from '../qa/deterministic-checks';
import { getBrowser } from '../../renderer/puppeteer-renderer';

export interface BrowserRenderJob {
  adSize: AdSize;
  brand: BrandProfile;
  scene: SceneSpec;
  logoDataUri?: string | null;
  generatedAssets?: GeneratedDecorativeAsset[];
}

export interface BrowserRenderResult {
  success: boolean;
  buffer?: Buffer;
  qaReport: QaReport;
  error?: string;
  repairApplied?: boolean;
  assetGenerationMs?: number;
  generatedAssets?: GeneratedDecorativeAsset[];
}

const browserQueue = new PQueue({ concurrency: 2 });

function normalizePresenceText(value: string): string {
  return value.toLowerCase().replace(/\s+/g, ' ').trim();
}

export function isRequiredComponentMissing(opts: {
  type: string;
  textContent: string;
  hasLoadedImage?: boolean;
}): boolean {
  if (opts.type === 'panel') {
    return false;
  }

  if (opts.type === 'brand' && opts.hasLoadedImage) {
    return false;
  }

  return normalizePresenceText(opts.textContent) === '';
}

function normalizeHex(value: string, fallback: string): string {
  const normalized = value.trim();
  return /^#[0-9a-f]{3}$/i.test(normalized) || /^#[0-9a-f]{6}$/i.test(normalized) ? normalized : fallback;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function hexToRgb(hex: string): string {
  const normalized = normalizeHex(hex, '#0C1B54').replace('#', '');
  const expanded = normalized.length === 3
    ? normalized.split('').map(char => `${char}${char}`).join('')
    : normalized;
  const value = Number.parseInt(expanded, 16);
  return `${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}`;
}

function getPalette(scene: SceneSpec, brand: BrandProfile) {
  const primary = normalizeHex(brand.colors.primary, '#0C1B54');
  const secondary = normalizeHex(brand.colors.secondary, '#18A9E7');
  const accent = normalizeHex(brand.colors.accent, '#F59E0B');
  const background = normalizeHex(brand.colors.background, '#F7F4EE');
  const text = normalizeHex(brand.colors.text, '#111111');

  switch (scene.styleTokens.paletteId) {
    case 'accent-contrast':
      return {
        canvas: `linear-gradient(135deg, ${accent} 0%, ${primary} 100%)`,
        panel: 'rgba(255,255,255,0.16)',
        panelSolid: '#F8F5EF',
        panelDark: primary,
        textLight: '#ffffff',
        textDark: text,
        accent,
        secondary,
        background,
      };
    case 'brand-contrast':
      return {
        canvas: `linear-gradient(135deg, ${primary} 0%, ${secondary} 100%)`,
        panel: 'rgba(255,255,255,0.16)',
        panelSolid: '#F8F5EF',
        panelDark: primary,
        textLight: '#ffffff',
        textDark: text,
        accent,
        secondary,
        background,
      };
    case 'accent-soft':
      return {
        canvas: `linear-gradient(135deg, ${background} 0%, rgba(${hexToRgb(accent)},0.22) 100%)`,
        panel: 'rgba(255,255,255,0.76)',
        panelSolid: '#ffffff',
        panelDark: primary,
        textLight: '#ffffff',
        textDark: text,
        accent,
        secondary,
        background,
      };
    case 'brand-deep':
      return {
        canvas: `linear-gradient(135deg, ${primary} 0%, rgba(${hexToRgb(secondary)},0.86) 100%)`,
        panel: 'rgba(255,255,255,0.14)',
        panelSolid: '#ffffff',
        panelDark: primary,
        textLight: '#ffffff',
        textDark: text,
        accent,
        secondary,
        background,
      };
    default:
      return {
        canvas: `linear-gradient(135deg, ${primary} 0%, ${background} 100%)`,
        panel: 'rgba(255,255,255,0.14)',
        panelSolid: '#ffffff',
        panelDark: primary,
        textLight: '#ffffff',
        textDark: text,
        accent,
        secondary,
        background,
      };
  }
}

function renderPanelShell(styleVariant = ''): string {
  if (styleVariant.includes('divider-vertical')) {
    return '<div class="panel-shell divider divider-vertical"></div>';
  }

  if (styleVariant.includes('divider-horizontal')) {
    return '<div class="panel-shell divider divider-horizontal"></div>';
  }

  if (styleVariant.includes('dashboard-card')) {
    return `
      <div class="panel-shell dashboard-card">
        <div class="dashboard-top">
          <span></span><span></span><span></span>
        </div>
        <div class="dashboard-chart">
          <div></div><div></div><div></div><div></div>
        </div>
        <div class="dashboard-grid">
          <div></div><div></div><div></div>
        </div>
      </div>
    `;
  }

  if (styleVariant.includes('stack-card') || styleVariant.includes('spotlight-card')) {
    return `
      <div class="panel-shell quote-card ${escapeHtml(styleVariant)}">
        <div class="quote-mark">"</div>
        <div class="quote-lines">
          <span></span><span></span><span></span>
        </div>
      </div>
    `;
  }

  return `
    <div class="panel-shell visual-panel ${escapeHtml(styleVariant)}">
      <div class="visual-ring ring-one"></div>
      <div class="visual-ring ring-two"></div>
      <div class="visual-bar"></div>
    </div>
  `;
}

function renderTextComponent(component: SceneComponent, text: string, tag: 'div' | 'h1' | 'p' | 'span'): string {
  const fitAttrs = component.fit
    ? `data-fit-target="true" data-min-px="${component.fit.minPx}" data-max-px="${component.fit.maxPx}" data-max-lines="${component.fit.maxLines}" data-line-height="${component.fit.lineHeight}" data-expected="${escapeHtml(text)}" data-linked-group="${component.linkedTypographyGroupId || ''}"`
    : `data-expected="${escapeHtml(text)}"`;

  return `
    <div class="content-wrap">
      <${tag} class="fit-target ${component.type}" ${fitAttrs}>${escapeHtml(text)}</${tag}>
    </div>
  `;
}

function renderGeneratedAssetLayer(opts: {
  zone?: SceneGenerativeZone;
  asset?: GeneratedDecorativeAsset;
}): string {
  if (!opts.zone || !opts.asset) {
    return '';
  }

  return `
    <div
      class="generated-asset-layer purpose-${opts.zone.purpose} blend-${opts.zone.blendMode} target-${opts.zone.layerTarget}"
      style="--zone-opacity:${opts.zone.opacity}"
      data-zone-id="${escapeHtml(opts.zone.id)}"
      data-zone-source="${escapeHtml(opts.asset.source)}"
    >
      <img src="${opts.asset.dataUri.replace(/"/g, '&quot;')}" alt="" aria-hidden="true" class="generated-asset" />
    </div>
  `;
}

function renderComponent(opts: {
  component: SceneComponent;
  scene: SceneSpec;
  brand: BrandProfile;
  logoDataUri?: string | null;
  asset?: GeneratedDecorativeAsset;
  zone?: SceneGenerativeZone;
}): string {
  const { component, scene, brand, logoDataUri, asset, zone } = opts;
  const style = [
    `left:${component.bounds.x * 100}%`,
    `top:${component.bounds.y * 100}%`,
    `width:${component.bounds.width * 100}%`,
    `height:${component.bounds.height * 100}%`,
    `text-align:${component.textAlign || 'left'}`,
  ].join(';');

  let inner = '';
  const assetLayer = renderGeneratedAssetLayer({ zone, asset });
  if (component.type === 'brand') {
    inner = logoDataUri
      ? `<div class="content-wrap brand-wrap"><img src="${logoDataUri.replace(/"/g, '&quot;')}" alt="${escapeHtml(brand.name)} logo" class="brand-logo" /></div>`
      : `<div class="content-wrap brand-wrap"><span class="brand-name" data-expected="${escapeHtml(brand.name)}">${escapeHtml(brand.name)}</span></div>`;
  } else if (component.type === 'badge') {
    const badge = scene.content.badges?.[0] || '';
    inner = badge ? renderTextComponent(component, badge, 'span') : '';
  } else if (component.type === 'headline') {
    inner = renderTextComponent(component, scene.content.headline || '', 'h1');
  } else if (component.type === 'subheadline') {
    inner = renderTextComponent(component, scene.content.subheadline || '', 'p');
  } else if (component.type === 'body') {
    inner = renderTextComponent(component, scene.content.body || '', 'p');
  } else if (component.type === 'cta') {
    inner = `
      <div class="content-wrap cta-wrap">
        <button class="cta-button fit-target" data-fit-target="true" data-min-px="${component.fit?.minPx || 12}" data-max-px="${component.fit?.maxPx || 18}" data-max-lines="1" data-line-height="1" data-expected="${escapeHtml(scene.content.cta || '')}" data-linked-group="${component.linkedTypographyGroupId || ''}">
          ${escapeHtml(scene.content.cta || '')}
        </button>
      </div>
    `;
  } else if (component.type === 'stat-blocks') {
    const stats = scene.content.statBlocks || [];
    inner = `
      <div class="content-wrap stat-wrap">
        ${stats.map(stat => `
          <div class="stat-item">
            <span class="stat-value">${escapeHtml(stat.value)}</span>
            <span class="stat-label">${escapeHtml(stat.label)}</span>
          </div>
        `).join('')}
      </div>
    `;
  } else if (component.type === 'panel') {
    inner = `${assetLayer}${renderPanelShell(component.styleVariant)}`;
  } else {
    inner = '<div class="content-wrap"></div>';
  }

  if (component.type !== 'panel' && assetLayer) {
    inner = `${assetLayer}${inner}`;
  }

  return `
    <section
      class="scene-component type-${component.type} surface-${component.surface || 'none'} tone-${component.tone || 'light'}${assetLayer ? ' with-generated-asset' : ''}"
      data-track="${component.type !== 'panel'}"
      data-component-id="${component.id}"
      data-type="${component.type}"
      data-surface="${component.surface || 'none'}"
      data-tone="${component.tone || 'light'}"
      data-required="${component.locked ? 'true' : 'false'}"
      style="${style}"
    >
      ${inner}
    </section>
  `;
}

function buildSceneHtml(job: BrowserRenderJob): string {
  const palette = getPalette(job.scene, job.brand);
  const sizeScale = Math.max(0.72, Math.min(1.08, Math.min(job.adSize.width, job.adSize.height) / 480));
  const zoneByBoundsRef = new Map(job.scene.generativeZones.map(zone => [zone.boundsRef, zone]));
  const assetByBoundsRef = new Map((job.generatedAssets || []).map(asset => [asset.boundsRef, asset]));
  const components = [...job.scene.components].sort((left, right) => {
    if (left.type === 'panel' && right.type !== 'panel') return -1;
    if (left.type !== 'panel' && right.type === 'panel') return 1;
    return 0;
  });
  const componentMarkup = components.map(component => renderComponent({
    component,
    scene: job.scene,
    brand: job.brand,
    logoDataUri: job.logoDataUri,
    asset: assetByBoundsRef.get(component.id) || assetByBoundsRef.get(component.slot),
    zone: zoneByBoundsRef.get(component.id) || zoneByBoundsRef.get(component.slot),
  })).join('');

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    :root {
      --canvas:${palette.canvas};
      --panel:${palette.panel};
      --panel-solid:${palette.panelSolid};
      --panel-dark:${palette.panelDark};
      --panel-dark-rgb:${hexToRgb(palette.panelDark)};
      --text-light:${palette.textLight};
      --text-dark:${palette.textDark};
      --accent:${palette.accent};
      --secondary:${palette.secondary};
      --background:${palette.background};
      --size-scale:${sizeScale};
      --component-padding-scale:1;
      --panel-gap-scale:1;
    }
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      width: ${job.adSize.width}px;
      height: ${job.adSize.height}px;
      overflow: hidden;
      background: transparent;
      font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    }
    body.compact-mode {
      --component-padding-scale:0.86;
      --panel-gap-scale:0.88;
    }
    #scene-root {
      position: relative;
      width: ${job.adSize.width}px;
      height: ${job.adSize.height}px;
      overflow: hidden;
      background: var(--canvas);
      border-radius: ${Math.max(0, Math.round(Math.min(job.adSize.width, job.adSize.height) * 0.02))}px;
      color: var(--text-light);
      isolation: isolate;
    }
    .background-layer {
      position: absolute;
      inset: 0;
      overflow: hidden;
      pointer-events: none;
    }
    .shape {
      position: absolute;
      border-radius: 999px;
      filter: blur(0);
      opacity: 0.5;
    }
    .shape-a {
      width: 44%;
      height: 44%;
      top: -12%;
      right: -10%;
      background: radial-gradient(circle, rgba(${hexToRgb(palette.accent)},0.88) 0%, rgba(${hexToRgb(palette.accent)},0) 72%);
    }
    .shape-b {
      width: 36%;
      height: 36%;
      bottom: -12%;
      left: -8%;
      background: radial-gradient(circle, rgba(${hexToRgb(palette.secondary)},0.68) 0%, rgba(${hexToRgb(palette.secondary)},0) 72%);
    }
    .shape-c {
      width: 72%;
      height: 72%;
      inset: auto auto -24% 28%;
      background: radial-gradient(circle, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0) 72%);
    }
    .scene-component {
      position: absolute;
      display: flex;
      align-items: stretch;
      justify-content: stretch;
      overflow: hidden;
      border-radius: ${Math.max(12, Math.round(Math.min(job.adSize.width, job.adSize.height) * 0.03))}px;
    }
    .scene-component.with-generated-asset {
      isolation: isolate;
    }
    .generated-asset-layer {
      position: absolute;
      inset: 0;
      overflow: hidden;
      z-index: 0;
      border-radius: inherit;
      pointer-events: none;
    }
    .generated-asset {
      width: 100%;
      height: 100%;
      display: block;
      object-fit: cover;
      opacity: var(--zone-opacity, 0.9);
      filter: saturate(1.04) contrast(1.02);
    }
    .generated-asset-layer.purpose-texture .generated-asset {
      filter: saturate(1.02) contrast(1.04) blur(0.4px);
    }
    .generated-asset-layer.blend-screen .generated-asset {
      mix-blend-mode: screen;
    }
    .generated-asset-layer.blend-overlay .generated-asset {
      mix-blend-mode: overlay;
    }
    .generated-asset-layer.blend-multiply .generated-asset {
      mix-blend-mode: multiply;
    }
    .scene-component.surface-none {
      background: transparent;
      border: none;
      box-shadow: none;
      backdrop-filter: none;
    }
    .scene-component.surface-glass {
      background: var(--panel);
      border: 1px solid rgba(255,255,255,0.16);
      box-shadow: 0 20px 50px rgba(0,0,0,0.18);
      backdrop-filter: blur(18px);
    }
    .scene-component.surface-glass.tone-light {
      background: rgba(var(--panel-dark-rgb), 0.52);
      color: var(--text-light);
      border: 1px solid rgba(255,255,255,0.14);
    }
    .scene-component.surface-glass.tone-dark {
      background: rgba(255,255,255,0.84);
      color: var(--text-dark);
      border: 1px solid rgba(var(--panel-dark-rgb), 0.08);
    }
    .scene-component.surface-solid {
      background: var(--panel-solid);
      color: var(--text-dark);
      box-shadow: 0 18px 48px rgba(0,0,0,0.18);
    }
    .scene-component.surface-solid.tone-light {
      background: var(--panel-dark);
      color: var(--text-light);
    }
    .scene-component.surface-solid.tone-dark {
      background: var(--panel-solid);
      color: var(--text-dark);
    }
    .scene-component.surface-gradient {
      border: 1px solid rgba(255,255,255,0.12);
    }
    .scene-component.surface-gradient.tone-light {
      background-color: rgba(var(--panel-dark-rgb), 0.24);
      background-image: linear-gradient(135deg, rgba(var(--panel-dark-rgb), 0.74) 0%, rgba(var(--panel-dark-rgb), 0.14) 100%);
      color: var(--text-light);
    }
    .scene-component.surface-gradient.tone-dark {
      background-color: rgba(255,255,255,0.82);
      background-image: linear-gradient(135deg, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.28) 100%);
      color: var(--text-dark);
    }
    .scene-component.tone-dark {
      color: var(--text-dark);
    }
    .content-wrap, .panel-shell {
      width: 100%;
      height: 100%;
      min-width: 0;
      min-height: 0;
      overflow: hidden;
      padding: calc(16px * var(--size-scale) * var(--component-padding-scale));
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: calc(12px * var(--size-scale) * var(--panel-gap-scale));
      position: relative;
      z-index: 1;
    }
    .type-brand .content-wrap,
    .type-badge .content-wrap {
      justify-content: center;
      padding: calc(10px * var(--size-scale) * var(--component-padding-scale)) calc(14px * var(--size-scale) * var(--component-padding-scale));
    }
    .brand-wrap {
      align-items: flex-start;
      justify-content: center;
    }
    .brand-logo {
      max-width: 100%;
      max-height: 100%;
      object-fit: contain;
      display: block;
    }
    .brand-name {
      font-size: 0.92rem;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
    }
    .type-badge {
      align-items: center;
    }
    .type-badge .fit-target {
      font-size: 0.82rem;
      line-height: 1.1;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }
    .type-headline .fit-target {
      margin: 0;
      display: block;
      max-width: 100%;
      max-height: 100%;
      font-weight: 800;
      line-height: 1.02;
      letter-spacing: -0.04em;
      overflow-wrap: anywhere;
      text-wrap: balance;
    }
    .type-subheadline .fit-target,
    .type-body .fit-target {
      margin: 0;
      display: block;
      max-width: 100%;
      max-height: 100%;
      font-weight: 500;
      line-height: 1.24;
      overflow-wrap: anywhere;
    }
    .type-headline .content-wrap,
    .type-subheadline .content-wrap,
    .type-body .content-wrap {
      justify-content: flex-start;
    }
    .type-body .fit-target {
      font-style: italic;
    }
    .scene-component.surface-none.tone-light .fit-target,
    .scene-component.surface-none.tone-light .brand-name {
      text-shadow: 0 6px 20px rgba(0,0,0,0.34);
    }
    .cta-wrap {
      align-items: center;
      justify-content: center;
      padding: calc(8px * var(--size-scale) * var(--component-padding-scale));
    }
    .cta-button {
      width: 100%;
      height: 100%;
      border: none;
      border-radius: 999px;
      background: linear-gradient(135deg, var(--accent) 0%, rgba(${hexToRgb(palette.accent)},0.78) 100%);
      color: var(--text-dark);
      font-weight: 800;
      cursor: default;
      padding: 0;
      white-space: nowrap;
    }
    .stat-wrap {
      flex-direction: row;
      align-items: stretch;
      justify-content: space-between;
      gap: calc(12px * var(--size-scale) * var(--panel-gap-scale));
    }
    .stat-item {
      flex: 1 1 0;
      min-width: 0;
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 6px;
      padding: calc(10px * var(--size-scale) * var(--component-padding-scale));
      border-radius: 18px;
      background: rgba(255,255,255,0.12);
    }
    .stat-value {
      font-size: calc(1.28rem * var(--size-scale));
      font-weight: 800;
      line-height: 1;
    }
    .stat-label {
      font-size: calc(0.78rem * var(--size-scale));
      line-height: 1.15;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      opacity: 0.8;
    }
    .panel-shell {
      position: relative;
      background: linear-gradient(180deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.02) 100%);
      border: 1px solid rgba(255,255,255,0.12);
    }
    .divider {
      padding: 0;
      background: linear-gradient(135deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.02) 100%);
      border: none;
      box-shadow: none;
    }
    .dashboard-card .dashboard-top,
    .dashboard-card .dashboard-grid,
    .dashboard-card .dashboard-chart {
      display: flex;
      gap: 8px;
      width: 100%;
    }
    .dashboard-top span,
    .dashboard-grid div,
    .dashboard-chart div,
    .quote-lines span,
    .visual-bar {
      display: block;
      border-radius: 999px;
      background: rgba(255,255,255,0.22);
    }
    .dashboard-top span {
      height: 10px;
      flex: 1;
    }
    .dashboard-chart {
      align-items: flex-end;
      flex: 1;
    }
    .dashboard-chart div {
      flex: 1;
      min-height: 22%;
    }
    .dashboard-chart div:nth-child(2) { min-height: 46%; }
    .dashboard-chart div:nth-child(3) { min-height: 72%; }
    .dashboard-chart div:nth-child(4) { min-height: 56%; }
    .dashboard-grid div {
      height: 16px;
      flex: 1;
    }
    .quote-card {
      justify-content: flex-start;
      gap: calc(14px * var(--size-scale) * var(--panel-gap-scale));
    }
    .quote-mark {
      font-size: calc(4rem * var(--size-scale));
      line-height: 1;
      color: rgba(255,255,255,0.30);
    }
    .quote-lines {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .quote-lines span:nth-child(1) { width: 92%; height: 12px; }
    .quote-lines span:nth-child(2) { width: 84%; height: 12px; }
    .quote-lines span:nth-child(3) { width: 62%; height: 12px; }
    .visual-panel {
      align-items: center;
      justify-content: center;
    }
    .visual-ring {
      position: absolute;
      inset: auto;
      border-radius: 999px;
      border: 1px solid rgba(255,255,255,0.18);
    }
    .ring-one {
      width: 78%;
      height: 78%;
    }
    .ring-two {
      width: 54%;
      height: 54%;
    }
    .visual-bar {
      width: 52%;
      height: 14px;
    }
  </style>
</head>
<body>
  <main id="scene-root">
    <div class="background-layer">
      <div class="shape shape-a"></div>
      <div class="shape shape-b"></div>
      <div class="shape shape-c"></div>
    </div>
    ${componentMarkup}
  </main>
</body>
</html>
  `;
}

export async function renderScene(job: BrowserRenderJob): Promise<BrowserRenderResult> {
  return browserQueue.add(async () => {
    const pageQaFallback = buildQaReport({
      metrics: {
        overflowCount: 1,
        overlapCount: 0,
        contrastFailures: 0,
        missingComponentCount: 0,
        literalCopyFidelity: 1,
      },
    });

    let page: Page | null = null;
    try {
      const assetStart = Date.now();
      const generatedAssets = job.scene.generativeZones.length > 0
        ? await generateDecorativeAssets({
            brand: job.brand,
            scene: job.scene,
            adSize: job.adSize,
          })
        : [];
      const assetGenerationMs = Date.now() - assetStart;

      const browser = await getBrowser();
      page = await browser.newPage();
      await page.setViewport({
        width: job.adSize.width,
        height: job.adSize.height,
        deviceScaleFactor: 2,
      });

      await page.setContent(buildSceneHtml({
        ...job,
        generatedAssets,
      }), { waitUntil: 'load', timeout: 10000 });
      await page.waitForSelector('#scene-root', { timeout: 5000 });
      await page.waitForFunction(() => Array.from(document.images).every(image => image.complete), { timeout: 5000 });

      const qaScript = `
        (() => {
          const protectedComponents = ${JSON.stringify(job.scene.locks.protectedComponents)};

          const normalize = (value) => value.toLowerCase().replace(/\\s+/g, ' ').trim();
          const isRequiredComponentMissing = (element) => {
            const type = element.dataset.type || '';
            if (type === 'panel') return false;
            if (type === 'brand') {
              const img = element.querySelector('img');
              if (img && img.complete && img.naturalWidth > 0) {
                return false;
              }
            }
            return normalize(element.textContent || '') === '';
          };
          const parseColor = (value) => {
            const match = value.match(/\\d+/g);
            if (!match || match.length < 3) return [17, 17, 17];
            return [Number(match[0]), Number(match[1]), Number(match[2])];
          };
          const relativeLuminance = (rgb) => {
            const channels = rgb.map((channel) => {
              const normalized = channel / 255;
              return normalized <= 0.03928
                ? normalized / 12.92
                : ((normalized + 0.055) / 1.055) ** 2.4;
            });
            return (0.2126 * channels[0]) + (0.7152 * channels[1]) + (0.0722 * channels[2]);
          };
          const contrastRatio = (foreground, background) => {
            const fg = relativeLuminance(parseColor(foreground));
            const bg = relativeLuminance(parseColor(background));
            const lighter = Math.max(fg, bg);
            const darker = Math.min(fg, bg);
            return (lighter + 0.05) / (darker + 0.05);
          };
          const fits = (target) => {
            const container = target.closest('.content-wrap') || target.closest('.scene-component');
            if (!container) return true;
            return target.scrollHeight <= container.clientHeight + 1 && target.scrollWidth <= container.clientWidth + 1;
          };
          const setTargetSize = (target, fontSize) => {
            const lineHeight = Number(target.dataset.lineHeight || '1.1');
            target.style.fontSize = \`\${fontSize}px\`;
            target.style.lineHeight = \`\${fontSize * lineHeight}px\`;
          };

          const fitTargets = () => {
            const targets = Array.from(document.querySelectorAll('[data-fit-target="true"]'));
            const canvasScale = Number(getComputedStyle(document.documentElement).getPropertyValue('--size-scale')) || 1;

            for (const target of targets) {
              const min = Number(target.dataset.minPx || '12') * Math.max(0.82, canvasScale);
              const max = Number(target.dataset.maxPx || '32') * Math.max(0.88, canvasScale);
              let low = min;
              let high = max;
              let best = min;

              while (low <= high) {
                const mid = Math.floor((low + high) / 2);
                setTargetSize(target, mid);
                if (fits(target)) {
                  best = mid;
                  low = mid + 1;
                } else {
                  high = mid - 1;
                }
              }

              setTargetSize(target, best);
            }

            const grouped = new Map();
            for (const target of targets) {
              const group = target.dataset.linkedGroup;
              if (!group) continue;
              const list = grouped.get(group) || [];
              list.push(target);
              grouped.set(group, list);
            }

            for (const targetsInGroup of grouped.values()) {
              const smallest = Math.min(...targetsInGroup.map((target) => Number.parseFloat(getComputedStyle(target).fontSize)));
              for (const target of targetsInGroup) {
                setTargetSize(target, smallest);
              }
            }
          };

          const measureMetrics = () => {
            const root = document.getElementById('scene-root');
            const rootRect = root.getBoundingClientRect();
            const tracked = Array.from(document.querySelectorAll('.scene-component[data-track="true"]'));
            const textTargets = Array.from(document.querySelectorAll('[data-expected]'));
            const contrastTargets = Array.from(document.querySelectorAll('.fit-target, .brand-name, .stat-value, .stat-label'));
            let overflowCount = 0;
            let overlapCount = 0;
            let contrastFailures = 0;
            let missingComponentCount = 0;
            let literalMatches = 0;

            for (const element of tracked) {
              if (element.scrollHeight > element.clientHeight + 1 || element.scrollWidth > element.clientWidth + 1) {
                overflowCount += 1;
              }

              const rect = element.getBoundingClientRect();
              if (rect.left < rootRect.left - 1 || rect.top < rootRect.top - 1 || rect.right > rootRect.right + 1 || rect.bottom > rootRect.bottom + 1) {
                overflowCount += 1;
              }

            }

            for (let index = 0; index < tracked.length; index++) {
              const rectA = tracked[index].getBoundingClientRect();
              for (let compareIndex = index + 1; compareIndex < tracked.length; compareIndex++) {
                const rectB = tracked[compareIndex].getBoundingClientRect();
                const overlapWidth = Math.min(rectA.right, rectB.right) - Math.max(rectA.left, rectB.left);
                const overlapHeight = Math.min(rectA.bottom, rectB.bottom) - Math.max(rectA.top, rectB.top);
                const areaA = Math.max(0, rectA.width) * Math.max(0, rectA.height);
                const areaB = Math.max(0, rectB.width) * Math.max(0, rectB.height);
                const overlapArea = Math.max(0, overlapWidth) * Math.max(0, overlapHeight);
                const minimumMeaningfulArea = Math.min(areaA, areaB) * 0.05;
                const overlaps = overlapWidth > 6 && overlapHeight > 6 && overlapArea > minimumMeaningfulArea;
                if (overlaps) {
                  overlapCount += 1;
                }
              }
            }

            for (const target of contrastTargets) {
              const owner = target.closest('.scene-component');
              if (!owner) continue;

              if (owner.dataset.surface === 'none') {
                continue;
              }

              let background = 'rgba(0, 0, 0, 0)';
              let current = target;
              while (current && current !== root) {
                const style = getComputedStyle(current);
                if (style.backgroundColor && style.backgroundColor !== 'rgba(0, 0, 0, 0)' && style.backgroundColor !== 'transparent') {
                  background = style.backgroundColor;
                  break;
                }
                current = current.parentElement;
              }

              if (background === 'rgba(0, 0, 0, 0)' || background === 'transparent') {
                background = getComputedStyle(owner).backgroundColor || getComputedStyle(root).backgroundColor;
              }

              const style = getComputedStyle(target);
              const ratio = contrastRatio(style.color, background);
              if (ratio < 3) {
                contrastFailures += 1;
              }
            }

            for (const componentId of protectedComponents) {
              const element = document.querySelector(\`.scene-component[data-component-id="\${componentId}"]\`);
              if (!element) {
                missingComponentCount += 1;
                continue;
              }

              if (isRequiredComponentMissing(element)) {
                missingComponentCount += 1;
              }
            }

            for (const target of textTargets) {
              const expected = normalize(target.dataset.expected || '');
              const actual = normalize(target.textContent || '');
              if (!expected || expected === actual) {
                literalMatches += 1;
              }
            }

            return {
              overflowCount,
              overlapCount,
              contrastFailures,
              missingComponentCount,
              literalCopyFidelity: textTargets.length > 0 ? literalMatches / textTargets.length : 1,
            };
          };

          fitTargets();
          let metrics = measureMetrics();
          let compactApplied = false;

          if ((metrics.overflowCount > 0 || metrics.overlapCount > 0) && !document.body.classList.contains('compact-mode')) {
            document.body.classList.add('compact-mode');
            compactApplied = true;
            fitTargets();
            metrics = measureMetrics();
          }

          return { metrics, compactApplied };
        })()
      `;
      const qa = await page.evaluate(qaScript) as { metrics: QaMetrics; compactApplied: boolean };

      const qaMetrics = qa.metrics as QaMetrics;
      const qaReport = buildQaReport({
        metrics: qaMetrics,
        warnings: qa.compactApplied ? ['Compact fit repair applied'] : [],
      });

      if (!qaReport.passed) {
        await page.close();
        page = null;
        return {
          success: false,
          qaReport,
          error: qaReport.errors.join('; '),
          repairApplied: qa.compactApplied,
          assetGenerationMs,
          generatedAssets,
        };
      }

      const element = await page.$('#scene-root');
      if (!element) {
        throw new Error('Rendered scene root not found');
      }

      const screenshot = await element.screenshot({ type: 'png' });
      await page.close();
      page = null;

      return {
        success: true,
        buffer: Buffer.from(screenshot),
        qaReport,
        repairApplied: qa.compactApplied,
        assetGenerationMs,
        generatedAssets,
      };
    } catch (error) {
      if (page) {
        await page.close().catch(() => {});
      }

      return {
        success: false,
        qaReport: pageQaFallback,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }) as Promise<BrowserRenderResult>;
}

export function getBrowserRenderQueueStats() {
  return {
    browser: { size: browserQueue.size, pending: browserQueue.pending },
    satori: { size: 0, pending: 0 },
    puppeteer: { size: browserQueue.size, pending: browserQueue.pending },
    composition: { size: 0, pending: 0 },
  };
}
