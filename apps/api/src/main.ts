import { NestFactory, Reflector } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import type { Express } from 'express';
import { AppModule } from './app.module';
import { LoggingService } from './logging/logging.service';
import { RedisIoAdapter } from './common/adapters/redis-io.adapter';

import cookieParser from 'cookie-parser';
import { ClassSerializerInterceptor, ValidationPipe } from '@nestjs/common';
import { ValidationException } from './common/exceptions/domain.exception';
import { registerProcessErrorHandlers } from './common/config/process-handlers';
async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });

  // Trust the first proxy (NGINX Ingress) for client IP & X-Forwarded-Proto.
  (app.getHttpAdapter().getInstance() as Express).set('trust proxy', 1);

  app.enableCors({ origin: true, credentials: true });

  // replace winston logger with NestJS LoggerService
  const logger = app.get(LoggingService);
  app.useLogger(logger);

  const config = app.get(ConfigService);
  const redisIoAdapter = new RedisIoAdapter(app, config, logger);
  await redisIoAdapter.connectToRedis();
  app.useWebSocketAdapter(redisIoAdapter);

  // cookie parser
  app.use(cookieParser());

  // validation
  app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      disableErrorMessages: process.env.NODE_ENV !== 'development',
      transformOptions: {
        enableImplicitConversion: true,
      },
      exceptionFactory: (errors) => {
        const structured = errors.reduce<Record<string, string[]>>(
          (acc, err) => {
            acc[err.property] = Object.values(err.constraints ?? {});
            return acc;
          },
          {},
        );
        return new ValidationException(structured);
      },
    }),
  );

  // Graceful shutdown: on SIGTERM/SIGINT Nest runs onModuleDestroy ->
  // beforeApplicationShutdown -> closes HTTP/WS (draining in-flight requests)
  // -> onApplicationShutdown (BullMQ, TypeORM), then exits with code 0.
  app.enableShutdownHooks(undefined, { useProcessExit: true });

  // Allow a parent process to trigger the same shutdown path over IPC.
  process.on('message', (msg) => {
    if (msg === 'shutdown' || msg === 'graceful-shutdown') {
      process.emit('SIGTERM');
    }
  });

  // Catch unhandled async errors that escape the NestJS pipeline
  registerProcessErrorHandlers(logger, 'api');

  await app.listen(process.env.PORT ?? 3000);

  logger.log(
    `Application is running on: ${await app.getUrl()}`,
    'NestApplication',
  );
}
void bootstrap().catch((error) => {
  console.error(error);
  process.exit(1);
});
