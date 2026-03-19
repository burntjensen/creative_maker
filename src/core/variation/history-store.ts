import fs from 'node:fs';
import path from 'node:path';
import type { VariationHistoryEntry } from '../../shared/types';

const HISTORY_DIR = path.resolve(process.cwd(), 'data', 'history');
const MAX_ENTRIES = 100;

function getHistoryPath(brandSlug: string): string {
  return path.join(HISTORY_DIR, `${brandSlug}.json`);
}

export function normalizeHeadlineFingerprint(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export async function loadVariationHistory(brandSlug: string): Promise<VariationHistoryEntry[]> {
  const filePath = getHistoryPath(brandSlug);
  if (!fs.existsSync(filePath)) {
    return [];
  }

  try {
    const raw = await fs.promises.readFile(filePath, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed as VariationHistoryEntry[] : [];
  } catch (error) {
    console.warn(`Failed to read variation history for ${brandSlug}:`, error);
    return [];
  }
}

export async function appendVariationHistory(
  brandSlug: string,
  entries: VariationHistoryEntry[]
): Promise<VariationHistoryEntry[]> {
  if (!entries.length) {
    return loadVariationHistory(brandSlug);
  }

  await fs.promises.mkdir(HISTORY_DIR, { recursive: true });
  const existing = await loadVariationHistory(brandSlug);
  const next = [...existing, ...entries].slice(-MAX_ENTRIES);
  await fs.promises.writeFile(getHistoryPath(brandSlug), JSON.stringify(next, null, 2));
  return next;
}
