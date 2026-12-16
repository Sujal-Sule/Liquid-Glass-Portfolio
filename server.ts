import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import { handleContactSubmission, warmupContactMailer } from './api/_lib/contactMailer';
import { handlePortfolioAgentRequest } from './api/_lib/portfolioAgent';
import { flushLangfuse } from './api/_lib/langfuse';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json());
  warmupContactMailer();

  app.post('/api/contact', async (req, res) => {
    const result = await handleContactSubmission(req.body, { pooled: true });
    return res.status(result.status).json(result.body);
  });

  app.post('/api/agent', async (req, res) => {
    try {
      const forwarded = req.headers['x-forwarded-for'];
      const clientIp =
        typeof forwarded === 'string' && forwarded.length > 0
          ? forwarded.split(',')[0].trim()
          : req.ip || 'unknown';
      const result = await handlePortfolioAgentRequest(req.body, clientIp);
      await flushLangfuse();
      return res.status(result.status).json(result.body);
    } catch (err) {
      console.error('[api/agent] error:', err);
      await flushLangfuse();
      return res.status(500).json({
        error:
          'Unable to reach Sujal AI right now. Try quick commands below or email sujalsule31@gmail.com.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
