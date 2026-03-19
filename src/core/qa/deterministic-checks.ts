import type { QaMetrics, QaReport } from '../../shared/types';

export function createEmptyQaMetrics(): QaMetrics {
  return {
    overflowCount: 0,
    overlapCount: 0,
    contrastFailures: 0,
    missingComponentCount: 0,
    literalCopyFidelity: 1,
  };
}

export function buildQaReport(opts: {
  metrics: QaMetrics;
  warnings?: string[];
}): QaReport {
  const errors: string[] = [];
  const warnings = opts.warnings || [];

  if (opts.metrics.overflowCount > 0) {
    errors.push(`Detected ${opts.metrics.overflowCount} overflowing components`);
  }

  if (opts.metrics.overlapCount > 0) {
    errors.push(`Detected ${opts.metrics.overlapCount} overlapping components`);
  }

  if (opts.metrics.contrastFailures > 0) {
    errors.push(`Detected ${opts.metrics.contrastFailures} contrast failures`);
  }

  if (opts.metrics.missingComponentCount > 0) {
    errors.push(`Missing ${opts.metrics.missingComponentCount} required components`);
  }

  if (opts.metrics.literalCopyFidelity < 1) {
    errors.push('Literal copy fidelity check failed');
  }

  return {
    passed: errors.length === 0,
    errors,
    warnings,
    metrics: opts.metrics,
  };
}

export function isQaFailureBlocking(report: QaReport): boolean {
  return !report.passed;
}
