import { useState, useCallback, useRef } from 'react';
import { post } from '../utils/api';
import type { SSEEvent, GenerateResponse } from '../../shared/types';

interface RenderedVariation {
  index: number;
  adSize: string;
  imagePath: string;
}

interface FailedVariation {
  index: number;
  error: string;
}

export function useGeneration() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [phase, setPhase] = useState<string>('');
  const [rendered, setRendered] = useState<RenderedVariation[]>([]);
  const [failed, setFailed] = useState<FailedVariation[]>([]);
  const [totalVariations, setTotalVariations] = useState(0);
  const [jobId, setJobId] = useState<string | null>(null);
  const [complete, setComplete] = useState(false);
  const eventSourceRef = useRef<EventSource | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const completeRef = useRef(false);

  const startGeneration = useCallback(async (opts: {
    brandSlug: string;
    description: string;
    adSizeIds: string[];
    variationCount: number;
    uploadId?: string;
  }) => {
    setIsGenerating(true);
    setPhase('starting');
    setRendered([]);
    setFailed([]);
    setComplete(false);
    completeRef.current = false;
    setError(null);
    if (reconnectTimerRef.current) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }

    try {
      const { jobId: newJobId } = await post<GenerateResponse>('/generate', {
        ...opts,
        creativeProcess: 'spec-led',
      });
      setJobId(newJobId);

      // Connect to SSE
      const connect = () => {
        const es = new EventSource(`/api/generate/${newJobId}/status`);
        eventSourceRef.current = es;

        es.onmessage = (event) => {
          const data: SSEEvent = JSON.parse(event.data);

          switch (data.type) {
            case 'phase':
              setPhase(data.status && data.status !== 'started' && data.status !== 'complete'
                ? `${data.phase}:${data.status}`
                : data.phase);
              break;
            case 'variation_started':
              setTotalVariations(data.total);
              break;
            case 'variation_rendered':
              setRendered(prev => [...prev, {
                index: data.index,
                adSize: data.adSize,
                imagePath: data.imagePath,
              }]);
              break;
            case 'variation_failed':
              setFailed(prev => [...prev, {
                index: data.index,
                error: data.error,
              }]);
              setError(prev => prev ?? data.error);
              break;
            case 'job_failed':
              setError(data.error);
              break;
            case 'batch_complete':
              if (data.successCount === 0 && data.failureCount > 0) {
                setError(prev => prev ?? 'Generation completed with failures. Check the error details above and try again.');
              }
              setComplete(true);
              completeRef.current = true;
              setIsGenerating(false);
              es.close();
              break;
          }
        };

        es.onerror = () => {
          es.close();
          if (!completeRef.current) {
            reconnectTimerRef.current = window.setTimeout(() => {
              if (eventSourceRef.current === es) {
                connect();
              }
            }, 1500);
          }
        };
      };

      connect();
    } catch (err) {
      setIsGenerating(false);
      setError(err instanceof Error ? err.message : 'Failed to start generation');
      throw err;
    }
  }, []);

  const cancelGeneration = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
    }
    if (reconnectTimerRef.current) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    completeRef.current = true;
    setIsGenerating(false);
  }, []);

  return {
    isGenerating,
    phase,
    rendered,
    failed,
    totalVariations,
    jobId,
    complete,
    error,
    startGeneration,
    cancelGeneration,
    completedCount: rendered.length + failed.length,
  };
}
