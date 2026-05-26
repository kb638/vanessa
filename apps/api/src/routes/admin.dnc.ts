import express from 'express';
import { DncService } from '../services/DncService.js';
import { adminAuth } from '../middleware/adminAuth.js';
import { DncRepository } from '../repositories/DncRepository.js';
import { prisma } from '../db/prisma.js';

const router = express.Router();
router.use(express.json());
router.use(adminAuth);
// DI
const dncService = new DncService(new DncRepository());

// GET /admin/dnc?limit=100
router.get('/dnc', async (req, res) => {
  const limit = Math.min(Number(req.query.limit ?? 100), 500);
  const rows = await prisma.dnc.findMany({ orderBy: { createdAt: 'desc' }, take: limit });
  res.json(rows);
});

// GET /admin/dnc/:phone
router.get('/dnc/:phone', async (req, res) => {
  const exists = await dncService.isBlocked(req.params.phone);
  if (!exists) return res.status(404).json({ ok: false, reason: 'NOT_FOUND' });
  const row = await prisma.dnc.findUnique({ where: { phone: req.params.phone } });
  res.json(row);
});

// POST /admin/dnc  { phone, source? = 'ADMIN' }
router.post('/dnc', async (req, res) => {
  const { phone, source } = req.body || {};
  if (!phone) return res.status(400).json({ ok: false, reason: 'MISSING_PHONE' });
  const row = await dncService.add(phone, source ?? 'ADMIN');
  res.status(201).json(row);
});

// DELETE /admin/dnc/:phone
router.delete('/dnc/:phone', async (req, res) => {
  await dncService.remove(req.params.phone);
  res.status(204).end();
});

export default router;
