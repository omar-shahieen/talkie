import { ConfigService } from '@nestjs/config';

export function getDatabaseUrl(config: ConfigService): string {
  const dbUrl = config.get<string>('DATABASE_URL');
  if (!dbUrl) {
    throw new Error('DATABASE_URL environment variable is required');
  }
  return dbUrl;
}

export function getRedisUrl(config: ConfigService): string {
  const redisUrl = config.get<string>('REDIS_URL');
  if (!redisUrl) {
    throw new Error('REDIS_URL environment variable is required');
  }
  return redisUrl;
}

export function getRedisCacheUrl(config: ConfigService): string {
  return config.get<string>('REDIS_CACHE_URL') || getRedisUrl(config);
}
