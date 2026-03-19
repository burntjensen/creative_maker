interface Props {
  variationCount: number;
  onVariationCountChange: (count: number) => void;
  onGenerate: () => void;
  isGenerating: boolean;
  canGenerate: boolean;
}

export default function GenerationControls({
  variationCount,
  onVariationCountChange,
  onGenerate,
  isGenerating,
  canGenerate,
}: Props) {
  return (
    <div className="space-y-2">
      <div className="rounded border border-gray-800 bg-gray-900/60 px-3 py-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">Pipeline</p>
        <p className="mt-1 text-sm text-gray-200">Structured Spec-Led</p>
        <p className="mt-1 text-xs text-gray-500">
          One browser-rendered pipeline with fixed layout families, fit checks, and QA-driven retries.
        </p>
      </div>

      <div className="flex items-center gap-2">
        <label className="text-xs text-gray-500">Copy Variations:</label>
        <select
          value={variationCount}
          onChange={(e) => onVariationCountChange(Number(e.target.value))}
          disabled={isGenerating}
          className="bg-gray-800 border border-gray-700 rounded px-2 py-1 text-sm text-white focus:outline-none"
        >
          {[1, 5, 10, 25, 50].map(n => (
            <option key={n} value={n}>{n}</option>
          ))}
        </select>
      </div>

      <button
        onClick={onGenerate}
        disabled={isGenerating || !canGenerate}
        className={`w-full py-3 rounded-lg text-sm font-bold uppercase tracking-wider transition-colors ${
          isGenerating || !canGenerate
            ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
            : 'bg-blue-600 text-white hover:bg-blue-500 active:bg-blue-700'
        }`}
      >
        {isGenerating ? 'Generating...' : `Generate ${variationCount} ${variationCount === 1 ? 'Variation' : 'Variations'}`}
      </button>
    </div>
  );
}
