import express from 'express';
import cors from 'cors';
import path from 'node:path';
import brandsRouter from './routes/brands';
import generationRouter from './routes/generation';
import uploadsRouter from './routes/uploads';
import outputRouter from './routes/output';

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '50mb' }));

  app.use('/api/brands', brandsRouter);
  app.use('/api/generate', generationRouter);
  app.use('/api/upload', uploadsRouter);
  app.use('/api/output', outputRouter);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  if (process.env.NODE_ENV === 'production') {
    const clientDir = path.resolve(process.cwd(), 'dist', 'client');
    app.use(express.static(clientDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(clientDir, 'index.html'));
    });
  }

  return app;
}
