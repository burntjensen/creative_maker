import { Router } from 'express';
import { uploadImage } from '../middleware/upload';

const router = Router();

router.post('/', uploadImage.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No image file uploaded' });
  }

  res.json({
    uploadId: req.file.filename.replace(/\.\w+$/, ''),
    filename: req.file.filename,
    originalName: req.file.originalname,
    size: req.file.size,
  });
});

export default router;
