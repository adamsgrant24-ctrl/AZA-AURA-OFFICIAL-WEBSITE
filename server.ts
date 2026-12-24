import path from 'node:path';
import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';

const app = express();
app.set('trust proxy', 1);

async function startServer() {
  const port = Number(process.env['PORT'] || 3000);

  if (process.env['NODE_ENV'] !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve('dist');
    app.use(express.static(distPath));
    app.get(/.*/, (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`AZA AURA store listening on http://0.0.0.0:${port}`);
  });
}

startServer();
