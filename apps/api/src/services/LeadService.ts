import type { ILeadRepository } from '../repositories/LeadRepository.js';

export class LeadService {
  constructor(private readonly leads: ILeadRepository) {}

  async upsertFromCall(phone: string, payload: any, lastCallId?: string) {
    return this.leads.upsertByPhone(phone, {
      phone,
      ownerName: payload?.ownerName ?? null,
      lastCallId: lastCallId ?? null,
      lastPayload: payload ?? null,
    });
  }

  async get(phone: string) {
    return this.leads.findByPhone(phone);
  }
}
