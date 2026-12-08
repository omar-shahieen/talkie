import { LoggingService } from '../../logging/logging.service';

/**
 * Registers process-level handlers for unhandled rejections and uncaught exceptions
 * that escape the NestJS execution pipeline.
 */
export function registerProcessErrorHandlers(
  logger: LoggingService,
  scope = 'process',
): void {
  process.on('unhandledRejection', (reason) => {
    logger.error(`Unhandled rejection (${scope})`, String(reason));
    process.exit(1);
  });

  process.on('uncaughtException', (err) => {
    logger.error(`Uncaught exception (${scope})`, err.stack);
    process.exit(1);
  });
}
