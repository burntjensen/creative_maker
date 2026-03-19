import puppeteer, { type Browser } from 'puppeteer';
import fs from 'node:fs';
import path from 'node:path';
import type { CopyRow, CopyZone } from '../shared/types';

let browser: Browser | null = null;

// Cache for inlined React runtime to avoid repeated file reads
let cachedReactRuntime: string | null = null;

function getInlinedReactRuntime(): string {
  if (cachedReactRuntime) return cachedReactRuntime;

  try {
    const reactPath = path.resolve(process.cwd(), 'node_modules', 'react', 'umd', 'react.production.min.js');
    const reactDomPath = path.resolve(process.cwd(), 'node_modules', 'react-dom', 'umd', 'react-dom.production.min.js');

    if (fs.existsSync(reactPath) && fs.existsSync(reactDomPath)) {
      const reactCode = fs.readFileSync(reactPath, 'utf-8');
      const reactDomCode = fs.readFileSync(reactDomPath, 'utf-8');
      cachedReactRuntime = `${reactCode}\n${reactDomCode}`;
      return cachedReactRuntime;
    }
  } catch (err) {
    console.warn('Failed to load local React runtime, using minimal fallback:', err);
  }

  // Minimal React fallback for basic element rendering
  cachedReactRuntime = `
    window.React = {
      createElement: function(type, props) {
        var children = Array.prototype.slice.call(arguments, 2);
        return { type: type, props: Object.assign({}, props, { children: children.flat() }) };
      },
      Fragment: Symbol('Fragment')
    };
    window.ReactDOM = {
      createRoot: function(container) {
        return {
          render: function(element) {
            function renderElement(el) {
              if (el == null || typeof el === 'boolean') return document.createTextNode('');
              if (typeof el === 'string' || typeof el === 'number') return document.createTextNode(String(el));
              if (Array.isArray(el)) {
                var frag = document.createDocumentFragment();
                el.forEach(function(child) { frag.appendChild(renderElement(child)); });
                return frag;
              }
              if (el.type === React.Fragment) {
                var frag = document.createDocumentFragment();
                (el.props.children || []).forEach(function(child) { frag.appendChild(renderElement(child)); });
                return frag;
              }
              if (typeof el.type === 'function') {
                return renderElement(el.type(el.props));
              }
              var node = document.createElement(el.type);
              var props = el.props || {};
              Object.keys(props).forEach(function(key) {
                if (key === 'children') return;
                if (key === 'style' && typeof props[key] === 'object') {
                  Object.assign(node.style, props[key]);
                } else if (key.startsWith('on')) {
                  // Skip event handlers in static render
                } else if (key === 'className') {
                  node.setAttribute('class', props[key]);
                } else if (props[key] != null && props[key] !== false) {
                  node.setAttribute(key, props[key]);
                }
              });
              (props.children || []).forEach(function(child) { node.appendChild(renderElement(child)); });
              return node;
            }
            container.appendChild(renderElement(element));
          }
        };
      }
    };
  `;
  return cachedReactRuntime;
}

export async function getBrowser(): Promise<Browser> {
  if (!browser || !browser.connected) {
    browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });
  }
  return browser;
}

export async function closeBrowser(): Promise<void> {
  if (browser) {
    await browser.close();
    browser = null;
  }
}

export interface PuppeteerRenderResult {
  success: true;
  buffer: Buffer;
  renderer: 'puppeteer';
}

export interface PuppeteerRenderError {
  success: false;
  error: string;
  renderer: 'puppeteer';
}

export type PuppeteerResult = PuppeteerRenderResult | PuppeteerRenderError;

const NAME_HELPER_SCRIPT = `
  <script>
    window.__name = window.__name || function(target, value) {
      try {
        return Object.defineProperty(target, 'name', { value: value, configurable: true });
      } catch (error) {
        return target;
      }
    };
    var __name = window.__name;
  <\/script>
`;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function hexToRgbTriplet(hex: string): string {
  const normalized = hex.replace('#', '').trim();
  const expanded = normalized.length === 3
    ? normalized.split('').map(char => `${char}${char}`).join('')
    : normalized;

  const value = Number.parseInt(expanded, 16);
  if (!Number.isFinite(value)) {
    return '12, 27, 84';
  }

  return `${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}`;
}

function normalizeHexColor(value: string, fallback: string): string {
  const normalized = value.trim();
  if (/^#[0-9a-f]{3}$/i.test(normalized) || /^#[0-9a-f]{6}$/i.test(normalized)) {
    return normalized;
  }
  return fallback;
}

function getRelativeLuminance(hex: string): number {
  const normalized = normalizeHexColor(hex, '#111111').replace('#', '');
  const expanded = normalized.length === 3
    ? normalized.split('').map(char => `${char}${char}`).join('')
    : normalized;

  const channels = [0, 2, 4].map(offset => Number.parseInt(expanded.slice(offset, offset + 2), 16) / 255);
  const linear = channels.map(channel =>
    channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  );

  return (0.2126 * linear[0]) + (0.7152 * linear[1]) + (0.0722 * linear[2]);
}

function getContrastRatio(foreground: string, background: string): number {
  const foregroundLuminance = getRelativeLuminance(foreground);
  const backgroundLuminance = getRelativeLuminance(background);
  const lighter = Math.max(foregroundLuminance, backgroundLuminance);
  const darker = Math.min(foregroundLuminance, backgroundLuminance);
  return (lighter + 0.05) / (darker + 0.05);
}

function pickTextColorForBackground(background: string, light: string, dark: string): string {
  return getContrastRatio(light, background) >= getContrastRatio(dark, background) ? light : dark;
}

function alphaColor(hex: string, alpha: number): string {
  return `rgba(${hexToRgbTriplet(hex)},${alpha})`;
}

function getGradientSurfaceBackground(anchor: string, tone: 'light' | 'dark', primaryColor: string): string {
  const darkStart = alphaColor(primaryColor, 0.82);
  const darkMid = alphaColor(primaryColor, 0.38);
  const lightStart = 'rgba(255,255,255,0.84)';
  const lightMid = 'rgba(255,255,255,0.34)';

  const direction = anchor.endsWith('left')
    ? '90deg'
    : anchor.endsWith('right')
      ? '270deg'
      : anchor.startsWith('top')
        ? '180deg'
        : '0deg';

  return tone === 'dark'
    ? `linear-gradient(${direction}, ${darkStart} 0%, ${darkMid} 36%, rgba(0,0,0,0) 78%)`
    : `linear-gradient(${direction}, ${lightStart} 0%, ${lightMid} 36%, rgba(255,255,255,0) 78%)`;
}

function getSurfaceStyles(
  surface: 'none' | 'gradient' | 'glass' | 'solid',
  tone: 'light' | 'dark',
  primaryColor: string,
  anchor: string
): {
  background: string;
  border: string;
  shadow: string;
  backdrop: string;
} {
  if (surface === 'gradient') {
    return {
      background: getGradientSurfaceBackground(anchor, tone, primaryColor),
      border: 'none',
      shadow: 'none',
      backdrop: 'none',
    };
  }

  if (surface === 'glass') {
    return tone === 'dark'
      ? {
          background: alphaColor(primaryColor, 0.32),
          border: '1px solid rgba(255,255,255,0.18)',
          shadow: '0 18px 42px rgba(0,0,0,0.18)',
          backdrop: 'blur(16px)',
        }
      : {
          background: 'rgba(255,255,255,0.72)',
          border: `1px solid ${alphaColor(primaryColor, 0.08)}`,
          shadow: '0 18px 42px rgba(0,0,0,0.14)',
          backdrop: 'blur(16px)',
        };
  }

  if (surface === 'solid') {
    return tone === 'dark'
      ? {
          background: alphaColor(primaryColor, 0.88),
          border: 'none',
          shadow: '0 20px 46px rgba(0,0,0,0.22)',
          backdrop: 'none',
        }
      : {
          background: 'rgba(255,255,255,0.94)',
          border: 'none',
          shadow: '0 20px 46px rgba(0,0,0,0.16)',
          backdrop: 'none',
        };
  }

  return {
    background: 'transparent',
    border: 'none',
    shadow: 'none',
    backdrop: 'none',
  };
}

function getDefaultCopyRowsForRender(
  brandPlacement: 'corner' | 'above-copy' | 'inline-top',
  ctaPlacement: 'below-copy' | 'inline-footer' | 'inline-top'
): CopyRow[] {
  const rows: CopyRow[] = [];

  if (brandPlacement === 'inline-top' || ctaPlacement === 'inline-top') {
    const items: CopyRow['items'] = [];
    if (brandPlacement === 'inline-top') items.push('brand');
    if (ctaPlacement === 'inline-top') items.push('cta');
    if (items.length > 0) {
      rows.push({ items, align: items.length > 1 ? 'space-between' : 'start' });
    }
  } else if (brandPlacement === 'above-copy') {
    rows.push({ items: ['brand'], align: 'start' });
  }

  rows.push({ items: ['headline'], align: 'start' });

  if (ctaPlacement === 'inline-footer') {
    rows.push({ items: ['subheadline', 'cta'], align: 'space-between' });
  } else {
    rows.push({ items: ['subheadline'], align: 'start' });
    rows.push({ items: ['cta'], align: 'start' });
  }

  return rows;
}

function normalizeCopyRowsForRender(
  copyRows: CopyRow[] | undefined,
  brandPlacement: 'corner' | 'above-copy' | 'inline-top',
  ctaPlacement: 'below-copy' | 'inline-footer' | 'inline-top'
): CopyRow[] {
  const allowedItems = new Set(['brand', 'accent', 'headline', 'subheadline', 'cta']);
  const allowedAlign = new Set(['start', 'center', 'end', 'space-between']);
  const normalizedRows: CopyRow[] = [];
  const seenItems = new Set<string>();

  for (const row of copyRows || []) {
    const items = (row.items || [])
      .filter(item => allowedItems.has(item))
      .filter(item => !(item === 'brand' && brandPlacement === 'corner'))
      .filter(item => {
        if (seenItems.has(item)) return false;
        seenItems.add(item);
        return true;
      });

    if (items.length === 0) continue;

    normalizedRows.push({
      items,
      align: allowedAlign.has(row.align) ? row.align : items.length > 1 ? 'space-between' : 'start',
    });
  }

  const fallbackRows = getDefaultCopyRowsForRender(brandPlacement, ctaPlacement);
  for (const fallbackRow of fallbackRows) {
    const missingItems = fallbackRow.items.filter(item => !seenItems.has(item));
    if (missingItems.length === 0) continue;
    for (const item of missingItems) {
      seenItems.add(item);
    }
    normalizedRows.push({
      items: missingItems,
      align: fallbackRow.align,
    });
  }

  return normalizedRows.slice(0, 4);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function getSideAlignFromPlacement(
  placement: 'top-left' | 'top-center' | 'top-right' | 'middle-left' | 'middle-center' | 'middle-right' | 'bottom-left' | 'bottom-center' | 'bottom-right',
  fallbackAlign: 'left' | 'center'
): 'left' | 'center' | 'right' {
  if (placement.endsWith('right')) return 'right';
  if (placement.endsWith('center')) return 'center';
  return fallbackAlign === 'center' ? 'center' : 'left';
}

function getDefaultCopyZonesForRender(
  copyPlacement: 'top-left' | 'top-center' | 'top-right' | 'middle-left' | 'middle-center' | 'middle-right' | 'bottom-left' | 'bottom-center' | 'bottom-right',
  textAlign: 'left' | 'center',
  contentSurface: 'none' | 'gradient' | 'glass' | 'solid',
  brandPlacement: 'corner' | 'above-copy' | 'inline-top',
  ctaPlacement: 'below-copy' | 'inline-footer' | 'inline-top',
  copyDensity: 'tight' | 'balanced' | 'open'
): CopyZone[] {
  const zones: CopyZone[] = [];
  const align = getSideAlignFromPlacement(copyPlacement, textAlign);
  const side = copyPlacement.endsWith('right') ? 'right' : copyPlacement.endsWith('center') ? 'center' : 'left';

  if (brandPlacement === 'corner') {
    zones.push({
      anchor: side === 'right' ? 'top-right' : 'top-left',
      items: ['brand'],
      widthRatio: 0.22,
      xOffset: 0,
      yOffset: 0,
      direction: 'row',
      justify: 'start',
      align,
      surface: 'none',
      density: 'tight',
    });
  }

  const mainItems: CopyZone['items'] = [];
  if (brandPlacement === 'above-copy' || brandPlacement === 'inline-top') {
    mainItems.push('brand');
  }
  mainItems.push('headline', 'subheadline');

  zones.push({
    anchor: copyPlacement,
    items: mainItems,
    widthRatio: side === 'center' ? 0.72 : 0.5,
    xOffset: 0,
    yOffset: 0,
    direction: 'column',
    justify: 'start',
    align,
    surface: contentSurface,
    density: copyDensity,
  });

  if (ctaPlacement === 'inline-top') {
    zones.push({
      anchor: side === 'right' ? 'top-left' : 'top-right',
      items: ['cta'],
      widthRatio: 0.22,
      xOffset: 0,
      yOffset: 0,
      direction: 'row',
      justify: side === 'right' ? 'start' : 'end',
      align: side === 'right' ? 'left' : 'right',
      surface: 'none',
      density: 'tight',
    });
  } else if (ctaPlacement === 'inline-footer') {
    zones.push({
      anchor: side === 'right' ? 'bottom-left' : 'bottom-right',
      items: ['cta'],
      widthRatio: 0.22,
      xOffset: 0,
      yOffset: 0,
      direction: 'row',
      justify: side === 'right' ? 'start' : 'end',
      align: side === 'right' ? 'left' : 'right',
      surface: 'none',
      density: 'tight',
    });
  } else {
    zones.push({
      anchor: copyPlacement,
      items: ['cta'],
      widthRatio: 0.22,
      xOffset: 0,
      yOffset: 0.16,
      direction: 'row',
      justify: 'start',
      align,
      surface: 'none',
      density: 'tight',
    });
  }

  return zones;
}

function normalizeCopyZonesForRender(
  copyZones: CopyZone[] | undefined,
  copyPlacement: 'top-left' | 'top-center' | 'top-right' | 'middle-left' | 'middle-center' | 'middle-right' | 'bottom-left' | 'bottom-center' | 'bottom-right',
  textAlign: 'left' | 'center',
  contentSurface: 'none' | 'gradient' | 'glass' | 'solid',
  brandPlacement: 'corner' | 'above-copy' | 'inline-top',
  ctaPlacement: 'below-copy' | 'inline-footer' | 'inline-top',
  copyDensity: 'tight' | 'balanced' | 'open'
): CopyZone[] {
  const allowedItems = new Set(['brand', 'accent', 'headline', 'subheadline', 'cta']);
  const allowedAnchors = new Set([
    'top-left', 'top-center', 'top-right',
    'middle-left', 'middle-center', 'middle-right',
    'bottom-left', 'bottom-center', 'bottom-right',
  ]);
  const allowedDirection = new Set(['row', 'column']);
  const allowedJustify = new Set(['start', 'center', 'end', 'space-between']);
  const allowedAlign = new Set(['left', 'center', 'right']);
  const allowedSurface = new Set(['none', 'gradient', 'glass', 'solid']);
  const allowedDensity = new Set(['tight', 'balanced', 'open']);
  const seenItems = new Set<string>();
  const normalizedZones: CopyZone[] = [];

  for (const zone of copyZones || []) {
    const items = (zone.items || [])
      .filter(item => allowedItems.has(item))
      .filter(item => {
        if (seenItems.has(item)) return false;
        seenItems.add(item);
        return true;
      });

    if (items.length === 0) continue;

    normalizedZones.push({
      anchor: allowedAnchors.has(zone.anchor) ? zone.anchor : copyPlacement,
      items,
      widthRatio: clamp(Number.isFinite(zone.widthRatio) ? zone.widthRatio : 0.4, 0.18, 1),
      xOffset: clamp(Number.isFinite(zone.xOffset) ? zone.xOffset : 0, -0.35, 0.35),
      yOffset: clamp(Number.isFinite(zone.yOffset) ? zone.yOffset : 0, -0.35, 0.35),
      direction: allowedDirection.has(zone.direction) ? zone.direction : 'column',
      justify: allowedJustify.has(zone.justify) ? zone.justify : 'start',
      align: allowedAlign.has(zone.align) ? zone.align : getSideAlignFromPlacement(copyPlacement, textAlign),
      surface: allowedSurface.has(zone.surface) ? zone.surface : contentSurface,
      density: allowedDensity.has(zone.density) ? zone.density : copyDensity,
    });
  }

  const fallbackZones = getDefaultCopyZonesForRender(
    copyPlacement,
    textAlign,
    contentSurface,
    brandPlacement,
    ctaPlacement,
    copyDensity
  );

  if (!normalizedZones.length) {
    return fallbackZones;
  }

  for (const fallbackZone of fallbackZones) {
    const missingItems = fallbackZone.items.filter(item => !seenItems.has(item));
    if (!missingItems.length) continue;
    for (const item of missingItems) {
      seenItems.add(item);
    }
    normalizedZones.push({
      ...fallbackZone,
      items: missingItems,
    });
  }

  return normalizedZones.slice(0, 6);
}

export async function renderWithPuppeteer(
  componentCode: string,
  width: number,
  height: number,
  props: Record<string, unknown> = {}
): Promise<PuppeteerResult> {
  let page: Awaited<ReturnType<Browser['newPage']>> | null = null;
  try {
    const b = await getBrowser();
    page = await b.newPage();
    await page.setViewport({ width, height, deviceScaleFactor: 1 });
    const serializedProps = JSON.stringify({ width, height, ...props }).replace(/</g, '\\u003c');

    const reactRuntime = getInlinedReactRuntime();

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { width: ${width}px; height: ${height}px; overflow: hidden; background: transparent; }
    #root { width: ${width}px; height: ${height}px; }
  </style>
  ${NAME_HELPER_SCRIPT}
  <script>${reactRuntime}<\/script>
</head>
<body>
  <div id="root"></div>
  <script>
    var module = { exports: {} };
    var exports = module.exports;
    var __Component__ = null;
    ${componentCode}

    const Component = __Component__ || (module && module.exports && module.exports.default);
    const componentProps = ${serializedProps};
    if (Component) {
      ReactDOM.createRoot(document.getElementById('root')).render(
        React.createElement(Component, componentProps)
      );
    }
  </script>
</body>
</html>`;

    // Use 'load' instead of 'networkidle0' since React is now inlined
    await page.setContent(html, { waitUntil: 'load', timeout: 10000 });
    await page.waitForSelector('#root', { timeout: 5000 });
    await page.waitForFunction(() => {
      const root = document.getElementById('root');
      return !!root && root.childElementCount > 0;
    }, { timeout: 5000 });

    const element = await page.$('#root');
    if (!element) throw new Error('Root element not found');

    const screenshot = await element.screenshot({ type: 'png' });
    await page.close();
    page = null;

    return {
      success: true,
      buffer: Buffer.from(screenshot),
      renderer: 'puppeteer',
    };
  } catch (err) {
    if (page) {
      await page.close().catch(() => {});
    }
    return {
      success: false,
      error: err instanceof Error ? err.message : String(err),
      renderer: 'puppeteer',
    };
  }
}

export async function renderImageWithPuppeteer(
  imageSrc: string,
  width: number,
  height: number
): Promise<PuppeteerResult> {
  let page: Awaited<ReturnType<Browser['newPage']>> | null = null;
  try {
    const b = await getBrowser();
    page = await b.newPage();
    await page.setViewport({ width, height, deviceScaleFactor: 1 });

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body {
      width: ${width}px;
      height: ${height}px;
      overflow: hidden;
      background: transparent;
    }
    .frame {
      width: ${width}px;
      height: ${height}px;
      overflow: hidden;
      background: transparent;
    }
    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
  </style>
</head>
<body>
  <div class="frame">
    <img src="${imageSrc.replace(/"/g, '&quot;')}" alt="Generated creative" />
  </div>
</body>
</html>`;

    await page.setContent(html, { waitUntil: 'load', timeout: 10000 });
    await page.waitForSelector('img', { timeout: 5000 });
    await page.waitForFunction(() => {
      const img = document.querySelector('img');
      return !!img && img.complete && img.naturalWidth > 0;
    }, { timeout: 5000 });

    const element = await page.$('.frame');
    if (!element) throw new Error('Image frame not found');

    const screenshot = await element.screenshot({ type: 'png' });
    await page.close();
    page = null;

    return {
      success: true,
      buffer: Buffer.from(screenshot),
      renderer: 'puppeteer',
    };
  } catch (err) {
    if (page) {
      await page.close().catch(() => {});
    }
    return {
      success: false,
      error: err instanceof Error ? err.message : String(err),
      renderer: 'puppeteer',
    };
  }
}

export async function renderCompositeAdWithPuppeteer(opts: {
  backgroundSrc: string;
  width: number;
  height: number;
  headline: string;
  subheadline: string;
  ctaText: string;
  logoSrc?: string | null;
  brandName: string;
  copyPlacement?: 'top-left' | 'top-center' | 'top-right' | 'middle-left' | 'middle-center' | 'middle-right' | 'bottom-left' | 'bottom-center' | 'bottom-right';
  textAlign?: 'left' | 'center';
  contentSurface?: 'none' | 'gradient' | 'glass' | 'solid';
  brandPlacement?: 'corner' | 'above-copy' | 'inline-top';
  ctaPlacement?: 'below-copy' | 'inline-footer' | 'inline-top';
  copyDensity?: 'tight' | 'balanced' | 'open';
  ctaStyle?: 'button' | 'pill' | 'link';
  copyZones?: CopyZone[];
  copyRows?: CopyRow[];
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    background: string;
    text: string;
  };
}): Promise<PuppeteerResult> {
  let page: Awaited<ReturnType<Browser['newPage']>> | null = null;
  try {
    const {
      backgroundSrc,
      width,
      height,
      headline,
      subheadline,
      ctaText,
      logoSrc,
      brandName,
      colors,
      copyPlacement = 'bottom-left',
      textAlign = 'left',
      contentSurface = 'gradient',
      brandPlacement = 'above-copy',
      ctaPlacement = 'below-copy',
      copyDensity = 'balanced',
      ctaStyle = 'button',
      copyZones = [],
    } = opts;

    const b = await getBrowser();
    page = await b.newPage();
    await page.setViewport({ width, height, deviceScaleFactor: 2 });

    const ratio = width / height;
    const mode = ratio > 2.2 ? 'wide' : ratio < 0.7 ? 'tall' : 'standard';
    const minPadX = Math.ceil(width * 0.02);
    const minPadY = Math.ceil(height * 0.02);
    const safePaddingX = mode === 'wide'
      ? Math.max(minPadX, Math.round(height * 0.12))
      : mode === 'tall'
        ? Math.max(minPadX, Math.round(width * 0.08))
        : Math.max(minPadX, Math.round(width * 0.05));
    const safePaddingY = mode === 'wide'
      ? Math.max(minPadY, Math.round(height * 0.12))
      : mode === 'tall'
        ? Math.max(minPadY, Math.round(height * 0.045))
        : Math.max(minPadY, Math.round(height * 0.05));

    const headlineSize = mode === 'wide'
      ? Math.max(18, Math.min(34, Math.round(height * 0.30)))
      : mode === 'tall'
        ? Math.max(20, Math.min(34, Math.round(width * 0.12)))
        : Math.max(24, Math.min(48, Math.round(width * 0.054)));
    const subheadlineSize = mode === 'wide'
      ? Math.max(10, Math.min(14, Math.round(height * 0.13)))
      : mode === 'tall'
        ? Math.max(11, Math.min(17, Math.round(width * 0.05)))
        : Math.max(13, Math.min(19, Math.round(width * 0.02)));
    const ctaSize = Math.max(11, Math.min(18, Math.round(width * 0.028)));
    const logoHeight = mode === 'wide' ? Math.max(18, Math.round(height * 0.20)) : Math.max(22, Math.round(height * 0.055));

    const primaryColor = normalizeHexColor(colors.primary, '#0C1B54');
    const secondaryColor = normalizeHexColor(colors.secondary, '#18A9E7');
    const accentColor = normalizeHexColor(colors.accent, '#F59E0B');
    const backgroundColor = normalizeHexColor(colors.background, '#F7F4EE');
    const darkTextColor = normalizeHexColor(colors.text, '#111111');
    const darkTextRgb = hexToRgbTriplet(darkTextColor);
    const cardRadius = Math.max(18, Math.round(Math.min(width, height) * 0.035));
    const normalizedCopyZones = normalizeCopyZonesForRender(
      copyZones,
      copyPlacement,
      textAlign,
      contentSurface,
      brandPlacement,
      ctaPlacement,
      copyDensity
    );

    const brandMarkup = logoSrc
      ? `<img src="${logoSrc.replace(/"/g, '&quot;')}" alt="${escapeHtml(brandName)} logo" />`
      : `<span>${escapeHtml(brandName)}</span>`;
    const renderCopyItem = (item: CopyZone['items'][number], zoneItems: CopyZone['items']): string => {
      if (item === 'brand') {
        return `<div class="brand brand-inline">${brandMarkup}</div>`;
      }

      if (item === 'accent') {
        return `<div class="accent accent-inline"></div>`;
      }

      if (item === 'headline') {
        return `<h1 class="headline">${escapeHtml(headline)}</h1>`;
      }

      if (item === 'subheadline') {
        if (!subheadline.trim()) return '';
        return `<p class="subheadline">${escapeHtml(subheadline)}</p>`;
      }

      if (item === 'cta') {
        if (!ctaText.trim()) return '';
        return `<div class="cta cta-${ctaStyle}${zoneItems.length > 1 ? ' cta-inline' : ''}">${escapeHtml(ctaText)}</div>`;
      }

      return '';
    };

    const zoneMarkup = normalizedCopyZones
      .map((zone, zoneIndex) => {
        const resolvedAnchor = mode === 'tall' && zone.anchor.startsWith('middle')
          ? zone.anchor.replace('middle', 'bottom') as CopyZone['anchor']
          : zone.anchor;
        const alignItems = zone.direction === 'column'
          ? zone.align === 'center'
            ? 'center'
            : zone.align === 'right'
              ? 'flex-end'
              : 'flex-start'
          : 'center';
        const justifyContent = zone.justify === 'space-between'
          ? 'space-between'
          : zone.justify === 'center'
            ? 'center'
            : zone.justify === 'end'
              ? 'flex-end'
              : 'flex-start';
        const zoneGap = zone.density === 'tight'
          ? zone.direction === 'row'
            ? 8
            : 10
          : zone.density === 'open'
            ? zone.direction === 'row'
              ? 18
              : 20
            : zone.direction === 'row'
              ? 12
              : 14;
        const zoneSurfacePadding = `${Math.max(14, Math.round(safePaddingY * 0.72))}px ${Math.max(16, Math.round(safePaddingX * 0.7))}px`;
        const zoneDefaultTone = zone.surface === 'none' || zone.surface === 'gradient' ? 'dark' as const : 'light' as const;
        const zoneSurface = getSurfaceStyles(zone.surface, zoneDefaultTone, primaryColor, resolvedAnchor);
        const zoneTextShadow = zoneDefaultTone === 'dark' ? '0 2px 14px rgba(0,0,0,0.30)' : 'none';
        const zoneCtaBackground = zone.surface === 'solid' ? primaryColor : secondaryColor;
        const zoneCtaColor = pickTextColorForBackground(zoneCtaBackground, '#FFFFFF', darkTextColor);
        const zoneItemsMarkup = zone.items
          .map(item => renderCopyItem(item, zone.items))
          .filter(Boolean);

        if (zoneItemsMarkup.length === 0) {
          return '';
        }

        const anchorX = resolvedAnchor.endsWith('left') ? safePaddingX : resolvedAnchor.endsWith('center') ? width / 2 : width - safePaddingX;
        const anchorY = resolvedAnchor.startsWith('top') ? safePaddingY : resolvedAnchor.startsWith('middle') ? height / 2 : height - safePaddingY;
        const translateX = resolvedAnchor.endsWith('left') ? '0' : resolvedAnchor.endsWith('center') ? '-50%' : '-100%';
        const translateY = resolvedAnchor.startsWith('top') ? '0' : resolvedAnchor.startsWith('middle') ? '-50%' : '-100%';
        const zoneX = Math.round(anchorX + (zone.xOffset * width));
        const zoneY = Math.round(anchorY + (zone.yOffset * height));
        const zoneWidth = Math.min(
          width - (safePaddingX * 2),
          Math.round(width * clamp(zone.widthRatio, 0.18, 1))
        );
        const zoneStyle = [
          `left:${zoneX}px`,
          `top:${zoneY}px`,
          `transform:translate(${translateX}, ${translateY})`,
          `width:min(${zoneWidth}px, calc(100% - ${safePaddingX * 2}px))`,
          `--zone-direction:${zone.direction}`,
          `--zone-justify:${justifyContent}`,
          `--zone-align-items:${alignItems}`,
          `--zone-text-align:${zone.align}`,
          `--zone-gap:${zoneGap}px`,
          `--zone-padding:${zone.surface === 'none' ? '0px' : zoneSurfacePadding}`,
          `--zone-surface-background:${zoneSurface.background}`,
          `--zone-surface-border:${zoneSurface.border}`,
          `--zone-surface-shadow:${zoneSurface.shadow}`,
          `--zone-surface-backdrop:${zoneSurface.backdrop}`,
          `--zone-brand-color:${zoneDefaultTone === 'dark' ? '#ffffff' : primaryColor}`,
          `--zone-headline-color:${zoneDefaultTone === 'dark' ? '#ffffff' : darkTextColor}`,
          `--zone-subheadline-color:${zoneDefaultTone === 'dark' ? 'rgba(255,255,255,0.92)' : `rgba(${darkTextRgb},0.84)`}`,
          `--zone-text-shadow:${zoneTextShadow}`,
          `--zone-cta-background:${zoneCtaBackground}`,
          `--zone-cta-color:${zoneCtaColor}`,
        ].join(';');

        return `<div class="copy-zone" data-zone-index="${zoneIndex}" data-anchor="${resolvedAnchor}" data-surface="${zone.surface}" data-surface-padding="${zoneSurfacePadding}" data-direction="${zone.direction}" style="${zoneStyle}"><div class="copy-zone-inner">${zoneItemsMarkup.join('')}</div></div>`;
      })
      .filter(Boolean)
      .join('');

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  ${NAME_HELPER_SCRIPT}
  <style>
    * { box-sizing: border-box; }
    html, body {
      width: ${width}px;
      height: ${height}px;
      margin: 0;
      padding: 0;
      overflow: hidden;
      background: ${backgroundColor};
      font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    }
    .frame {
      position: relative;
      width: 100%;
      height: 100%;
      overflow: hidden;
      background: ${backgroundColor};
    }
    .art {
      position: absolute;
      inset: 0;
      background: ${primaryColor};
    }
    .art img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
      filter: saturate(1.04) contrast(1.02);
    }
    .copy-zone {
      position: absolute;
      z-index: 3;
    }
    .copy-zone-inner {
      width: 100%;
      display: flex;
      flex-direction: var(--zone-direction);
      justify-content: var(--zone-justify);
      align-items: var(--zone-align-items);
      gap: var(--zone-gap);
      flex-wrap: wrap;
      text-align: var(--zone-text-align);
      background: var(--zone-surface-background);
      border-radius: ${cardRadius}px;
      padding: var(--zone-padding);
      backdrop-filter: var(--zone-surface-backdrop);
      border: var(--zone-surface-border);
      box-shadow: var(--zone-surface-shadow);
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
      color: var(--zone-brand-color);
      font-weight: 700;
      letter-spacing: 0.01em;
      font-size: ${Math.max(12, Math.round(width * 0.024))}px;
      text-shadow: var(--zone-text-shadow);
    }
    .brand img {
      max-height: ${logoHeight}px;
      max-width: ${Math.max(72, logoHeight * 4)}px;
      object-fit: contain;
      display: block;
    }
    .accent {
      width: 44px;
      height: 4px;
      border-radius: 999px;
      background: ${accentColor};
      flex: 0 0 auto;
    }
    .brand-inline {
      max-width: 100%;
    }
    .headline {
      margin: 0;
      font-size: ${headlineSize}px;
      line-height: ${mode === 'wide' ? 1.03 : 1.05};
      font-weight: 800;
      letter-spacing: -0.03em;
      color: var(--zone-headline-color);
      text-wrap: balance;
      overflow-wrap: anywhere;
      text-shadow: var(--zone-text-shadow);
      flex: 1 1 auto;
      min-width: 0;
      max-width: 100%;
    }
    .copy-zone[data-direction="row"] .headline {
      flex: 1 1 240px;
    }
    .subheadline {
      margin: 0;
      font-size: ${subheadlineSize}px;
      line-height: ${mode === 'wide' ? 1.14 : 1.18};
      color: var(--zone-subheadline-color);
      text-wrap: pretty;
      overflow-wrap: anywhere;
      text-shadow: var(--zone-text-shadow);
      flex: 1 1 auto;
      min-width: 0;
      max-width: 100%;
    }
    .copy-zone[data-direction="row"] .subheadline {
      flex: 1 1 180px;
    }
    .cta {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: ${Math.max(34, Math.round(height * 0.085))}px;
      padding: 0 18px;
      border-radius: 14px;
      background: var(--zone-cta-background);
      color: var(--zone-cta-color);
      font-size: ${ctaSize}px;
      font-weight: 800;
      box-shadow: 0 10px 24px rgba(0,0,0,0.18);
      white-space: nowrap;
      flex-shrink: 0;
    }
    .cta-pill {
      min-height: ${Math.max(28, Math.round(height * 0.065))}px;
      padding: 0 14px;
      border-radius: 999px;
      box-shadow: none;
    }
    .cta-link {
      min-height: 0;
      padding: 0;
      background: transparent;
      color: var(--brand-color);
      border-radius: 0;
      box-shadow: none;
      text-decoration: underline;
      text-decoration-thickness: 2px;
      text-underline-offset: 0.18em;
    }
    .cta-inline {
      align-self: auto;
    }
  </style>
</head>
<body>
  <div class="frame">
    <div class="art">
      <img src="${backgroundSrc.replace(/"/g, '&quot;')}" alt="Creative background" />
    </div>
    ${zoneMarkup}
  </div>
</body>
</html>`;

    await page.setContent(html, { waitUntil: 'load', timeout: 15000 });
    await page.waitForSelector('.frame', { timeout: 5000 });
    await page.waitForFunction(() => {
      const img = document.querySelector('.art img') as HTMLImageElement | null;
      return !!img && img.complete && img.naturalWidth > 0;
    }, { timeout: 8000 });
    await page.evaluate(async ({
      primaryColor,
      secondaryColor,
      darkTextColor,
      darkTextRgb,
    }) => {
      const frame = document.querySelector('.frame') as HTMLElement | null;
      const img = document.querySelector('.art img') as HTMLImageElement | null;
      const zones = Array.from(document.querySelectorAll('.copy-zone')) as HTMLElement[];

      if (!frame || !img || !zones.length) {
        return;
      }

      const waitForImage = () => new Promise<void>((resolve, reject) => {
        if (img.complete && img.naturalWidth > 0) {
          resolve();
          return;
        }

        const timeout = window.setTimeout(() => reject(new Error('Timed out waiting for background image')), 4000);
        img.addEventListener('load', () => {
          window.clearTimeout(timeout);
          resolve();
        }, { once: true });
        img.addEventListener('error', () => {
          window.clearTimeout(timeout);
          reject(new Error('Failed to load background image'));
        }, { once: true });
      });

      const normalizeHex = (value: string, fallback: string) =>
        /^#[0-9a-f]{3}$/i.test(value) || /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;

      const parseHex = (value: string) => {
        const normalized = normalizeHex(value, '#111111').replace('#', '');
        const expanded = normalized.length === 3
          ? normalized.split('').map(char => `${char}${char}`).join('')
          : normalized;

        return {
          r: Number.parseInt(expanded.slice(0, 2), 16),
          g: Number.parseInt(expanded.slice(2, 4), 16),
          b: Number.parseInt(expanded.slice(4, 6), 16),
        };
      };

      const channelToLinear = (channel: number) => {
        const normalized = channel / 255;
        return normalized <= 0.03928 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
      };

      const getLuminance = (color: { r: number; g: number; b: number }) =>
        (0.2126 * channelToLinear(color.r)) +
        (0.7152 * channelToLinear(color.g)) +
        (0.0722 * channelToLinear(color.b));

      const toRgba = (rgb: string, alpha: number) => `rgba(${rgb},${alpha})`;
      const surfaceStrength = (surface: string) => ({ none: 0, gradient: 1, glass: 2, solid: 3 }[surface] ?? 0);
      const buildGradient = (anchor: string, tone: 'light' | 'dark') => {
        const direction = anchor.endsWith('left')
          ? '90deg'
          : anchor.endsWith('right')
            ? '270deg'
            : anchor.startsWith('top')
              ? '180deg'
              : '0deg';
        const primary = parseHex(primaryColor);
        return tone === 'dark'
          ? `linear-gradient(${direction}, rgba(${primary.r}, ${primary.g}, ${primary.b}, 0.82) 0%, rgba(${primary.r}, ${primary.g}, ${primary.b}, 0.38) 36%, rgba(0,0,0,0) 78%)`
          : `linear-gradient(${direction}, rgba(255,255,255,0.84) 0%, rgba(255,255,255,0.34) 36%, rgba(255,255,255,0) 78%)`;
      };
      const resolveSurface = (surface: string, tone: 'light' | 'dark', anchor: string) => {
        if (surface === 'gradient') {
          return {
            background: buildGradient(anchor, tone),
            border: 'none',
            shadow: 'none',
            backdrop: 'none',
          };
        }

        if (surface === 'glass') {
          return tone === 'dark'
            ? {
                background: `rgba(${parseHex(primaryColor).r}, ${parseHex(primaryColor).g}, ${parseHex(primaryColor).b}, 0.32)`,
                border: '1px solid rgba(255,255,255,0.18)',
                shadow: '0 18px 42px rgba(0,0,0,0.18)',
                backdrop: 'blur(16px)',
              }
            : {
                background: 'rgba(255,255,255,0.72)',
                border: `1px solid rgba(${parseHex(primaryColor).r}, ${parseHex(primaryColor).g}, ${parseHex(primaryColor).b}, 0.08)`,
                shadow: '0 18px 42px rgba(0,0,0,0.14)',
                backdrop: 'blur(16px)',
              };
        }

        if (surface === 'solid') {
          return tone === 'dark'
            ? {
                background: `rgba(${parseHex(primaryColor).r}, ${parseHex(primaryColor).g}, ${parseHex(primaryColor).b}, 0.88)`,
                border: 'none',
                shadow: '0 20px 46px rgba(0,0,0,0.22)',
                backdrop: 'none',
              }
            : {
                background: 'rgba(255,255,255,0.94)',
                border: 'none',
                shadow: '0 20px 46px rgba(0,0,0,0.16)',
                backdrop: 'none',
              };
        }

        return {
          background: 'transparent',
          border: 'none',
          shadow: 'none',
          backdrop: 'none',
        };
      };
      const getContrastRatioForHex = (foreground: string, background: string) => {
        const foregroundLuminance = getLuminance(parseHex(foreground));
        const backgroundLuminance = getLuminance(parseHex(background));
        const lighter = Math.max(foregroundLuminance, backgroundLuminance);
        const darker = Math.min(foregroundLuminance, backgroundLuminance);
        return (lighter + 0.05) / (darker + 0.05);
      };
      const pickTextColor = (background: string) =>
        getContrastRatioForHex('#FFFFFF', background) >= getContrastRatioForHex(darkTextColor, background)
          ? '#FFFFFF'
          : darkTextColor;

      await waitForImage();

      const canvas = document.createElement('canvas');
      const frameRect = frame.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(frameRect.width));
      canvas.height = Math.max(1, Math.round(frameRect.height));
      const ctx = canvas.getContext('2d');

      if (!ctx) {
        return;
      }

      const coverScale = Math.max(canvas.width / img.naturalWidth, canvas.height / img.naturalHeight);
      const drawnWidth = img.naturalWidth * coverScale;
      const drawnHeight = img.naturalHeight * coverScale;
      const offsetX = (canvas.width - drawnWidth) / 2;
      const offsetY = (canvas.height - drawnHeight) / 2;
      ctx.drawImage(img, offsetX, offsetY, drawnWidth, drawnHeight);

      for (const zone of zones) {
        const target = zone.querySelector('.copy-zone-inner') as HTMLElement | null;
        if (!target) continue;

        const targetRect = target.getBoundingClientRect();
        const sampleX = Math.max(0, Math.floor(targetRect.left - frameRect.left));
        const sampleY = Math.max(0, Math.floor(targetRect.top - frameRect.top));
        const sampleWidth = Math.max(1, Math.min(Math.ceil(targetRect.width), Math.ceil(frameRect.width - sampleX)));
        const sampleHeight = Math.max(1, Math.min(Math.ceil(targetRect.height), Math.ceil(frameRect.height - sampleY)));
        const pixelData = ctx.getImageData(sampleX, sampleY, sampleWidth, sampleHeight).data;

        let luminanceSum = 0;
        let luminanceSquaredSum = 0;
        let pixelCount = 0;

        for (let index = 0; index < pixelData.length; index += 4) {
          const alpha = pixelData[index + 3];
          if (alpha < 10) {
            continue;
          }

          const luminance = getLuminance({
            r: pixelData[index],
            g: pixelData[index + 1],
            b: pixelData[index + 2],
          });

          luminanceSum += luminance;
          luminanceSquaredSum += luminance * luminance;
          pixelCount += 1;
        }

        if (!pixelCount) {
          continue;
        }

        const averageLuminance = luminanceSum / pixelCount;
        const variance = Math.max(0, (luminanceSquaredSum / pixelCount) - (averageLuminance ** 2));
        const busyScore = Math.sqrt(variance);
        const whiteContrast = 1.05 / (averageLuminance + 0.05);
        const darkContrast = (averageLuminance + 0.05) / (getLuminance(parseHex(darkTextColor)) + 0.05);
        const useLightText = whiteContrast >= darkContrast;
        const bestContrast = Math.max(whiteContrast, darkContrast);

        let requiredSurface: 'none' | 'gradient' | 'glass' | 'solid' = 'none';
        if (bestContrast < 4.5 || busyScore > 0.18) {
          requiredSurface = 'gradient';
        }
        if (bestContrast < 4.0 || busyScore > 0.23) {
          requiredSurface = 'glass';
        }
        if (bestContrast < 3.2 || busyScore > 0.30) {
          requiredSurface = 'solid';
        }

        const preferredSurface = zone.dataset.surface || 'none';
        const resolvedSurface = surfaceStrength(preferredSurface) >= surfaceStrength(requiredSurface)
          ? preferredSurface
          : requiredSurface;
        const tone = useLightText ? 'dark' : 'light';
        const anchor = zone.dataset.anchor || 'bottom-left';
        const surface = resolveSurface(resolvedSurface, tone, anchor);
        const ctaBackground = resolvedSurface === 'solid' ? primaryColor : secondaryColor;

        zone.style.setProperty('--zone-brand-color', useLightText ? '#ffffff' : darkTextColor);
        zone.style.setProperty('--zone-headline-color', useLightText ? '#ffffff' : darkTextColor);
        zone.style.setProperty('--zone-subheadline-color', useLightText ? 'rgba(255,255,255,0.92)' : toRgba(darkTextRgb, 0.84));
        zone.style.setProperty('--zone-text-shadow', useLightText ? '0 2px 14px rgba(0,0,0,0.30)' : 'none');
        zone.style.setProperty('--zone-surface-background', surface.background);
        zone.style.setProperty('--zone-surface-border', surface.border);
        zone.style.setProperty('--zone-surface-shadow', surface.shadow);
        zone.style.setProperty('--zone-surface-backdrop', surface.backdrop);
        zone.style.setProperty('--zone-padding', resolvedSurface === 'none' ? '0px' : (zone.dataset.surfacePadding || '16px 18px'));
        zone.style.setProperty('--zone-cta-background', ctaBackground);
        zone.style.setProperty('--zone-cta-color', pickTextColor(ctaBackground));
      }
    }, {
      primaryColor,
      secondaryColor,
      darkTextColor,
      darkTextRgb,
    });
    await page.evaluate(() => new Promise(resolve => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)));
    }));

    const element = await page.$('.frame');
    if (!element) throw new Error('Composite frame not found');

    const screenshot = await element.screenshot({ type: 'png' });
    await page.close();
    page = null;

    return {
      success: true,
      buffer: Buffer.from(screenshot),
      renderer: 'puppeteer',
    };
  } catch (err) {
    if (page) {
      await page.close().catch(() => {});
    }
    return {
      success: false,
      error: err instanceof Error ? err.message : String(err),
      renderer: 'puppeteer',
    };
  }
}
