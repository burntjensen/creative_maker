import { useCallback, useState } from 'react';
import type { BrandDoc } from '../../shared/types';

interface Props {
  docs: BrandDoc[];
  onUpload: (file: File) => Promise<void>;
  onDelete: (filename: string) => void;
}

export default function DocUploader({ docs, onUpload, onDelete }: Props) {
  const [uploading, setUploading] = useState<string[]>([]);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [isBatchUploading, setIsBatchUploading] = useState(false);

  const uploadDoc = useCallback(async (file: File) => {
    if (!file.name.endsWith('.md') && !file.name.endsWith('.pdf')) {
      return;
    }

    setUploading(prev => [...prev, file.name]);
    setStatusMessage('');
    try {
      await onUpload(file);
      setStatusMessage(`Uploaded ${file.name}`);
    } catch (err) {
      console.error('Doc upload failed:', err);
      setStatusMessage(`Failed to upload ${file.name}`);
    } finally {
      setUploading(prev => prev.filter(name => name !== file.name));
    }
  }, [onUpload]);

  const uploadFilesSequentially = useCallback(async (files: File[]) => {
    if (files.length === 0) return;
    setIsBatchUploading(true);
    for (const file of files) {
      await uploadDoc(file);
    }
    setIsBatchUploading(false);
  }, [uploadDoc]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files);
    void uploadFilesSequentially(files);
  }, [uploadFilesSequentially]);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    void uploadFilesSequentially(files);
    e.target.value = '';
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes}B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
  };

  return (
    <div className="space-y-2">
      <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">
        Business Docs
      </label>

      {docs.length > 0 && (
        <div className="space-y-1">
          {docs.map(doc => (
            <div
              key={doc.filename}
              className="flex items-center justify-between bg-gray-800 rounded-lg px-3 py-2"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-sm">
                  {doc.type === 'pdf' ? '\u{1F4C4}' : '\u{1F4DD}'}
                </span>
                <span className="text-sm text-gray-300 truncate">{doc.filename}</span>
                <span className="text-xs text-gray-500">{formatSize(doc.size)}</span>
              </div>
              <button
                onClick={() => onDelete(doc.filename)}
                className="text-gray-500 hover:text-red-400 text-sm ml-2 shrink-0"
              >
                x
              </button>
            </div>
          ))}
        </div>
      )}

      {docs.length === 0 && (
        <p className="text-xs text-gray-500">No business docs uploaded yet.</p>
      )}

      <div
        onDrop={handleDrop}
        onDragOver={(e) => e.preventDefault()}
        className="border border-dashed border-gray-700 rounded-lg p-3 text-center cursor-pointer hover:border-gray-500"
      >
        <label className="cursor-pointer">
          <span className="text-sm text-gray-400">Drop MD/PDF files or </span>
          <span className="text-sm text-blue-400 hover:text-blue-300">browse</span>
          <input
            type="file"
            accept=".md,.pdf"
            multiple
            onChange={handleFileInput}
            className="hidden"
          />
        </label>
      </div>

      {uploading.length > 0 && (
        <p className="text-xs text-blue-400">Uploading: {uploading.join(', ')}</p>
      )}

      {isBatchUploading && (
        <p className="text-xs text-gray-400">Uploading files in sequence...</p>
      )}

      {statusMessage && (
        <p className={`text-xs ${statusMessage.startsWith('Failed') ? 'text-red-400' : 'text-emerald-400'}`}>
          {statusMessage}
        </p>
      )}
    </div>
  );
}
