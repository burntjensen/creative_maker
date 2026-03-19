/**
 * Regression tests for the spec-led creative pipeline.
 * Run with: npx tsx src/tests/pipeline.test.ts
 */

import assert from 'node:assert';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import { once } from 'node:events';
import type {
  BrandProfile,
  CreativeIntent,
  GenerateRequest,
  GenerationJob,
  SSEEvent,
  Variation,
} from '../shared/types';
import { getAspectFamily } from '../core/layout/aspect-utils';
import { calculateVariationBudget } from '../core/variation/variation-budget';
import { validateTemplateRegistry, getTemplateFamily } from '../core/layout/template-registry';
import { selectCandidateFamilies, selectVariantId } from '../core/layout/family-selector';
import { compileSceneSpec } from '../core/layout/scene-compiler';
import { buildQaReport } from '../core/qa/deterministic-checks';
import { buildRepairAttempts } from '../core/qa/repair-loop';
import { readCachedGeneratedAsset } from '../core/assets/asset-cache';
import { generateDecorativeAssets } from '../core/assets/generated-asset-service';
import { buildGenerativeZonePrompt, resolveZonePixelBounds } from '../core/assets/generative-zones';
import { getBrowserRenderQueueStats, isRequiredComponentMissing } from '../core/render/browser-renderer';
import { createGenerationRouter } from '../server/routes/generation';

function describe(name: string, fn: () => void | Promise<void>) {
  console.log(`\n📋 ${name}`);
  const result = fn();
  if (result && typeof result.then === 'function') {
    result.catch(err => {
      console.log(`  ✗ ${name}`);
      console.error(`    ${err instanceof Error ? err.message : err}`);
      process.exitCode = 1;
    });
  }
}

let queue = Promise.resolve();

function test(name: string, fn: () => void | Promise<void>) {
  queue = queue.then(async () => {
    try {
      await fn();
      console.log(`  ✓ ${name}`);
    } catch (err) {
      console.log(`  ✗ ${name}`);
      console.error(`    ${err instanceof Error ? err.message : err}`);
      process.exitCode = 1;
    }
  });
}

const brand: BrandProfile = {
  slug: 'test',
  name: 'Test Brand',
  description: 'Structured workflow automation for growing teams',
  logoPath: '',
  colors: {
    primary: '#0C1B54',
    secondary: '#18A9E7',
    accent: '#F59E0B',
    background: '#F7F4EE',
    text: '#111111',
  },
  fonts: ['Inter'],
  tone: 'Professional and modern',
  callsToAction: ['Get Demo', 'See It Live', 'Start Today'],
};

const baseIntent: CreativeIntent = {
  campaignGoal: 'Prove the product saves time',
  audience: 'Operations leaders',
  offer: 'Workflow automation',
  messageGrammar: 'proof-led',
  tone: ['professional', 'modern'],
  visualMetaphor: 'transformation',
  productUiRequired: false,
  textDensity: 'medium',
  structureStrictness: 'high',
  noveltyTarget: 'medium',
  lockedContent: [],
  optionalContent: [],
  referenceSignals: ['split-layout-cue'],
};

const testSizes = [
  { id: 'wide', name: 'Wide', width: 970, height: 250, platform: 'google' as const, category: 'Leaderboard' },
  { id: 'square', name: 'Square', width: 1080, height: 1080, platform: 'facebook' as const, category: 'Feed' },
  { id: 'tall', name: 'Tall', width: 1080, height: 1920, platform: 'facebook' as const, category: 'Stories' },
];

describe('Aspect Family Classification', () => {
  test('classifies wide sizes correctly', () => {
    assert.strictEqual(getAspectFamily(testSizes[0]), 'wide');
  });

  test('classifies square sizes correctly', () => {
    assert.strictEqual(getAspectFamily(testSizes[1]), 'square');
  });

  test('classifies tall sizes correctly', () => {
    assert.strictEqual(getAspectFamily(testSizes[2]), 'tall');
  });
});

describe('Template Registry', () => {
  test('registry validates cleanly', () => {
    assert.deepStrictEqual(validateTemplateRegistry(), []);
  });
});

describe('Variation Budget', () => {
  test('maps novelty levels to expected variance', () => {
    assert.deepStrictEqual(calculateVariationBudget({ ...baseIntent, noveltyTarget: 'low' }), {
      structureVariance: 'low',
      skinVariance: 'low',
      copyVariance: 'medium',
      decorativeVariance: 'low',
    });
    assert.deepStrictEqual(calculateVariationBudget({ ...baseIntent, noveltyTarget: 'high' }), {
      structureVariance: 'medium',
      skinVariance: 'high',
      copyVariance: 'high',
      decorativeVariance: 'high',
    });
  });
});

describe('Family Selection', () => {
  test('prefers proof-hero for proof-led briefs', () => {
    const ranked = selectCandidateFamilies({
      intent: baseIntent,
      adSizes: testSizes,
      history: [],
      currentJobFamilyIds: [],
    });

    assert.strictEqual(ranked[0]?.familyId, 'proof-hero');
  });

  test('routes product-ui-required briefs to product-card first', () => {
    const ranked = selectCandidateFamilies({
      intent: { ...baseIntent, messageGrammar: 'product-led', productUiRequired: true },
      adSizes: testSizes,
      history: [],
      currentJobFamilyIds: [],
    });

    assert.strictEqual(ranked[0]?.familyId, 'product-card');
    assert.strictEqual(ranked.every(entry => entry.familyId === 'product-card'), true);
  });

  test('history and current-job penalties influence ranking', () => {
    const ranked = selectCandidateFamilies({
      intent: baseIntent,
      adSizes: testSizes,
      history: [
        {
          familyId: 'proof-hero',
          variantId: 'left-stats',
          messageGrammar: 'proof-led',
          ctaPlacement: 'below-copy',
          motifKey: 'halo-grid',
          headlineFingerprint: 'proof',
          createdAt: new Date().toISOString(),
        },
      ],
      currentJobFamilyIds: ['proof-hero'],
    });

    assert.notStrictEqual(ranked[0]?.familyId, 'proof-hero');
  });

  test('variant selection rotates based on history', () => {
    const family = getTemplateFamily('proof-hero');
    const variantId = selectVariantId({
      family,
      history: [{
        familyId: 'proof-hero',
        variantId: family.variants[0].id,
        messageGrammar: 'proof-led',
        ctaPlacement: 'below-copy',
        motifKey: family.variants[0].motifKey,
        headlineFingerprint: 'same',
        createdAt: new Date().toISOString(),
      }],
      variationIndex: 0,
    });

    assert.strictEqual(variantId, family.variants[1].id);
  });
});

describe('Scene Compilation', () => {
  test('compiles a product-card scene with deterministic metadata', () => {
    const family = getTemplateFamily('product-card');
    const scene = compileSceneSpec({
      family,
      variant: family.variants[0],
      aspectFamily: 'wide',
      brand,
      intent: { ...baseIntent, productUiRequired: true, messageGrammar: 'product-led' },
      copy: {
        index: 0,
        headline: 'Run the whole workflow in one place',
        subheadline: 'Bring approvals, reporting, and next steps into a single card.',
        ctaText: 'See It Live',
      },
      description: 'Show the product UI clearly with stats',
      variationBudget: calculateVariationBudget(baseIntent),
    });

    assert.strictEqual(scene.familyId, 'product-card');
    assert.strictEqual(scene.variantId, family.variants[0].id);
    assert.strictEqual(scene.generativeZones.length, 1);
    assert.strictEqual(scene.generativeZones[0]?.allowText, false);
    assert.strictEqual(scene.generativeZones[0]?.allowUi, false);
    assert.strictEqual(scene.components.some(component => component.type === 'stat-blocks'), true);
  });
});

describe('Generative Assets', () => {
  test('builds bounded prompts with explicit safety rules', () => {
    const family = getTemplateFamily('proof-hero');
    const scene = compileSceneSpec({
      family,
      variant: family.variants[0],
      aspectFamily: 'square',
      brand,
      intent: baseIntent,
      copy: {
        index: 0,
        headline: 'Show the proof behind workflow automation',
        subheadline: 'Make the lift visible across every format.',
        ctaText: 'Get Demo',
      },
      description: 'Need a proof-led ad',
      variationBudget: calculateVariationBudget(baseIntent),
    });

    const zone = scene.generativeZones[0]!;
    const prompt = buildGenerativeZonePrompt({
      brand,
      scene,
      zone,
      adSize: testSizes[1],
    });
    const bounds = resolveZonePixelBounds({
      scene,
      zone,
      adSize: testSizes[1],
    });

    assert.strictEqual(prompt.includes('no text'), true);
    assert.strictEqual(prompt.includes('no UI'), true);
    assert.strictEqual(prompt.includes('no logos'), true);
    assert.strictEqual(bounds.width > 0, true);
    assert.strictEqual(bounds.height > 0, true);
  });

  test('creates and reuses cached decorative assets', async () => {
    const cacheDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'creative-maker-assets-'));
    const family = getTemplateFamily('split-panel');
    const scene = compileSceneSpec({
      family,
      variant: family.variants[0],
      aspectFamily: 'square',
      brand,
      intent: baseIntent,
      copy: {
        index: 0,
        headline: 'A clearer path to workflow automation',
        subheadline: 'Keep the layout structured while the visual layer stays dynamic.',
        ctaText: 'See It Live',
      },
      description: 'Need a split layout visual',
      variationBudget: calculateVariationBudget({ ...baseIntent, noveltyTarget: 'high' }),
    });

    try {
      const first = await generateDecorativeAssets({
        brand,
        scene,
        adSize: testSizes[1],
        cacheDir,
        preferModel: false,
      });

      assert.strictEqual(first.length, 1);
      assert.strictEqual(first[0]?.source, 'fallback');

      const second = await generateDecorativeAssets({
        brand,
        scene,
        adSize: testSizes[1],
        cacheDir,
        preferModel: false,
      });

      assert.strictEqual(second.length, 1);
      assert.strictEqual(second[0]?.source, 'cache');
      assert.strictEqual(second[0]?.cacheKey, first[0]?.cacheKey);

      const cached = await readCachedGeneratedAsset({
        brandSlug: brand.slug,
        cacheKey: first[0]!.cacheKey,
        cacheDir,
      });

      assert.strictEqual(Boolean(cached), true);
      assert.strictEqual(cached?.dataUri.startsWith('data:'), true);
    } finally {
      await fs.promises.rm(cacheDir, { recursive: true, force: true });
    }
  });
});

describe('QA And Repair', () => {
  test('builds a blocking QA report from metrics', () => {
    const report = buildQaReport({
      metrics: {
        overflowCount: 1,
        overlapCount: 0,
        contrastFailures: 0,
        missingComponentCount: 0,
        literalCopyFidelity: 1,
      },
    });

    assert.strictEqual(report.passed, false);
    assert.strictEqual(report.errors.length > 0, true);
  });

  test('creates the expected repair sequence', () => {
    const family = getTemplateFamily('proof-hero');
    const attempts = buildRepairAttempts({
      selectedFamily: family,
      selectedVariantId: family.variants[0].id,
      rankedFamilies: [
        {
          familyId: 'proof-hero',
          name: 'Proof Hero',
          supportedMessageGrammars: family.supportedMessageGrammars,
          supportsProductUi: false,
          supportedTextDensity: family.supportedTextDensity,
          aspectSupport: family.supportedAspectFamilies,
          strictness: family.defaultStrictness,
          noveltyProfile: family.noveltyProfile,
          score: 90,
        },
        {
          familyId: 'split-panel',
          name: 'Split Panel',
          supportedMessageGrammars: ['comparison'],
          supportsProductUi: false,
          supportedTextDensity: ['medium'],
          aspectSupport: ['wide', 'square', 'tall'],
          strictness: 'medium',
          noveltyProfile: 'balanced',
          score: 70,
        },
      ],
    });

    assert.strictEqual(attempts.length, 3);
    assert.strictEqual(attempts[0].reason, 'fit-adjustment');
    assert.strictEqual(attempts[1].reason, 'variant-fallback');
    assert.strictEqual(attempts[2].family.familyId, 'split-panel');
  });
});

describe('Renderer Queue Stats', () => {
  test('returns browser-backed queue stats with legacy keys', () => {
    const stats = getBrowserRenderQueueStats();
    assert.strictEqual(typeof stats.browser.size, 'number');
    assert.strictEqual(typeof stats.puppeteer.size, 'number');
    assert.strictEqual(stats.satori.size, 0);
  });

  test('treats a loaded brand logo as satisfying a required component', () => {
    assert.strictEqual(isRequiredComponentMissing({
      type: 'brand',
      textContent: '',
      hasLoadedImage: true,
    }), false);

    assert.strictEqual(isRequiredComponentMissing({
      type: 'brand',
      textContent: '',
      hasLoadedImage: false,
    }), true);
  });
});

describe('Generation Route Compatibility', () => {
  async function withServer(handler: express.Express, fn: (baseUrl: string) => Promise<void>) {
    const server = http.createServer(handler);
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');

    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;
    const baseUrl = `http://127.0.0.1:${port}`;

    try {
      await fn(baseUrl);
    } finally {
      server.close();
      await once(server, 'close');
    }
  }

  function createMockState(): {
    job: GenerationJob;
    copyVariants: [];
    creativeIntent: CreativeIntent;
    templateCode: null;
    variations: Variation[];
  } {
    return {
      job: {
        id: 'job-1234',
        brandSlug: 'test',
        description: 'Test',
        creativeProcess: 'spec-led',
        pipelineMode: 'spec-led',
        adSizes: testSizes,
        variationCount: 1,
        status: 'pending',
        createdAt: new Date().toISOString(),
      },
      copyVariants: [],
      creativeIntent: baseIntent,
      templateCode: null,
      variations: [
        {
          index: 0,
          copyVariant: {
            index: 0,
            headline: 'Hi',
            subheadline: 'There',
            ctaText: 'Click',
          },
          adSize: testSizes[0],
          code: '',
          status: 'success',
          imagePath: '/api/output/job-1234/variation-001-970x250.png',
          renderer: 'puppeteer',
        },
      ],
    };
  }

  test('accepts generate requests without creativeProcess', async () => {
    const calls: Array<GenerateRequest> = [];
    const app = express();
    app.use(express.json());
    app.use('/api/generate', createGenerationRouter({
      createJob: (payload) => {
        calls.push(payload as GenerateRequest);
        return 'job-1234';
      },
      addListener: () => () => {},
      getJob: () => createMockState() as any,
      getRenderQueueStats: () => getBrowserRenderQueueStats(),
    }));

    await withServer(app, async baseUrl => {
      const response = await fetch(`${baseUrl}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brandSlug: 'test',
          description: 'Need a proof-led ad',
          adSizeIds: ['wide'],
          variationCount: 1,
        }),
      });

      assert.strictEqual(response.status, 200);
      const body = await response.json() as { jobId: string };
      assert.strictEqual(body.jobId, 'job-1234');
      assert.strictEqual(calls[0]?.creativeProcess, undefined);
    });
  });

  test('still accepts legacy creativeProcess values and streams SSE output', async () => {
    const app = express();
    app.use(express.json());
    app.use('/api/generate', createGenerationRouter({
      createJob: () => 'job-1234',
      addListener: (_jobId, listener) => {
        setTimeout(() => {
          listener({
            type: 'batch_complete',
            jobId: 'job-1234',
            successCount: 1,
            failureCount: 0,
          });
        }, 5);
        return () => {};
      },
      getJob: () => createMockState() as any,
      getRenderQueueStats: () => getBrowserRenderQueueStats(),
    }));

    await withServer(app, async baseUrl => {
      const postResponse = await fetch(`${baseUrl}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brandSlug: 'test',
          description: 'Legacy request',
          creativeProcess: 'nano-banana',
          adSizeIds: ['wide'],
          variationCount: 1,
        }),
      });

      assert.strictEqual(postResponse.status, 200);

      const sseResponse = await fetch(`${baseUrl}/api/generate/job-1234/status`);
      const sseText = await sseResponse.text();
      assert.strictEqual(sseResponse.status, 200);
      assert.strictEqual(sseText.includes('"type":"variation_rendered"'), true);
      assert.strictEqual(sseText.includes('"type":"batch_complete"'), true);
    });
  });
});

await queue;
console.log('\n✅ All tests completed');
