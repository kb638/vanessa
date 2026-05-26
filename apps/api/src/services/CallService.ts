import type { ICallRepository } from '../repositories/CallRepository.js';

export class CallService {
  constructor(private readonly calls: ICallRepository) {}

  async start(callId: string, phone: string, direction: 'OUTBOUND' | 'INBOUND') {
    return this.calls.create(callId, phone, direction);
  }

  async finish(callId: string, outcome: string, meta?: Record<string, unknown>) {
    return this.calls.finish(callId, outcome, meta);
  }

  async get(callId: string) {
    return this.calls.find(callId);
  }
}
