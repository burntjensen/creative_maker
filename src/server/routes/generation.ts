import { Router } from 'express';
import { createJob, addListener, getJob } from '../services/generation-orchestrator';
import { getRenderQueueStats } from '../../renderer';
import type { GenerateRequest, SSEEvent } from '../../shared/types';

interface GenerationRouterDeps {
  createJob: typeof createJob;
  addListener: typeof addListener;
  getJob: typeof getJob;
  getRenderQueueStats: typeof getRenderQueueStats;
}

const defaultDeps: GenerationRouterDeps = {
  createJob,
  addListener,
  getJob,
  getRenderQueueStats,
};

export function createGenerationRouter(deps: GenerationRouterDeps = defaultDeps) {
  const router = Router();

  router.post('/', (req, res) => {
    try {
      const { brandSlug, uploadId, description, creativeProcess, adSizeIds, variationCount } = req.body as GenerateRequest;
      const trimmedDescription = description?.trim() || '';

      if (!brandSlug || !adSizeIds?.length) {
        return res.status(400).json({ error: 'brandSlug and adSizeIds are required' });
      }

      const jobId = deps.createJob({
        brandSlug,
        description: trimmedDescription,
        creativeProcess,
        adSizeIds,
        variationCount: variationCount || 50,
        uploadId,
      });

      return res.json({ jobId });
    } catch (err) {
      return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to start generation' });
    }
  });

  router.get('/:jobId/status', (req, res) => {
    const { jobId } = req.params;
    const state = deps.getJob(jobId);

    if (!state) {
      return res.status(404).json({ error: 'Job not found' });
    }

    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    res.write(': connected\n\n');

    const send = (event: SSEEvent) => {
      res.write(`data: ${JSON.stringify(event)}\n\n`);
    };

    const heartbeat = setInterval(() => {
      res.write(': keepalive\n\n');
    }, 15000);

    for (const variation of state.variations) {
      if (variation.status === 'success' && variation.imagePath) {
        send({
          type: 'variation_rendered',
          index: variation.index,
          adSize: `${variation.adSize.width}x${variation.adSize.height}`,
          imagePath: variation.imagePath,
        });
      } else if (variation.status === 'failed') {
        send({
          type: 'variation_failed',
          index: variation.index,
          error: variation.error || 'Unknown error',
          retryable: false,
        });
      }
    }

    if (state.job.status === 'complete' || state.job.status === 'failed') {
      if (state.job.status === 'failed' && state.job.error) {
        send({ type: 'job_failed', error: state.job.error });
      }
      const successCount = state.variations.filter(variation => variation.status === 'success').length;
      const failureCount = state.variations.filter(variation => variation.status === 'failed').length;
      send({ type: 'batch_complete', jobId, successCount, failureCount });
      clearInterval(heartbeat);
      res.end();
      return;
    }

    const removeListener = deps.addListener(jobId, event => {
      send(event);
      if (event.type === 'batch_complete') {
        clearInterval(heartbeat);
        res.end();
      }
    });

    req.on('close', () => {
      clearInterval(heartbeat);
      removeListener();
    });

    return undefined;
  });

  router.get('/:jobId', (req, res) => {
    const state = deps.getJob(req.params.jobId);
    if (!state) {
      return res.status(404).json({ error: 'Job not found' });
    }

    return res.json({
      job: state.job,
      copyVariants: state.copyVariants,
      templateCode: state.templateCode,
      creativeIntent: state.creativeIntent,
      variations: state.variations.map(variation => ({
        index: variation.index,
        copyVariant: variation.copyVariant,
        adSize: variation.adSize,
        status: variation.status,
        imagePath: variation.imagePath,
        error: variation.error,
        renderer: variation.renderer,
        timing: variation.timing,
        familyId: variation.familyId,
        variantId: variation.variantId,
        qaReport: variation.qaReport,
        sceneSpec: variation.sceneSpec,
        generatedAssets: variation.generatedAssets,
      })),
      queueStats: deps.getRenderQueueStats(),
    });
  });

  return router;
}

export default createGenerationRouter();
