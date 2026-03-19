import { Router } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import type { BrandProfile, BrandDoc } from '../../shared/types';

const router = Router();
const BRANDS_DIR = path.resolve(process.cwd(), 'data', 'brands');

// Ensure brands dir exists
fs.mkdirSync(BRANDS_DIR, { recursive: true });

async function readBrand(slug: string): Promise<BrandProfile | null> {
  const brandFile = path.join(BRANDS_DIR, slug, 'brand.json');
  if (!fs.existsSync(brandFile)) {
    return null;
  }

  return JSON.parse(await fs.promises.readFile(brandFile, 'utf-8'));
}

async function writeBrand(slug: string, brand: BrandProfile): Promise<void> {
  const brandFile = path.join(BRANDS_DIR, slug, 'brand.json');
  await fs.promises.writeFile(brandFile, JSON.stringify(brand, null, 2));
}

// List all brands
router.get('/', async (_req, res) => {
  try {
    const entries = await fs.promises.readdir(BRANDS_DIR, { withFileTypes: true });
    const brands: BrandProfile[] = [];

    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const brandFile = path.join(BRANDS_DIR, entry.name, 'brand.json');
      if (fs.existsSync(brandFile)) {
        const data = JSON.parse(await fs.promises.readFile(brandFile, 'utf-8'));
        brands.push(data);
      }
    }

    res.json(brands);
  } catch (err) {
    res.status(500).json({ error: 'Failed to list brands' });
  }
});

// Get a single brand
router.get('/:slug', async (req, res) => {
  try {
    const data = await readBrand(req.params.slug);
    if (!data) {
      return res.status(404).json({ error: 'Brand not found' });
    }
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read brand' });
  }
});

// Create a new brand
router.post('/', async (req, res) => {
  try {
    const { name, slug } = req.body;
    if (!name || !slug) {
      return res.status(400).json({ error: 'Name and slug are required' });
    }

    const safeBaseSlug = slug.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/^-+|-+$/g, '') || 'brand';
    let safeSlug = safeBaseSlug;
    let brandDir = path.join(BRANDS_DIR, safeSlug);
    let slugCounter = 2;
    while (fs.existsSync(brandDir)) {
      safeSlug = `${safeBaseSlug}-${slugCounter}`;
      brandDir = path.join(BRANDS_DIR, safeSlug);
      slugCounter++;
    }

    await fs.promises.mkdir(path.join(brandDir, 'docs'), { recursive: true });
    await fs.promises.mkdir(path.join(brandDir, 'fonts'), { recursive: true });
    await fs.promises.mkdir(path.join(brandDir, 'assets'), { recursive: true });

    const brand: BrandProfile = {
      slug: safeSlug,
      name,
      description: '',
      logoPath: '',
      colors: {
        primary: '#1a1a2e',
        secondary: '#16213e',
        accent: '#e94560',
        background: '#ffffff',
        text: '#1a1a2e',
      },
      fonts: ['Inter'],
      tone: '',
      callsToAction: ['Learn More'],
    };

    await fs.promises.writeFile(
      path.join(brandDir, 'brand.json'),
      JSON.stringify(brand, null, 2)
    );

    res.status(201).json(brand);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create brand' });
  }
});

// Update brand config
router.put('/:slug', async (req, res) => {
  try {
    const existing = await readBrand(req.params.slug);
    if (!existing) {
      return res.status(404).json({ error: 'Brand not found' });
    }
    const updated = { ...existing, ...req.body, slug: req.params.slug };

    await writeBrand(req.params.slug, updated);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update brand' });
  }
});

// Delete a brand
router.delete('/:slug', async (req, res) => {
  try {
    const brandDir = path.join(BRANDS_DIR, req.params.slug);
    if (!fs.existsSync(brandDir)) {
      return res.status(404).json({ error: 'Brand not found' });
    }
    await fs.promises.rm(brandDir, { recursive: true });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete brand' });
  }
});

// List docs for a brand
router.get('/:slug/docs', async (req, res) => {
  try {
    const docsDir = path.join(BRANDS_DIR, req.params.slug, 'docs');
    if (!fs.existsSync(docsDir)) return res.json([]);

    const files = await fs.promises.readdir(docsDir);
    const docs: BrandDoc[] = [];

    for (const file of files) {
      const stat = await fs.promises.stat(path.join(docsDir, file));
      const ext = path.extname(file).toLowerCase();
      if (ext === '.md' || ext === '.pdf') {
        docs.push({
          filename: file,
          size: stat.size,
          type: ext.slice(1) as 'md' | 'pdf',
          uploadedAt: stat.mtime.toISOString(),
        });
      }
    }

    res.json(docs);
  } catch (err) {
    res.status(500).json({ error: 'Failed to list docs' });
  }
});

// Upload a doc
router.post('/:slug/docs', (req, res) => {
  const docsDir = path.join(BRANDS_DIR, req.params.slug, 'docs');
  fs.mkdirSync(docsDir, { recursive: true });

  const storage = multer.diskStorage({
    destination: docsDir,
    filename: (_req, file, cb) => cb(null, file.originalname),
  });

  const upload = multer({
    storage,
    limits: { fileSize: 20 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, ext === '.md' || ext === '.pdf');
    },
  }).single('file');

  upload(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.message });
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    res.json({ filename: req.file.originalname, size: req.file.size });
  });
});

// Delete a doc
router.delete('/:slug/docs/:filename', async (req, res) => {
  try {
    const filePath = path.join(BRANDS_DIR, req.params.slug, 'docs', req.params.filename);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Doc not found' });
    }
    await fs.promises.unlink(filePath);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete doc' });
  }
});

// Upload a brand asset (logo, etc.)
router.post('/:slug/assets', (req, res) => {
  const assetsDir = path.join(BRANDS_DIR, req.params.slug, 'assets');
  fs.mkdirSync(assetsDir, { recursive: true });

  const storage = multer.diskStorage({
    destination: assetsDir,
    filename: (_req, file, cb) => cb(null, file.originalname),
  });

  const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, ['.png', '.jpg', '.jpeg', '.svg'].includes(ext));
    },
  }).single('file');

  upload(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.message });
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    res.json({ filename: req.file.originalname, path: `assets/${req.file.originalname}` });
  });
});

// Serve the active logo for a brand
router.get('/:slug/logo', async (req, res) => {
  try {
    const brand = await readBrand(req.params.slug);
    if (!brand || !brand.logoPath) {
      return res.status(404).json({ error: 'Logo not found' });
    }

    const filePath = path.join(BRANDS_DIR, req.params.slug, brand.logoPath);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Logo file not found' });
    }

    res.sendFile(filePath);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load logo' });
  }
});

// Upload and activate a brand logo
router.post('/:slug/logo', async (req, res) => {
  const brand = await readBrand(req.params.slug);
  if (!brand) {
    return res.status(404).json({ error: 'Brand not found' });
  }

  const assetsDir = path.join(BRANDS_DIR, req.params.slug, 'assets');
  fs.mkdirSync(assetsDir, { recursive: true });

  const storage = multer.diskStorage({
    destination: assetsDir,
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, `logo-${Date.now()}${ext}`);
    },
  });

  const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, ['.svg', '.png', '.jpg', '.jpeg'].includes(ext));
    },
  }).single('file');

  upload(req, res, async (err) => {
    if (err) return res.status(400).json({ error: err.message });
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    try {
      if (brand.logoPath) {
        const previousLogoPath = path.join(BRANDS_DIR, req.params.slug, brand.logoPath);
        if (fs.existsSync(previousLogoPath)) {
          await fs.promises.unlink(previousLogoPath).catch(() => {});
        }
      }

      const updated: BrandProfile = {
        ...brand,
        logoPath: `assets/${req.file.filename}`,
      };

      await writeBrand(req.params.slug, updated);
      res.json(updated);
    } catch {
      res.status(500).json({ error: 'Failed to save logo' });
    }
  });
});

// Remove the active logo
router.delete('/:slug/logo', async (req, res) => {
  try {
    const brand = await readBrand(req.params.slug);
    if (!brand) {
      return res.status(404).json({ error: 'Brand not found' });
    }

    if (brand.logoPath) {
      const filePath = path.join(BRANDS_DIR, req.params.slug, brand.logoPath);
      if (fs.existsSync(filePath)) {
        await fs.promises.unlink(filePath).catch(() => {});
      }
    }

    const updated: BrandProfile = {
      ...brand,
      logoPath: '',
    };

    await writeBrand(req.params.slug, updated);
    res.json(updated);
  } catch {
    res.status(500).json({ error: 'Failed to remove logo' });
  }
});

export default router;
