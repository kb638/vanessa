import { prisma } from '../db/prisma.js';

export interface IDncRepository {
  add(phone: string, source?: string): Promise<void>;
  remove(phone: string): Promise<void>;
  exists(phone: string): Promise<boolean>;
}

const normalize = (p: string) => (p || '').replace(/[^\d+]/g, '');

export class DncRepository implements IDncRepository {
  async add(phone: string, source?: string) {
    const ph = normalize(phone);
    await prisma.dnc.upsert({
      where: { phone: ph },
      create: { phone: ph, source: source ?? 'CALLER_REQUEST' },
      update: { source: source ?? 'CALLER_REQUEST' },
    });
  }

  async remove(phone: string) {
    const ph = normalize(phone);
    await prisma.dnc.delete({ where: { phone: ph } }).catch(() => {});
  }

  async exists(phone: string) {
    const ph = normalize(phone);
    const row = await prisma.dnc.findUnique({ where: { phone: ph } });
    return !!row;
  }
}
