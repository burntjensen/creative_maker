import { useState, useEffect, useRef } from 'react';
import type { BrandProfile, BrandColors } from '../../shared/types';

interface Props {
  brand: BrandProfile;
  onUpdate: (updates: Partial<BrandProfile>) => void;
  onLogoUpload: (file: File) => Promise<void>;
  onLogoRemove: () => Promise<void>;
}

export default function BrandEditor({ brand, onUpdate, onLogoUpload, onLogoRemove }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [colors, setColors] = useState<BrandColors>(brand.colors);
  const [tone, setTone] = useState(brand.tone);
  const [description, setDescription] = useState(brand.description);
  const [ctas, setCtas] = useState(brand.callsToAction.join(', '));
  const [logoBusy, setLogoBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setColors(brand.colors);
    setTone(brand.tone);
    setDescription(brand.description);
    setCtas(brand.callsToAction.join(', '));
  }, [brand.slug]);

  const save = () => {
    onUpdate({
      colors,
      tone,
      description,
      callsToAction: ctas.split(',').map(s => s.trim()).filter(Boolean),
    });
  };

  const colorFields: { key: keyof BrandColors; label: string }[] = [
    { key: 'primary', label: 'Primary' },
    { key: 'secondary', label: 'Secondary' },
    { key: 'accent', label: 'Accent' },
    { key: 'background', label: 'Background' },
    { key: 'text', label: 'Text' },
  ];

  const logoUrl = brand.logoPath
    ? `/api/brands/${brand.slug}/logo?v=${encodeURIComponent(brand.logoPath)}`
    : null;

  const handleLogoFile = async (file: File) => {
    setLogoBusy(true);
    try {
      await onLogoUpload(file);
    } finally {
      setLogoBusy(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const removeLogo = async () => {
    setLogoBusy(true);
    try {
      await onLogoRemove();
    } finally {
      setLogoBusy(false);
    }
  };

  return (
    <div className="space-y-1">
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center justify-between w-full text-xs font-medium text-gray-400 uppercase tracking-wider hover:text-gray-300"
      >
        <span>Brand Config</span>
        <span className="text-lg">{expanded ? '-' : '+'}</span>
      </button>

      {expanded && (
        <div className="space-y-3 pt-2">
          <div>
            <label className="text-xs text-gray-500">Logo</label>
            <div className="mt-1 rounded-lg border border-gray-700 bg-gray-800/70 p-3 space-y-3">
              {logoUrl ? (
                <div className="rounded-lg border border-gray-700 bg-white p-3 flex items-center justify-center min-h-24">
                  <img
                    src={logoUrl}
                    alt={`${brand.name} logo`}
                    className="max-h-16 max-w-full object-contain"
                  />
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-gray-700 px-3 py-6 text-center text-xs text-gray-500">
                  No logo uploaded yet
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept=".svg,.png,.jpg,.jpeg"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    void handleLogoFile(file);
                  }
                }}
              />

              <div className="flex gap-2">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={logoBusy}
                  className="flex-1 py-2 bg-gray-700 rounded-lg text-sm text-white hover:bg-gray-600 disabled:opacity-50"
                >
                  {logoUrl ? 'Replace Logo' : 'Upload Logo'}
                </button>

                {logoUrl && (
                  <button
                    onClick={() => void removeLogo()}
                    disabled={logoBusy}
                    className="px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-sm text-gray-300 hover:bg-gray-800 disabled:opacity-50"
                  >
                    Remove
                  </button>
                )}
              </div>

              <p className="text-xs text-gray-500">
                Recommended: SVG first. Use transparent PNG if SVG is unavailable.
              </p>
            </div>
          </div>

          <div>
            <label className="text-xs text-gray-500">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="w-full mt-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 resize-none"
            />
          </div>

          <div>
            <label className="text-xs text-gray-500">Colors</label>
            <div className="grid grid-cols-2 gap-2 mt-1">
              {colorFields.map(({ key, label }) => (
                <div key={key} className="flex items-center gap-2">
                  <input
                    type="color"
                    value={colors[key]}
                    onChange={(e) => setColors({ ...colors, [key]: e.target.value })}
                    className="w-8 h-8 rounded border border-gray-600 cursor-pointer bg-transparent"
                  />
                  <div>
                    <div className="text-xs text-gray-400">{label}</div>
                    <div className="text-xs text-gray-500 font-mono">{colors[key]}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs text-gray-500">Tone</label>
            <input
              value={tone}
              onChange={(e) => setTone(e.target.value)}
              placeholder="e.g., Professional, friendly, bold"
              className="w-full mt-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="text-xs text-gray-500">CTAs (comma-separated)</label>
            <input
              value={ctas}
              onChange={(e) => setCtas(e.target.value)}
              placeholder="Get a Demo, Learn More"
              className="w-full mt-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
            />
          </div>

          <button
            onClick={save}
            className="w-full py-2 bg-gray-700 rounded-lg text-sm text-white hover:bg-gray-600"
          >
            Save Changes
          </button>
        </div>
      )}
    </div>
  );
}
