import { describe, expect, it, beforeAll, afterAll } from 'vitest';
import { prisma } from '../../db/prisma.js';
import { CallRepository } from '../CallRepository.js';

describe('CallRepository', () => {
  const repo = new CallRepository();

  beforeAll(async () => { await prisma.call.deleteMany({}); });
  afterAll(async () => { await prisma.$disconnect(); });

  it('creates and finishes a call', async () => {
    const id = 'call_abc123';
    await repo.create(id, '+15550001234', 'OUTBOUND');
    const done = await repo.finish(id, 'SELLING', { price: 450000 });
    expect((done as any).status).toBe('DONE');
    expect((done as any).outcome).toBe('SELLING');
  });
});
