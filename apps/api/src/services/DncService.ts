import type { IDncRepository } from '../repositories/DncRepository.js';

export class DncService {
  constructor(private readonly dnc: IDncRepository) {}

  add(phone: string, source?: string) { return this.dnc.add(phone, source); }
  remove(phone: string) { return this.dnc.remove(phone); }
  isBlocked(phone: string) { return this.dnc.exists(phone); }
}
