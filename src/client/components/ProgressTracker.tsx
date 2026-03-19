interface Props {
  phase: string;
  completedCount: number;
  totalVariations: number;
  isGenerating: boolean;
  onCancel: () => void;
}

export default function ProgressTracker({
  phase,
  completedCount,
  totalVariations,
  isGenerating,
  onCancel,
}: Props) {
  if (!isGenerating && completedCount === 0) return null;

  const progress = totalVariations > 0 ? (completedCount / totalVariations) * 100 : 0;

  const phaseLabel = (() => {
    if (phase.startsWith('rendering:building_master_creative_and_copy:')) {
      const size = phase.split(':').slice(2).join(':');
      return `Building master creative and writing copy (${size})...`;
    }

    if (phase.startsWith('rendering:building_master_creative:')) {
      const size = phase.split(':').slice(2).join(':');
      return `Building master creative (${size})...`;
    }

    if (phase === 'rendering:compositing_variations') {
      return 'Applying copy variations...';
    }

    return {
      starting: 'Starting...',
      template: 'Building base template...',
      variants: 'Writing copy variations...',
      rendering: 'Generating images...',
    }[phase] || phase;
  })();

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 mb-4">
      <div className="flex items-center justify-between mb-2">
        <div>
          <span className="text-sm text-gray-300">{phaseLabel}</span>
          {totalVariations > 0 && (
            <span className="text-sm text-gray-500 ml-2">
              {completedCount}/{totalVariations}
            </span>
          )}
        </div>
        {isGenerating && (
          <button
            onClick={onCancel}
            className="text-xs text-gray-500 hover:text-red-400"
          >
            Cancel
          </button>
        )}
      </div>

      <div className="w-full bg-gray-800 rounded-full h-2">
        <div
          className="bg-blue-500 h-2 rounded-full transition-all duration-300"
          style={{ width: `${Math.max(progress, isGenerating ? 2 : 0)}%` }}
        />
      </div>
    </div>
  );
}
