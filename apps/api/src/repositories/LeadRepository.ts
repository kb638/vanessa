import type { Prisma } from '@prisma/client';
import { prisma } from '../db/prisma.js';

export interface ILeadRepository {
  upsertByPhone(phone: string, data: Prisma.LeadUncheckedCreateInput): Promise<unknown>;
  findByPhone(phone: string): Promise<unknown | null>;
}

export class LeadRepository implements ILeadRepository {
  async upsertByPhone(phone: string, data: Prisma.LeadUncheckedCreateInput) {
    // Build objects conditionally: omit fields when undefined to avoid JSON null typing issues
    const updateData: Prisma.LeadUncheckedUpdateInput = {
      ...(data.ownerName !== undefined ? { ownerName: data.ownerName } : {}),
      ...(data.lastCallId !== undefined ? { lastCallId: data.lastCallId } : {}),
      ...(data.lastPayload !== undefined
        ? { lastPayload: data.lastPayload as Prisma.InputJsonValue }
        : {}), // omit if undefined
    };

    const createData: Prisma.LeadUncheckedCreateInput = {
      phone,
      ...(data.ownerName !== undefined ? { ownerName: data.ownerName } : {}),
      ...(data.lastCallId !== undefined ? { lastCallId: data.lastCallId } : {}),
      ...(data.lastPayload !== undefined
        ? { lastPayload: data.lastPayload as Prisma.InputJsonValue }
        : {}),
    };

    return prisma.lead.upsert({
      where: { phone },
      update: updateData,
      create: createData,
    });
  }

  async findByPhone(phone: string) {
    return prisma.lead.findUnique({ where: { phone } });
  }
}
