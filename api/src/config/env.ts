import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  DB_NAME: z.string().trim().min(1).default('shunno'),
  MONGODB_URI: z.string().trim().optional(),
  CLIENT_ORIGIN: z
    .string()
    .trim()
    .min(1)
    .default('http://localhost:3000'),
  LOG_LEVEL: z
    .enum(['debug', 'info', 'warn', 'error', 'silent'])
    .default('info'),
  API_INTERNAL_TOKEN: z.preprocess(
    (value) =>
      typeof value === 'string' && value.trim() === '' ? undefined : value,
    z.string().trim().min(32).optional(),
  ),
  GEMINI_API_KEY: z.preprocess(
    (value) =>
      typeof value === 'string' && value.trim() === '' ? undefined : value,
    z.string().trim().min(10).optional(),
  ),
  GEMINI_AI_MODEL: z.string().trim().min(1).default('gemini-3.5-flash-lite'),
  GEMINI_AI_FALLBACK_MODEL: z
    .string()
    .trim()
    .min(1)
    .default('gemini-3.6-flash'),
  SUPABASE_URL: z.preprocess(
    (value) =>
      typeof value === 'string' && value.trim() === '' ? undefined : value,
    z.string().trim().url().optional(),
  ),
  SUPABASE_PUBLISHABLE_KEY: z.preprocess(
    (value) =>
      typeof value === 'string' && value.trim() === '' ? undefined : value,
    z.string().trim().min(10).optional(),
  ),
  SUPABASE_SECRET_KEY: z.preprocess(
    (value) =>
      typeof value === 'string' && value.trim() === '' ? undefined : value,
    z.string().trim().min(10).optional(),
  ),
  SUPABASE_BUCKET_NAME: z.preprocess(
    (value) =>
      typeof value === 'string' && value.trim() === '' ? undefined : value,
    z.string().trim().min(1).max(128).optional(),
  ),
});

export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'silent';

export type AppConfig = {
  nodeEnv: 'development' | 'test' | 'production';
  port: number;
  dbName: string;
  mongodbUri?: string;
  allowedOrigins: string[];
  logLevel: LogLevel;
  apiInternalToken?: string;
  geminiApiKey?: string;
  geminiAiModel: string;
  geminiAiFallbackModel: string;
  supabaseUrl?: string;
  supabasePublishableKey?: string;
  supabaseSecretKey?: string;
  supabaseBucketName?: string;
};

function parseAllowedOrigins(rawOrigins: string): string[] {
  const origins = rawOrigins
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  for (const origin of origins) {
    let url: URL;

    try {
      url = new URL(origin);
    } catch {
      throw new Error(
        'CLIENT_ORIGIN must be a comma-separated list of valid origins.',
      );
    }

    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      throw new Error('CLIENT_ORIGIN origins must use http or https.');
    }
  }

  return origins;
}

export function getConfig(): AppConfig {
  const parsed = envSchema.safeParse(process.env);

  if (!parsed.success) {
    const fields = parsed.error.issues
      .map((issue) => issue.path.join('.') || 'environment')
      .join(', ');
    throw new Error(`Invalid environment configuration: ${fields}.`);
  }

  const env = parsed.data;

  return {
    nodeEnv: env.NODE_ENV,
    port: env.PORT,
    dbName: env.DB_NAME,
    mongodbUri: env.MONGODB_URI || undefined,
    allowedOrigins: parseAllowedOrigins(env.CLIENT_ORIGIN),
    logLevel: env.LOG_LEVEL,
    apiInternalToken: env.API_INTERNAL_TOKEN,
    geminiApiKey: env.GEMINI_API_KEY,
    geminiAiModel: env.GEMINI_AI_MODEL,
    geminiAiFallbackModel: env.GEMINI_AI_FALLBACK_MODEL,
    supabaseUrl: env.SUPABASE_URL
      ? env.SUPABASE_URL.replace(/\/+$/, '')
      : undefined,
    supabasePublishableKey: env.SUPABASE_PUBLISHABLE_KEY,
    supabaseSecretKey: env.SUPABASE_SECRET_KEY,
    supabaseBucketName: env.SUPABASE_BUCKET_NAME,
  };
}
