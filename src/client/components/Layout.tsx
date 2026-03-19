import { useState } from 'react';
import { useBrand } from '../hooks/useBrand';
import { useGeneration } from '../hooks/useGeneration';
import BrandSwitcher from './BrandSwitcher';
import BrandEditor from './BrandEditor';
import DocUploader from './DocUploader';
import UploadPanel from './UploadPanel';
import AdSizeSelector from './AdSizeSelector';
import GenerationControls from './GenerationControls';
import ProgressTracker from './ProgressTracker';
import PreviewGrid from './PreviewGrid';

export default function Layout() {
  const brand = useBrand();
  const generation = useGeneration();

  const [description, setDescription] = useState('');
  const [uploadId, setUploadId] = useState<string | undefined>();
  const [selectedSizeIds, setSelectedSizeIds] = useState<string[]>(['gdn-300x250', 'fb-1080x1080']);
  const [variationCount, setVariationCount] = useState(50);

  const canGenerate = !!brand.activeBrand && selectedSizeIds.length > 0;

  const handleGenerate = () => {
    if (!brand.activeBrand || !canGenerate) return;
    void generation.startGeneration({
      brandSlug: brand.activeBrand.slug,
      description,
      adSizeIds: selectedSizeIds,
      variationCount,
      uploadId,
    }).catch(() => {
      // Error state is already set in useGeneration.
    });
  };

  if (brand.loading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center text-gray-500">
        Loading...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      <header className="border-b border-gray-800 px-6 py-3 flex items-center justify-between">
        <h1 className="text-lg font-bold tracking-tight">Creative Maker</h1>
        <span className="text-xs text-gray-600">
          {generation.isGenerating ? 'Generating...' : 'Ready'}
        </span>
      </header>

      <div className="flex h-[calc(100vh-49px)]">
        {/* Sidebar */}
        <aside className="w-[360px] border-r border-gray-800 overflow-y-auto">
          <div className="p-4 space-y-5">
            <BrandSwitcher
              brands={brand.brands}
              activeBrand={brand.activeBrand}
              onSelect={brand.selectBrand}
              onCreate={brand.createBrand}
            />

            <UploadPanel
              activeBrandSlug={brand.activeBrand?.slug}
              onImageUpload={setUploadId}
              description={description}
              onDescriptionChange={setDescription}
            />

            <AdSizeSelector
              selectedIds={selectedSizeIds}
              onChange={setSelectedSizeIds}
            />

            {brand.activeBrand && (
              <BrandEditor
                brand={brand.activeBrand}
                onUpdate={brand.updateBrand}
                onLogoUpload={async (file) => {
                  await brand.uploadLogo(file);
                }}
                onLogoRemove={async () => {
                  await brand.removeLogo();
                }}
              />
            )}

            <DocUploader
              docs={brand.docs}
              onUpload={brand.uploadDoc}
              onDelete={brand.deleteDoc}
            />

            <GenerationControls
              variationCount={variationCount}
              onVariationCountChange={setVariationCount}
              onGenerate={handleGenerate}
              isGenerating={generation.isGenerating}
              canGenerate={canGenerate}
            />

            {generation.error && (
              <div className="space-y-2">
                <p className="text-xs text-red-400">{generation.error}</p>
                {generation.failed.length > 0 && (
                  <p className="text-xs text-gray-500">
                    Failed variations: {generation.failed.length}
                  </p>
                )}
              </div>
            )}
          </div>
        </aside>

        {/* Main area */}
        <main className="flex-1 overflow-y-auto p-6">
          <ProgressTracker
            phase={generation.phase}
            completedCount={generation.completedCount}
            totalVariations={generation.totalVariations}
            isGenerating={generation.isGenerating}
            onCancel={generation.cancelGeneration}
          />

          <PreviewGrid
            rendered={generation.rendered}
            jobId={generation.jobId}
          />
        </main>
      </div>
    </div>
  );
}
