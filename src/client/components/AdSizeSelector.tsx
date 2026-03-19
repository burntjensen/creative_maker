import { AD_SIZES } from '../../shared/constants';
import type { AdSize } from '../../shared/types';

interface Props {
  selectedIds: string[];
  onChange: (ids: string[]) => void;
}

export default function AdSizeSelector({ selectedIds, onChange }: Props) {
  const googleSizes = AD_SIZES.filter(s => s.platform === 'google');
  const facebookSizes = AD_SIZES.filter(s => s.platform === 'facebook');

  const toggle = (id: string) => {
    onChange(
      selectedIds.includes(id)
        ? selectedIds.filter(s => s !== id)
        : [...selectedIds, id]
    );
  };

  const toggleAll = () => {
    if (selectedIds.length === AD_SIZES.length) {
      onChange([]);
    } else {
      onChange(AD_SIZES.map(s => s.id));
    }
  };

  const SizeGroup = ({ label, sizes }: { label: string; sizes: AdSize[] }) => (
    <div>
      <div className="text-xs text-gray-500 font-medium mb-1">{label}</div>
      <div className="space-y-1">
        {sizes.map(size => (
          <label
            key={size.id}
            className="flex items-center gap-2 px-2 py-1 rounded hover:bg-gray-800 cursor-pointer"
          >
            <input
              type="checkbox"
              checked={selectedIds.includes(size.id)}
              onChange={() => toggle(size.id)}
              className="rounded border-gray-600 bg-gray-700 text-blue-500 focus:ring-blue-500 focus:ring-offset-0"
            />
            <span className="text-sm text-gray-300">{size.width}x{size.height}</span>
            <span className="text-xs text-gray-500">{size.name}</span>
          </label>
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">Ad Sizes</label>
        <button
          onClick={toggleAll}
          className="text-xs text-blue-400 hover:text-blue-300"
        >
          {selectedIds.length === AD_SIZES.length ? 'None' : 'All'}
        </button>
      </div>
      <SizeGroup label="Google Display" sizes={googleSizes} />
      <SizeGroup label="Facebook / Meta" sizes={facebookSizes} />
    </div>
  );
}
