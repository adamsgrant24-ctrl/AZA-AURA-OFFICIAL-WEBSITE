import fs from 'node:fs';
import path from 'node:path';
import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';

const app = express();
app.set('trust proxy', 1);

const EVENT_PDF_FILENAME = 'AZA-AURA-Cape-Town-Listening-Session.pdf';
const EVENT_PDF_ROUTE = '/downloads/aura-trilogy-listening-session-deck.pdf';

app.get(EVENT_PDF_ROUTE, (_req: Request, res: Response) => {
  const candidates = [
    path.resolve('public', 'downloads', 'aura-trilogy-listening-session-deck.pdf'),
    path.resolve('dist', 'downloads', 'aura-trilogy-listening-session-deck.pdf'),
  ];
  const filePath = candidates.find((p) => fs.existsSync(p));
  if (!filePath) {
    res.status(404).send('Event PDF deck not found.');
    return;
  }
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${EVENT_PDF_FILENAME}"`);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(filePath);
});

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
