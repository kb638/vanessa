import { LeadRepository } from './repositories/LeadRepository.js';
import { CallRepository } from './repositories/CallRepository.js';
import { DncRepository } from './repositories/DncRepository.js';
import { LeadService } from './services/LeadService.js';
import { CallService } from './services/CallService.js';
import { DncService } from './services/DncService.js';

export const leadService = new LeadService(new LeadRepository());
export const callService = new CallService(new CallRepository());
export const dncService  = new DncService(new DncRepository());
