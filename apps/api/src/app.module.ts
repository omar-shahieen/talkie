import { Module } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuditModule } from './audit/audit.module';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { AccessControlModule } from './access-control/access-control.module';
import { LoggingModule } from './logging/logging.module';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { HttpCacheInterceptor } from './common/interceptors/cache.interceptor';
import { RolesModule } from './roles/roles.module';
import { ChannelsModule } from './channels/channels.module';
import { ServersModule } from './servers/servers.module';
import { MessagesModule } from './messages/messages.module';
import { EventsModule } from './events/events.module';
import { MailModule } from './mail/mail.module';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { NotificationsModule } from './notifications/notifications.module';
import { PresenceModule } from './presence/presence.module';
import { InvitationsModule } from './invitations/invitations.module';
import { FriendsModule } from './friends/friends.module';
import { ConfigService } from '@nestjs/config';
import { ClsModule } from 'nestjs-cls';
import { AuthJwtGuard } from './auth/guards/auth-jwt.guard';
import { ServerPermissionsGuard } from './access-control/server-permissions/serverPermissions.guard';
import { AppPermissionsGuard } from './access-control/app-permissions/appPermissions.guard';
import { CorrelationIdInterceptor } from './common/interceptors/correlation-id.interceptor';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { FilesModule } from './files/files.module';
import { PrometheusModule } from '@willsoto/nestjs-prometheus';
import { MetricsModule } from './common/metrics/metrics.module';
import { MetricsController } from './common/metrics/metrics.controller';
import { LoggingService } from './logging/logging.service';
import { getRedisUrl } from './common/config/connection-urls';
import {
  createHealthRedisClient,
  REDIS_HEALTH_CLIENT,
} from './common/config/redis-clients';
import {
  createBullModule,
  createCacheModule,
  createConfigModule,
  createTypeOrmModule,
} from './common/config/infrastructure.config';

@Module({
  imports: [
    TerminusModule,
    createConfigModule(),
    createCacheModule(),
    createTypeOrmModule({
      enableMigrations: true,
      enableSynchronize: true,
      enablePoolSize: true,
    }),
    createBullModule(),

    // Register the ClsModule,
    ClsModule.forRoot({
      global: true,
      middleware: {
        // automatically mount the
        // ClsMiddleware for all routes
        mount: true,
      },
    }),
    // register promotheous for metrics

    PrometheusModule.register({
      //GET /metrics
      controller: MetricsController,
      defaultMetrics: { enabled: true }, // CPU, memory, event loop lag — free
      defaultLabels: {
        app: 'Talkie',
      },
    }),

    // GLOBAL MODULES
    AuthModule,
    AccessControlModule,
    AuditModule,
    LoggingModule,
    EventsModule,
    MailModule,

    // APP_MODULES
    UsersModule,
    RolesModule,
    ChannelsModule,
    ServersModule,
    MessagesModule,
    NotificationsModule,
    PresenceModule,
    InvitationsModule,
    FriendsModule,
    FilesModule,
    MetricsModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: REDIS_HEALTH_CLIENT,
      inject: [ConfigService, LoggingService],
      useFactory: (config: ConfigService, logger: LoggingService) =>
        createHealthRedisClient(getRedisUrl(config), logger),
    },
    { provide: APP_GUARD, useClass: AuthJwtGuard },
    { provide: APP_GUARD, useClass: ServerPermissionsGuard },
    { provide: APP_GUARD, useClass: AppPermissionsGuard },
    { provide: APP_INTERCEPTOR, useClass: CorrelationIdInterceptor },
    { provide: APP_INTERCEPTOR, useClass: HttpCacheInterceptor },
    { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor },
    { provide: APP_INTERCEPTOR, useClass: TransformInterceptor },
    { provide: APP_FILTER, useClass: GlobalExceptionFilter },
  ],
})
export class AppModule {}
