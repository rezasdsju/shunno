import 'dotenv/config';
import { createApp } from './app.js';
import { closeDatabase } from './config/database.js';
import { getConfig } from './config/env.js';
import { log } from './shared/logger.js';

let config: ReturnType<typeof getConfig>;

try {
  config = getConfig();
} catch (error) {
  console.error(
    error instanceof Error
      ? error.message
      : 'Failed to load API configuration.',
  );
  process.exit(1);
}

const server = createApp().listen(config.port, () => {
  log('info', 'SHUNNO API started', {
    port: config.port,
    nodeEnv: config.nodeEnv,
  });
});

let isShuttingDown = false;

function shutdown(signal: string): void {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;
  log('info', 'Shutting down SHUNNO API', { signal });

  const forceExitTimer = setTimeout(() => {
    log('error', 'Forced shutdown after timeout');
    process.exit(1);
  }, 10_000);
  forceExitTimer.unref();

  server.close((error) => {
    void closeDatabase()
      .catch((databaseError: unknown) => {
        log('error', 'Failed to close database connection', {
          errorMessage:
            databaseError instanceof Error
              ? databaseError.message
              : 'Unknown error',
        });
      })
      .finally(() => {
        clearTimeout(forceExitTimer);
        if (error) {
          log('error', 'HTTP server closed with an error', {
            errorMessage: error.message,
          });
          process.exit(1);
        }
        process.exit(0);
      });
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
