import fs from 'node:fs';
import path from 'node:path';

export interface FontConfig {
  name: string;
  data: ArrayBuffer;
  weight: 400 | 600 | 700;
  style: 'normal';
}

const FONTS_DIR = path.resolve(process.cwd(), 'fonts');

let cachedFonts: FontConfig[] | null = null;
const brandFontsCache = new Map<string, FontConfig[]>();

export async function loadDefaultFonts(): Promise<FontConfig[]> {
  if (cachedFonts) return cachedFonts;

  const fontFiles: { file: string; name: string; weight: 400 | 600 | 700 }[] = [
    { file: 'Inter-Regular.woff', name: 'Inter', weight: 400 },
    { file: 'Inter-SemiBold.woff', name: 'Inter', weight: 600 },
    { file: 'Inter-Bold.woff', name: 'Inter', weight: 700 },
  ];

  cachedFonts = await Promise.all(
    fontFiles.map(async ({ file, name, weight }) => {
      const filePath = path.join(FONTS_DIR, file);
      const buffer = await fs.promises.readFile(filePath);
      return {
        name,
        data: buffer.buffer as ArrayBuffer,
        weight,
        style: 'normal' as const,
      };
    })
  );

  return cachedFonts;
}

export async function loadBrandFonts(brandSlug: string): Promise<FontConfig[]> {
  const cached = brandFontsCache.get(brandSlug);
  if (cached) return cached;

  const brandFontsDir = path.resolve(process.cwd(), 'data', 'brands', brandSlug, 'fonts');

  if (!fs.existsSync(brandFontsDir)) {
    brandFontsCache.set(brandSlug, []);
    return [];
  }

  const files = await fs.promises.readdir(brandFontsDir);
  const woffFiles = files.filter(f => f.endsWith('.woff') || f.endsWith('.ttf') || f.endsWith('.otf'));

  const fonts = await Promise.all(
    woffFiles.map(async (file) => {
      const filePath = path.join(brandFontsDir, file);
      const buffer = await fs.promises.readFile(filePath);
      const baseName = file.replace(/\.(woff|ttf|otf)$/, '');
      const isBold = /bold/i.test(baseName);
      const isSemiBold = /semibold|semi-bold/i.test(baseName);
      const fontName = baseName.replace(/[-_]?(Regular|Bold|SemiBold|Semi-Bold|Light|Medium)/i, '');

      return {
        name: fontName || baseName,
        data: buffer.buffer as ArrayBuffer,
        weight: (isBold ? 700 : isSemiBold ? 600 : 400) as 400 | 600 | 700,
        style: 'normal' as const,
      };
    })
  );

  brandFontsCache.set(brandSlug, fonts);
  return fonts;
}

export async function getAllFonts(brandSlug?: string): Promise<FontConfig[]> {
  const defaultFonts = await loadDefaultFonts();
  if (!brandSlug) return defaultFonts;

  const brandFonts = await loadBrandFonts(brandSlug);
  return [...defaultFonts, ...brandFonts];
}
