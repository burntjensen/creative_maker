import PQueue from 'p-queue';
import { renderWithSatori, type SatoriResult } from './satori-renderer';
import { renderWithPuppeteer, renderCompositeAdWithPuppeteer, type PuppeteerResult } from './puppeteer-renderer';
import { getAllFonts } from './font-loader';
import type { FontConfig } from './font-loader';
import type { CopyZone, CopyRow, BrandColors } from '../shared/types';

export interface RenderJob {
  element: React.ReactNode;
  code: string;
  transpiledCode?: string;
  width: number;
  height: number;
  brandSlug?: string;
  props?: Record<string, unknown>;
}

export interface RenderResult {
  success: boolean;
  buffer?: Buffer;
  renderer?: 'satori' | 'puppeteer';
  error?: string;
}

export interface CompositeRenderJob {
  backgroundSrc: string;
  width: number;
  height: number;
  headline: string;
  subheadline?: string;
  ctaText?: string;
  logoSrc?: string | null;
  brandName?: string;
  copyPlacement?: string;
  textAlign?: string;
  contentSurface?: string;
  brandPlacement?: string;
  ctaPlacement?: string;
  copyDensity?: string;
  ctaStyle?: string;
  copyZones?: CopyZone[];
  copyRows?: CopyRow[];
  colors: BrandColors;
}

const satoriQueue = new PQueue({ concurrency: 10 });
const puppeteerQueue = new PQueue({ concurrency: 2 });
const compositionQueue = new PQueue({ concurrency: 3 });

export async function render(job: RenderJob): Promise<RenderResult> {
  return satoriQueue.add(async () => {
    const fonts = await getAllFonts(job.brandSlug);

    // Try Satori first
    const satoriResult = await renderWithSatori(job.element, job.width, job.height, fonts);

    if (satoriResult.success) {
      return {
        success: true,
        buffer: satoriResult.buffer,
        renderer: 'satori' as const,
      };
    }

    console.warn(`Satori failed for ${job.width}x${job.height}: ${satoriResult.error}. Falling back to Puppeteer.`);

    // Fall back to Puppeteer
    const puppeteerResult = await puppeteerQueue.add(async () => {
      return renderWithPuppeteer(job.transpiledCode || job.code, job.width, job.height, job.props);
    });

    if (puppeteerResult && puppeteerResult.success) {
      return {
        success: true,
        buffer: puppeteerResult.buffer,
        renderer: 'puppeteer' as const,
      };
    }

    return {
      success: false,
      error: `Satori: ${satoriResult.error}. Puppeteer: ${puppeteerResult?.error || 'unknown'}`,
    };
  }) as Promise<RenderResult>;
}

/**
 * Render a composite ad (background + text overlay) through the bounded composition queue.
 * This is used by nano-banana to prevent unbounded Puppeteer page spawning.
 */
export async function renderComposite(job: CompositeRenderJob): Promise<RenderResult> {
  return compositionQueue.add(async () => {
    const result = await renderCompositeAdWithPuppeteer({
      backgroundSrc: job.backgroundSrc,
      width: job.width,
      height: job.height,
      headline: job.headline,
      subheadline: job.subheadline || '',
      ctaText: job.ctaText || '',
      logoSrc: job.logoSrc,
      brandName: job.brandName || '',
      copyPlacement: job.copyPlacement as any,
      textAlign: job.textAlign as any,
      contentSurface: job.contentSurface as any,
      brandPlacement: job.brandPlacement as any,
      ctaPlacement: job.ctaPlacement as any,
      copyDensity: job.copyDensity as any,
      ctaStyle: job.ctaStyle as any,
      copyZones: job.copyZones,
      copyRows: job.copyRows,
      colors: job.colors,
    });

    if (result.success) {
      return {
        success: true,
        buffer: result.buffer,
        renderer: 'puppeteer' as const,
      };
    }

    return {
      success: false,
      error: result.error,
    };
  }) as Promise<RenderResult>;
}

export function getRenderQueueStats() {
  return {
    satori: { size: satoriQueue.size, pending: satoriQueue.pending },
    puppeteer: { size: puppeteerQueue.size, pending: puppeteerQueue.pending },
    composition: { size: compositionQueue.size, pending: compositionQueue.pending },
  };
}
