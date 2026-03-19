import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import type { FontConfig } from './font-loader';

export interface SatoriRenderResult {
  success: true;
  buffer: Buffer;
  renderer: 'satori';
}

export interface SatoriRenderError {
  success: false;
  error: string;
  renderer: 'satori';
}

export type SatoriResult = SatoriRenderResult | SatoriRenderError;

export async function renderWithSatori(
  element: React.ReactNode,
  width: number,
  height: number,
  fonts: FontConfig[]
): Promise<SatoriResult> {
  try {
    const svg = await satori(element as any, {
      width,
      height,
      fonts: fonts.map(f => ({
        name: f.name,
        data: f.data,
        weight: f.weight,
        style: f.style,
      })),
    });

    const resvg = new Resvg(svg, {
      fitTo: { mode: 'width', value: width },
    });
    const pngData = resvg.render();
    const pngBuffer = pngData.asPng();

    return {
      success: true,
      buffer: Buffer.from(pngBuffer),
      renderer: 'satori',
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : String(err),
      renderer: 'satori',
    };
  }
}
