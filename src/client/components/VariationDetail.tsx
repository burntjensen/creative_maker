import { useEffect } from 'react';

interface Props {
  variation: {
    index: number;
    adSize: string;
    imagePath: string;
  };
  onClose: () => void;
}

export default function VariationDetail({ variation, onClose }: Props) {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 bg-black/80 flex items-center justify-center p-8 z-50"
      onClick={onClose}
    >
      <div
        className="bg-gray-900 rounded-xl max-w-4xl max-h-[90vh] overflow-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800">
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-300">Variation #{variation.index + 1}</span>
            <span className="text-xs text-gray-500 font-mono bg-gray-800 px-2 py-0.5 rounded">
              {variation.adSize}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={variation.imagePath}
              download
              className="px-3 py-1 bg-gray-800 rounded text-xs text-gray-300 hover:bg-gray-700"
            >
              Download
            </a>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-300 text-lg"
            >
              x
            </button>
          </div>
        </div>

        <div className="p-6 flex items-center justify-center bg-gray-950">
          <img
            src={variation.imagePath}
            alt={`Variation ${variation.index + 1}`}
            className="max-w-full max-h-[70vh] object-contain"
          />
        </div>
      </div>
    </div>
  );
}
