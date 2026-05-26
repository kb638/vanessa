import { describe, expect, it, beforeAll, afterAll } from 'vitest';
import { prisma } from '../../db/prisma.js';
import { LeadRepository } from '../LeadRepository.js';

describe('LeadRepository', () => {
  const repo = new LeadRepository();

  beforeAll(async () => {
    await prisma.lead.deleteMany({});
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('creates then finds lead by phone', async () => {
    const phone = '+15551112222';
    await repo.upsertByPhone(phone, { phone, ownerName: 'Test Owner' } as any);
    const row = await repo.findByPhone(phone);
    expect(row && (row as any).phone).toBe(phone);
  });

  it('enforces unique phone on upsert', async () => {
    const phone = '+15551113333';
    await repo.upsertByPhone(phone, { phone, ownerName: 'One' } as any);
    // upsert again should not throw, should update
    const updated = await repo.upsertByPhone(phone, { phone, ownerName: 'Two' } as any);
    expect((updated as any).ownerName).toBe('Two');
  });
});
