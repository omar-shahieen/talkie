import { Module } from '@nestjs/common';
import { ClsModule } from 'nestjs-cls';
import { EventsModule } from './events/events.module';
import { LoggingModule } from './logging/logging.module';
import { MailModule } from './mail/mail.module';
import { MailWorker } from './mail/mail.worker';
import { AuditModule } from './audit/audit.module';
import { AuditWorker } from './audit/auditLogger.worker';
import { MessagesModule } from './messages/messages.module';
import { MessageRetentionConsumer } from './messages/message-retention.queue';
import { AuthModule } from './auth/auth.module';
import {
  createBullModule,
  createCacheModule,
  createConfigModule,
  createTypeOrmModule,
} from './common/config/infrastructure.config';

@Module({
  imports: [
    createConfigModule(),

    ClsModule.forRoot({
      global: true,
      middleware: {
        mount: false,
      },
    }),

    createCacheModule(),
    createTypeOrmModule({
      enablePoolSize: true,
      poolSizeEnvKey: 'WORKER_DB_POOL_MAX',
      defaultPoolSize: 5,
    }),
    createBullModule(),
    AuthModule,
    LoggingModule,
    MailModule,
    AuditModule,
    MessagesModule,
    EventsModule,
  ],
  providers: [AuditWorker, MailWorker, MessageRetentionConsumer],
})
export class WorkerModule {}
