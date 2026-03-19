import { useState, useCallback, useEffect, useRef } from 'react';

interface Props {
  activeBrandSlug?: string;
  onImageUpload: (uploadId?: string) => void;
  description: string;
  onDescriptionChange: (desc: string) => void;
}

export default function UploadPanel({ activeBrandSlug, onImageUpload, description, onDescriptionChange }: Props) {
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [uploadMessage, setUploadMessage] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setPreview(null);
    setFileName(null);
    setUploadMessage('');
    onImageUpload(undefined);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [activeBrandSlug, onImageUpload]);

  const handleUpload = useCallback(async (file: File) => {
    setUploading(true);
    setUploadMessage('');
    try {
      // Show preview
      const reader = new FileReader();
      reader.onload = (e) => setPreview(e.target?.result as string);
      reader.readAsDataURL(file);
      setFileName(file.name);

      // Upload to server
      const form = new FormData();
      form.append('image', file);
      const res = await fetch('/api/upload', { method: 'POST', body: form });
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText || 'Upload request failed');
      }
      const data = await res.json();
      onImageUpload(data.uploadId);
      setUploadMessage('Reference image uploaded.');
    } catch (err) {
      console.error('Upload failed:', err);
      setUploadMessage('Reference image upload failed.');
      onImageUpload(undefined);
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }, [onImageUpload]);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    const isAllowedImage = !!file && (
      file.type === 'image/jpeg'
      || file.type === 'image/png'
      || file.type === 'image/webp'
      || /\.(jpe?g|png|webp)$/i.test(file.name)
    );
    if (isAllowedImage && file) {
      handleUpload(file);
    } else {
      setUploadMessage('Please upload a JPG, PNG, or WEBP image.');
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isAllowedImage = file.type === 'image/jpeg'
      || file.type === 'image/png'
      || file.type === 'image/webp'
      || /\.(jpe?g|png|webp)$/i.test(file.name);
    if (isAllowedImage) {
      handleUpload(file);
    } else {
      setUploadMessage('Please upload a JPG, PNG, or WEBP image.');
    }
  };

  return (
    <div className="space-y-3">
      <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">
        Reference Creative
      </label>

      {/* Image upload */}
      <div
        onDrop={handleDrop}
        onDragOver={(e) => e.preventDefault()}
        className="border border-dashed border-gray-700 rounded-lg overflow-hidden hover:border-gray-500"
      >
        {preview ? (
          <div className="relative">
            <img src={preview} alt="Reference" className="w-full h-32 object-cover" />
            <div className="absolute bottom-0 left-0 right-0 bg-black/60 px-2 py-1">
              <span className="text-xs text-gray-300">{fileName}</span>
            </div>
            <button
              onClick={() => {
                setPreview(null);
                setFileName(null);
                setUploadMessage('');
                onImageUpload(undefined);
                if (fileInputRef.current) {
                  fileInputRef.current.value = '';
                }
              }}
              className="absolute top-1 right-1 w-5 h-5 bg-black/60 rounded-full text-xs text-white flex items-center justify-center hover:bg-black/80"
            >
              x
            </button>
          </div>
        ) : (
          <label className="flex flex-col items-center justify-center p-6 cursor-pointer">
            <span className="text-2xl text-gray-600 mb-1">{uploading ? '...' : '\u{1F5BC}'}</span>
            <span className="text-sm text-gray-400">Drop image or <span className="text-blue-400">browse</span></span>
            <span className="text-xs text-gray-600 mt-1">JPG, PNG, WEBP (optional)</span>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
              onChange={handleFileInput}
              className="hidden"
            />
          </label>
        )}
      </div>

      {/* Description */}
      <div>
        <label className="text-xs text-gray-500">Base Creative Direction</label>
        <textarea
          value={description}
          onChange={(e) => onDescriptionChange(e.target.value)}
          placeholder="Describe the one base ad you want to iterate on... e.g., 'Use the uploaded creative as the layout and generate headline/CTA variations for enterprise mentorship software.'"
          rows={4}
          className="w-full mt-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 resize-none"
        />
      </div>

      {uploadMessage && (
        <p className={`text-xs ${uploadMessage.includes('failed') ? 'text-red-400' : 'text-emerald-400'}`}>
          {uploadMessage}
        </p>
      )}
    </div>
  );
}
