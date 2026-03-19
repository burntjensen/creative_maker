import { useState } from 'react';
import type { BrandProfile } from '../../shared/types';

interface Props {
  brands: BrandProfile[];
  activeBrand: BrandProfile | null;
  onSelect: (slug: string) => void;
  onCreate: (name: string, slug: string) => Promise<BrandProfile>;
}

export default function BrandSwitcher({ brands, activeBrand, onSelect, onCreate }: Props) {
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [createError, setCreateError] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const handleCreate = async () => {
    if (!newName.trim()) return;
    const slug = newName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
    setCreateError('');
    setIsCreating(true);
    try {
      await onCreate(newName.trim(), slug);
      setNewName('');
      setShowCreate(false);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to create brand';
      setCreateError(message);
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="space-y-2">
      <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">Brand</label>
      <div className="flex gap-2">
        <select
          value={activeBrand?.slug || ''}
          onChange={(e) => onSelect(e.target.value)}
          disabled={brands.length === 0}
          className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
        >
          {brands.length === 0 && (
            <option value="">No brands available</option>
          )}
          {brands.map(b => (
            <option key={b.slug} value={b.slug}>{b.name}</option>
          ))}
        </select>
        <button
          onClick={() => setShowCreate(!showCreate)}
          className="px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-gray-300 hover:bg-gray-700"
        >
          +
        </button>
      </div>

      {activeBrand && (
        <div className="flex gap-1.5 items-center">
          {Object.values(activeBrand.colors).slice(0, 3).map((color, i) => (
            <div
              key={i}
              className="w-4 h-4 rounded-full border border-gray-600"
              style={{ backgroundColor: color }}
              title={color}
            />
          ))}
          <span className="text-xs text-gray-500 ml-1">{activeBrand.name}</span>
        </div>
      )}

      {brands.length === 1 && (
        <p className="text-xs text-gray-500">Only one brand exists. Add another to switch.</p>
      )}

      {showCreate && (
        <div className="flex gap-2">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Brand name..."
            className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
            onKeyDown={(e) => e.key === 'Enter' && void handleCreate()}
          />
          <button
            onClick={() => void handleCreate()}
            disabled={isCreating}
            className="px-3 py-2 bg-blue-600 rounded-lg text-sm text-white hover:bg-blue-500 disabled:bg-gray-700 disabled:text-gray-400"
          >
            {isCreating ? 'Creating...' : 'Create'}
          </button>
        </div>
      )}

      {createError && (
        <p className="text-xs text-red-400">{createError}</p>
      )}
    </div>
  );
}
