import type { VercelRequest, VercelResponse } from '@vercel/node';
import { waitUntil } from '@vercel/functions';
import { handlePortfolioAgentRequest } from './_lib/portfolioAgent.js';
import { flushLangfuse } from './_lib/langfuse.js';

function extractClientIp(req: VercelRequest): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  if (Array.isArray(forwarded) && forwarded.length > 0) {
    return forwarded[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

async function flushObservability(): Promise<void> {
  const flushPromise = flushLangfuse();
  try {
    waitUntil(flushPromise);
  } catch {
  }
  await flushPromise;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const result = await handlePortfolioAgentRequest(req.body, extractClientIp(req));
    await flushObservability();
    return res.status(result.status).json(result.body);
  } catch (err) {
    console.error('[api/agent] error:', err);
    await flushObservability();
    return res.status(500).json({
      error:
        'Unable to reach Sujal AI right now. Try quick commands below or email sujalsule31@gmail.com.',
    });
  }
}
