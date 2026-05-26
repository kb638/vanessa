import { Prisma, Call } from '@prisma/client';
import { prisma } from '../db/prisma.js';

export type CallDirection = 'OUTBOUND' | 'INBOUND';
export type CallStatus = 'IN_PROGRESS' | 'DONE';

export interface ICallRepository {
  create(id: string, phone: string, direction: CallDirection): Promise<Call>;
  finish(id: string, outcome: string, meta?: Record<string, unknown>): Promise<Call>;
  find(id: string): Promise<Call | null>;
  listAll(): Promise<Call[]>;
  delete(id: string): Promise<void>;
}

export class CallRepository implements ICallRepository {
  async create(id: string, phone: string, direction: CallDirection): Promise<Call> {
    return prisma.call.create({
      data: { id, phone, direction, status: 'IN_PROGRESS', location: 'N/A' }, // ← default
    });
  }

  async finish(id: string, outcome: string, meta?: Record<string, unknown>): Promise<Call> {
    const intent = (meta as any)?.intent as string | undefined;
    const slots  = (meta as any)?.slots  as { location?: string } | undefined;
    const merged = (meta as any)?.merged as { location?: string } | undefined;

    // Prefer slots.location, then merged.location, else nothing
    const newLocationRaw =
      slots?.location?.trim() || merged?.location?.trim() || '';

    const data: Prisma.CallUpdateInput = {
      status: 'DONE',
      outcome,
      meta: (meta ?? {}) as Prisma.InputJsonValue,
    };

    // Only set location if we truly have one AND it’s SELLING
    if (intent === 'SELLING' && newLocationRaw) {
      data.location = newLocationRaw;
    }
    // else: do NOT touch location — preserve whatever was already in the DB

    return prisma.call.update({ where: { id }, data });
}

  async find(id: string): Promise<Call | null> {
    return prisma.call.findUnique({ where: { id } });
  }

  async listAll(): Promise<Call[]> {
    return prisma.call.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async delete(id: string): Promise<void> {
    await prisma.call.delete({ where: { id } });
  }
}
