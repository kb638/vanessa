import { Router } from 'express';
import { dncService } from '../container.js';

const r = Router();

r.post('/dnc', async (req, res, next) => {
  try {
    const { phone, source } = req.body;
    const out = await dncService.add(phone, source);
    res.json({ ok: true, dnc: out });
  } catch (e) { next(e); }
});

r.delete('/dnc/:phone', async (req, res, next) => {
  try {
    await dncService.remove(req.params.phone);
    res.json({ ok: true });
  } catch (e) { next(e); }
});

r.get('/dnc/:phone', async (req, res, next) => {
  try {
    const exists = await dncService.isBlocked(req.params.phone);
    res.json({ phone: req.params.phone, blocked: exists });
  } catch (e) { next(e); }
});

export default r;
