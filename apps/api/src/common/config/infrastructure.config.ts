import { createKeyv } from '@keyv/redis';
import { BullModule } from '@nestjs/bullmq';
import { CacheModule } from '@nestjs/cache-manager';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { join } from 'node:path';
import { LoggingService } from '../../logging/logging.service';
import {
  getDatabaseUrl,
  getRedisCacheUrl,
  getRedisUrl,
} from './connection-urls';
import { attachErrorLogging } from './redis-clients';
import { redisOptionsFromUrl } from './redis-url';

const SRC_ROOT = join(__dirname, '../..');

export function createConfigModule() {
  return ConfigModule.forRoot({
    isGlobal: true,
    envFilePath: ['.env', 'apps/api/.env', '../apps/api/.env'],
  });
}

export function createCacheModule() {
  return CacheModule.registerAsync({
    isGlobal: true,
    imports: [ConfigModule],
    inject: [ConfigService, LoggingService],
    useFactory: (config: ConfigService, logger: LoggingService) => {
      const keyv = createKeyv(getRedisCacheUrl(config));
      // runtime Redis drops must log, not crash with an unhandled 'error'
      attachErrorLogging(keyv, 'RedisCache', logger);
      attachErrorLogging(keyv.store as never, 'RedisCacheStore', logger);
      return {
        stores: [keyv],
        ttl: config.get<number>('CACHE_TTL', 5000), // in milliseconds
      };
    },
  });
}

export interface TypeOrmModuleConfigOptions {
  enableMigrations?: boolean;
  enableSynchronize?: boolean;
  enablePoolSize?: boolean;
  poolSizeEnvKey?: 'DB_POOL_MAX' | 'WORKER_DB_POOL_MAX';
  defaultPoolSize?: number;
}

export function createTypeOrmModule(options: TypeOrmModuleConfigOptions = {}) {
  const {
    enableMigrations = false,
    enableSynchronize = false,
    enablePoolSize = false,
    poolSizeEnvKey = 'DB_POOL_MAX',
    defaultPoolSize = 20,
  } = options;

  return TypeOrmModule.forRootAsync({
    imports: [ConfigModule],
    inject: [ConfigService, LoggingService],
    useFactory: (config: ConfigService, logger: LoggingService) => ({
      type: 'postgres',
      url: getDatabaseUrl(config),
      retryAttempts: Number(config.get('DB_RETRY_ATTEMPTS') ?? 10),
      retryDelay: Number(config.get('DB_RETRY_DELAY_MS') ?? 3000),
      ...(enablePoolSize
        ? {
            poolSize: Number(
              config.get(poolSizeEnvKey) ||
                config.get('DB_POOL_MAX') ||
                defaultPoolSize,
            ),
          }
        : {}),
      connectTimeoutMS: Number(
        config.get('DB_CONNECT_TIMEOUT_PER_ATTEMPT_MS') || 5000,
      ),
      extra: {
        idleTimeoutMillis: 30_000,
        keepAlive: true,
        keepAliveInitialDelayMillis: 10_000,
      },
      // idle client errors (DB restart, network drop) must not crash the
      // process; pg.Pool evicts the broken client and reconnects on demand
      poolErrorHandler: (error: Error) =>
        logger.warn(`Postgres pool error: ${error.message}`, 'Postgres'),
      autoLoadEntities: true,
      entities: [join(SRC_ROOT, '**/*.entity{.ts,.js}')],
      subscribers: [join(SRC_ROOT, '**/*.subscriber{.ts,.js}')],
      ...(enableMigrations
        ? {
            migrations: [join(SRC_ROOT, 'migrations/*{.ts,.js}')],
            migrationsTableName: 'typeorm_migrations',
          }
        : {}),
      synchronize: enableSynchronize
        ? (config.get<string>('DB_SYNC') ??
            (config.get<string>('NODE_ENV') === 'production'
              ? 'false'
              : 'true')) === 'true'
        : false,
      logging: enableMigrations
        ? config.get<boolean>('DB_LOGGING') || false
        : false,
    }),
  });
}

export function createBullModule() {
  return BullModule.forRootAsync({
    imports: [ConfigModule],
    inject: [ConfigService],
    useFactory: (configService: ConfigService) => ({
      connection: redisOptionsFromUrl(getRedisUrl(configService)),
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: 'exponential',
        },
        removeOnComplete: 300,
        removeOnFail: 300,
      },
    }),
  });
}
