import { NestFactory } from '@nestjs/core';
import { WorkerModule } from './worker.module';
import { LoggingService } from './logging/logging.service';
import { registerProcessErrorHandlers } from './common/config/process-handlers';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(WorkerModule, {
    bufferLogs: true,
  });

  const logger = app.get(LoggingService);
  app.useLogger(logger);

  // Enable NestJS shutdown hooks for providers implementing OnModuleDestroy / beforeApplicationShutdown.
  // BullMQ workers wait for in-flight jobs and TypeORM closes its pool in
  // onApplicationShutdown; useProcessExit guarantees a clean exit code 0.
  app.enableShutdownHooks(undefined, { useProcessExit: true });

  logger.log(
    'BullMQ Worker process started and listening for jobs...',
    'WorkerBootstrap',
  );

  // Catch unhandled async errors in worker processes
  registerProcessErrorHandlers(logger, 'worker');
}

void bootstrap().catch((error) => {
  console.error('Fatal worker bootstrap failure:', error);
  process.exit(1);
});
