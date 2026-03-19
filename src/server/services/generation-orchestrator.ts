import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { runSpecLedGeneration } from '../../core/orchestration/generate-creative';
import type { GenerationState } from '../../core/orchestration/job-types';
import type {
  BrandProfile,
  CreativeProcess,
  GenerationJob,
} from '../../shared/types';
import { AD_SIZES } from '../../shared/constants';

const jobs = new Map<string, GenerationState>();

function loadBrand(slug: string): BrandProfile {
  const brandPath = path.resolve(process.cwd(), 'data', 'brands', slug, 'brand.json');
  return JSON.parse(fs.readFileSync(brandPath, 'utf-8'));
}

function normalizeCreativeProcess(creativeProcess?: CreativeProcess): CreativeProcess {
  if (creativeProcess === 'react-to-image' || creativeProcess === 'nano-banana' || creativeProcess === 'spec-led') {
    return creativeProcess;
  }
  return 'spec-led';
}

export function createJob(opts: {
  brandSlug: string;
  description?: string;
  creativeProcess?: CreativeProcess;
  adSizeIds: string[];
  variationCount: number;
  uploadId?: string;
}): string {
  const jobId = crypto.randomUUID().slice(0, 8);
  const brand = loadBrand(opts.brandSlug);
  const adSizes = AD_SIZES.filter(size => opts.adSizeIds.includes(size.id));
  const creativeProcess = normalizeCreativeProcess(opts.creativeProcess);

  const job: GenerationJob = {
    id: jobId,
    brandSlug: opts.brandSlug,
    uploadId: opts.uploadId,
    description: opts.description || '',
    creativeProcess,
    pipelineMode: 'spec-led',
    adSizes,
    variationCount: opts.variationCount,
    status: 'pending',
    createdAt: new Date().toISOString(),
    timing: {
      startedAt: Date.now(),
    },
    rendererStats: {
      browserCount: 0,
      satoriCount: 0,
      puppeteerCount: 0,
      failedCount: 0,
    },
  };

  const state: GenerationState = {
    job,
    brand,
    creativeIntent: null,
    copyVariants: [],
    templateCode: null,
    variations: [],
    listeners: new Set(),
  };

  jobs.set(jobId, state);

  runSpecLedGeneration(state).catch(error => {
    console.error(`Job ${jobId} failed:`, error);
    state.job.status = 'failed';
    state.job.error = error instanceof Error ? error.message : String(error);
    for (const listener of state.listeners) {
      try {
        listener({ type: 'job_failed', error: state.job.error });
        listener({ type: 'batch_complete', jobId, successCount: 0, failureCount: state.variations.length });
      } catch {
        // Ignore listener failures.
      }
    }
  });

  return jobId;
}

export function addListener(jobId: string, listener: (event: import('../../shared/types').SSEEvent) => void): () => void {
  const state = jobs.get(jobId);
  if (!state) throw new Error(`Job ${jobId} not found`);
  state.listeners.add(listener);
  return () => state.listeners.delete(listener);
}

export function getJob(jobId: string): GenerationState | undefined {
  return jobs.get(jobId);
}
