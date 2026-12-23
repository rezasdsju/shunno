import { getConfig, type LogLevel } from '../config/env.js';

const LEVEL_PRIORITY: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
  silent: 100,
};

export function log(
  level: Exclude<LogLevel, 'silent'>,
  message: string,
  fields: Record<string, unknown> = {},
): void {
  let configuredLevel: LogLevel;

  try {
    configuredLevel = getConfig().logLevel;
  } catch {
    configuredLevel = 'info';
  }

  if (LEVEL_PRIORITY[level] < LEVEL_PRIORITY[configuredLevel]) {
    return;
  }

  const record = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...fields,
  };

  const serialized = JSON.stringify(record);

  if (level === 'error') {
    console.error(serialized);
  } else {
    console.log(serialized);
  }
}
