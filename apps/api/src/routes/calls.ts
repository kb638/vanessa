import { Router } from 'express';
import { ProviderRegistry } from '../providers/ProviderRegistry.js';
import { callService } from '../container.js';

import { prisma } from '../db/prisma.js';
const r = Router();

/**
 * POST /calls/outbound
 * body: { to: "+17813926411", meta?: Record<string,string> }
 */
r.post('/outbound', async (req, res) => {
  try {
    const { to, meta = {} } = req.body || {};
    if (!to) return res.status(400).json({ error: "Missing 'to' phone number" });

    // Create a local call record (in progress)
    const id = `call_${Date.now()}`;
    await callService.start(id, to, 'OUTBOUND');

    // Dial via currently selected provider (twilio/mock)
    const provider = ProviderRegistry.current();
    const { callId } = await provider.dial(to, meta);

    // Optionally persist provider call id in meta
    await callService.finish(id, 'IN_PROGRESS', { providerCallId: callId });

    return res.json({ ok: true, callId, to });
  } catch (err) {
    console.error('POST /calls/outbound error:', err);
    return res.status(500).json({ error: 'Failed to initiate call' });
  }
});


r.get('/', async (_req, res) => {
  const rows = await prisma.call.findMany({
    orderBy: { createdAt: 'desc' },
    take: 200,
  });
  res.json(rows);
});


export default r;
