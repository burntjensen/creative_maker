import { useState } from 'react';
import PreviewCard from './PreviewCard';
import VariationDetail from './VariationDetail';

interface RenderedVariation {
  index: number;
  adSize: string;
  imagePath: string;
}

interface Props {
  rendered: RenderedVariation[];
  jobId: string | null;
}

export default function PreviewGrid({ rendered, jobId }: Props) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [filterSize, setFilterSize] = useState<string>('all');

  const sizes = [...new Set(rendered.map(v => v.adSize))];
  const filtered = filterSize === 'all' ? rendered : rendered.filter(v => v.adSize === filterSize);

  const selected = selectedIndex !== null ? rendered.find(v => v.index === selectedIndex) : null;

  if (rendered.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-600">
        <div className="text-center">
          <div className="text-4xl mb-2">{'\u{1F3A8}'}</div>
          <p className="text-sm">Generated ads will appear here</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Filter bar */}
      {sizes.length > 1 && (
        <div className="flex gap-2 mb-4">
          <button
            onClick={() => setFilterSize('all')}
            className={`px-3 py-1 rounded-full text-xs ${
              filterSize === 'all' ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
            }`}
          >
            All ({rendered.length})
          </button>
          {sizes.map(size => (
            <button
              key={size}
              onClick={() => setFilterSize(size)}
              className={`px-3 py-1 rounded-full text-xs font-mono ${
                filterSize === size ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
              }`}
            >
              {size} ({rendered.filter(v => v.adSize === size).length})
            </button>
          ))}
        </div>
      )}

      {/* Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
        {filtered.map(v => (
          <PreviewCard
            key={`${v.index}-${v.adSize}`}
            index={v.index}
            adSize={v.adSize}
            imagePath={v.imagePath}
            onClick={() => setSelectedIndex(v.index)}
          />
        ))}
      </div>

      {/* Download all */}
      {jobId && rendered.length > 0 && (
        <div className="mt-4 flex justify-center">
          <a
            href={`/api/output/${jobId}/download`}
            className="px-4 py-2 bg-gray-800 rounded-lg text-sm text-gray-300 hover:bg-gray-700"
          >
            Download All ({rendered.length} images)
          </a>
        </div>
      )}

      {/* Detail modal */}
      {selected && (
        <VariationDetail
          variation={selected}
          onClose={() => setSelectedIndex(null)}
        />
      )}
    </div>
  );
}
