import { useState, useEffect, useCallback } from 'react';
import { get, post, put, del, uploadFile } from '../utils/api';
import type { BrandProfile, BrandDoc } from '../../shared/types';

export function useBrand() {
  const [brands, setBrands] = useState<BrandProfile[]>([]);
  const [activeBrand, setActiveBrand] = useState<BrandProfile | null>(null);
  const [docs, setDocs] = useState<BrandDoc[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchBrands = useCallback(async () => {
    try {
      const list = await get<BrandProfile[]>('/brands');
      setBrands(list);
      setActiveBrand((current) => current ?? list[0] ?? null);
    } catch (err) {
      console.error('Failed to fetch brands:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchDocs = useCallback(async (slug: string) => {
    try {
      const list = await get<BrandDoc[]>(`/brands/${slug}/docs`);
      setDocs(list);
    } catch {
      setDocs([]);
    }
  }, []);

  useEffect(() => {
    fetchBrands();
  }, [fetchBrands]);

  useEffect(() => {
    if (activeBrand) {
      fetchDocs(activeBrand.slug);
    }
  }, [activeBrand?.slug, fetchDocs]);

  const selectBrand = useCallback((slug: string) => {
    const brand = brands.find(b => b.slug === slug);
    if (brand) setActiveBrand(brand);
  }, [brands]);

  const createBrand = useCallback(async (name: string, slug: string) => {
    const brand = await post<BrandProfile>('/brands', { name, slug });
    setBrands(prev => [...prev, brand]);
    setActiveBrand(brand);
    return brand;
  }, []);

  const updateBrand = useCallback(async (updates: Partial<BrandProfile>) => {
    if (!activeBrand) return;
    const updated = await put<BrandProfile>(`/brands/${activeBrand.slug}`, updates);
    setActiveBrand(updated);
    setBrands(prev => prev.map(b => b.slug === updated.slug ? updated : b));
  }, [activeBrand]);

  const deleteBrand = useCallback(async (slug: string) => {
    await del(`/brands/${slug}`);
    setBrands(prev => prev.filter(b => b.slug !== slug));
    if (activeBrand?.slug === slug) {
      setActiveBrand(brands.find(b => b.slug !== slug) || null);
    }
  }, [activeBrand, brands]);

  const uploadDoc = useCallback(async (file: File) => {
    if (!activeBrand) return;
    await uploadFile(`/brands/${activeBrand.slug}/docs`, file);
    await fetchDocs(activeBrand.slug);
  }, [activeBrand, fetchDocs]);

  const deleteDoc = useCallback(async (filename: string) => {
    if (!activeBrand) return;
    await del(`/brands/${activeBrand.slug}/docs/${filename}`);
    await fetchDocs(activeBrand.slug);
  }, [activeBrand, fetchDocs]);

  const uploadAsset = useCallback(async (file: File) => {
    if (!activeBrand) return;
    const result = await uploadFile(`/brands/${activeBrand.slug}/assets`, file);
    return result;
  }, [activeBrand]);

  const uploadLogo = useCallback(async (file: File) => {
    if (!activeBrand) return;
    const updated = await uploadFile(`/brands/${activeBrand.slug}/logo`, file);
    setActiveBrand(updated);
    setBrands(prev => prev.map(b => b.slug === updated.slug ? updated : b));
    return updated;
  }, [activeBrand]);

  const removeLogo = useCallback(async () => {
    if (!activeBrand) return;
    const updated = await del<BrandProfile>(`/brands/${activeBrand.slug}/logo`);
    setActiveBrand(updated);
    setBrands(prev => prev.map(b => b.slug === updated.slug ? updated : b));
    return updated;
  }, [activeBrand]);

  return {
    brands,
    activeBrand,
    docs,
    loading,
    selectBrand,
    createBrand,
    updateBrand,
    deleteBrand,
    uploadDoc,
    deleteDoc,
    uploadAsset,
    uploadLogo,
    removeLogo,
  };
}
