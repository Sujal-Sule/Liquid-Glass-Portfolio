import type { VercelRequest, VercelResponse } from '@vercel/node';
import { handleContactSubmission } from './_lib/contactMailer.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const result = await handleContactSubmission(req.body, { pooled: false });
  return res.status(result.status).json(result.body);
}
