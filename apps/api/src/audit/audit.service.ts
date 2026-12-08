import { Injectable } from '@nestjs/common';
import { AppEvents } from '../events/events.enum';
import { AuditLog } from './auditLog.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(AuditLog)
    private readonly auditLogsRepository: Repository<AuditLog>,
  ) {}

  async create(action: AppEvents, payload: Record<string, unknown>) {
    const log = this.auditLogsRepository.create({ action, payload });
    await this.auditLogsRepository.save(log);
    return log;
  }
}
