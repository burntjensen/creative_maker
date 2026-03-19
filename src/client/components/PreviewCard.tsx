interface Props {
  index: number;
  adSize: string;
  imagePath: string;
  onClick: () => void;
}

export default function PreviewCard({ index, adSize, imagePath, onClick }: Props) {
  return (
    <div
      onClick={onClick}
      className="group relative bg-gray-900 border border-gray-800 rounded-lg overflow-hidden cursor-pointer hover:border-gray-600 transition-colors"
    >
      <div className="aspect-square flex items-center justify-center p-2 bg-gray-950">
        <img
          src={imagePath}
          alt={`Variation ${index + 1}`}
          className="max-w-full max-h-full object-contain"
          loading="lazy"
        />
      </div>
      <div className="px-2 py-1.5 flex items-center justify-between">
        <span className="text-xs text-gray-400">#{index + 1}</span>
        <span className="text-xs text-gray-500 font-mono">{adSize}</span>
      </div>
      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors pointer-events-none" />
    </div>
  );
}
