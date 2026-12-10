import AppDataSource from './data-source';

type MigrateCommand = 'up' | 'down' | 'revert' | 'status';

async function run() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL environment variable is required');
  }

  const command = (process.argv[2] ?? 'up') as MigrateCommand;
  console.log(`[migrate] Starting command="${command}"`);

  console.log('[migrate] Initializing database connection...');
  await AppDataSource.initialize();
  console.log('[migrate] Database connection initialized.');
  try {
    switch (command) {
      case 'up': {
        console.log('[migrate] Running pending migrations...');
        const executed = await AppDataSource.runMigrations({
          transaction: 'each',
        });
        console.log(
          executed.length
            ? `[migrate] Applied ${executed.length} migration(s): ${executed.map((m) => m.name).join(', ')}`
            : '[migrate] No pending migrations to apply.',
        );
        break;
      }
      case 'down':
      case 'revert': {
        console.log('[migrate] Reverting last migration...');
        await AppDataSource.undoLastMigration({ transaction: 'each' });
        console.log('[migrate] Reverted last migration successfully.');
        break;
      }
      case 'status': {
        console.log('[migrate] Checking migration status...');
        const hasPending = await AppDataSource.showMigrations();
        console.log(
          `[migrate] Pending migrations: ${hasPending ? 'yes' : 'no'}`,
        );
        process.exitCode = hasPending ? 1 : 0;
        break;
      }
      default:
        throw new Error(
          `Unknown migration command "${String(command)}". Use: up | down | status`,
        );
    }
  } finally {
    if (AppDataSource.isInitialized) {
      console.log('[migrate] Closing database connection...');
      await AppDataSource.destroy();
      console.log('[migrate] Database connection closed.');
    }
  }
}

run().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
