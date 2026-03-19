import { Router } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import archiver from 'archiver';

const router = Router();
const OUTPUT_DIR = path.resolve(process.cwd(), 'output');

// Serve a single generated image
router.get('/:jobId/:filename', (req, res) => {
  const filePath = path.join(OUTPUT_DIR, req.params.jobId, req.params.filename);

  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'File not found' });
  }

  res.sendFile(filePath);
});

// Download all images for a job as ZIP
router.get('/:jobId/download', (req, res) => {
  const jobDir = path.join(OUTPUT_DIR, req.params.jobId);

  if (!fs.existsSync(jobDir)) {
    return res.status(404).json({ error: 'Job output not found' });
  }

  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', `attachment; filename="creative-maker-${req.params.jobId}.zip"`);

  const archive = archiver('zip', { zlib: { level: 6 } });
  archive.pipe(res);
  archive.directory(jobDir, false);
  archive.finalize();
});

export default router;
