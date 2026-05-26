import { describe, it, expect, beforeEach } from 'vitest';
import { prisma } from '../db/prisma.js';
import { DncRepository } from '../repositories/DncRepository.js';
import { DncService } from '../services/DncService.js';

const repo = new DncRepository();
const service = new DncService(repo);

describe('DNC Service/Repo', () => {
  beforeEach(async () => {
    // clean slate
    await prisma.dnc.deleteMany({});
  });

  it('upsert → exists → remove → exists=false', async () => {
    const raw = '+1 (555) 123-4567';
    const normalized = '+15551234567';

    // initially not blocked
    expect(await service.isBlocked(raw)).toBe(false);
    expect(await service.isBlocked(normalized)).toBe(false);

    // add / upsert
    await service.add(raw, 'ADMIN');

    // exists (both raw & normalized)
    expect(await service.isBlocked(raw)).toBe(true);
    expect(await service.isBlocked(normalized)).toBe(true);

    // remove
    await service.remove(normalized);

    // gone
    expect(await service.isBlocked(raw)).toBe(false);
    expect(await service.isBlocked(normalized)).toBe(false);
  });
});
