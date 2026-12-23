import { z } from 'zod';
import { AppError, validationError } from '../../shared/errors.js';
import { parseWithSchema } from '../../shared/validation.js';

const aiChatBodySchema = z
  .object({
    messages: z
      .array(
        z
          .object({
            role: z.enum(['user', 'assistant']),
            content: z.string().trim().min(1).max(4000),
          })
          .strict(),
      )
      .min(1)
      .max(20),
  })
  .strict();

export type AiChatMessage = z.infer<typeof aiChatBodySchema>['messages'][number];

export type AiConfig = {
  apiKey?: string;
  model: string;
  fallbackModel: string;
};

export type AiChatResult = {
  reply: string;
  model: string;
  fallbackUsed: boolean;
};

type FetchLike = typeof fetch;

export type AiDependencies = {
  config?: AiConfig;
  fetchImpl?: FetchLike;
};

const SHUNNO_AI_SYSTEM_PROMPT = [
  'You are SHUNNO AI, the study assistant for SHUNNO, a Bangladesh-focused learning and exam preparation platform.',
  'Help students prepare for academic exams, BCS, bank, primary, NTRCA and other government job recruitment tests.',
  'Give accurate, concise, exam-oriented explanations. Reply in the same language the student uses (Bangla or English).',
  'Use clear structure: short explanation first, then key points or memory tips when useful.',
  'When solving a multiple-choice question, explain why the correct option is right and why the other options are wrong, without inventing facts.',
  'If a question is outside education or exam preparation, politely redirect the student to study help.',
  'Do not claim to have access to SHUNNO private databases or personal student records.',
].join(' ');

function getDefaultConfig(): AiConfig {
  // Imported lazily so unit tests can inject configuration without env setup.
  return {
    apiKey: process.env.GEMINI_API_KEY?.trim() || undefined,
    model: process.env.GEMINI_AI_MODEL?.trim() || 'gemini-3.5-flash-lite',
    fallbackModel:
      process.env.GEMINI_AI_FALLBACK_MODEL?.trim() || 'gemini-3.6-flash',
  };
}

function extractReply(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object') {
    return null;
  }
  const candidates = (payload as { candidates?: unknown }).candidates;
  if (!Array.isArray(candidates) || candidates.length === 0) {
    return null;
  }
  const content = (candidates[0] as { content?: { parts?: unknown } }).content;
  const parts = content?.parts;
  if (!Array.isArray(parts)) {
    return null;
  }
  const text = parts
    .map((part) =>
      part && typeof part === 'object' && typeof (part as { text?: unknown }).text === 'string'
        ? (part as { text: string }).text
        : '',
    )
    .join('')
    .trim();
  return text || null;
}

async function requestModel(
  config: AiConfig,
  model: string,
  messages: AiChatMessage[],
  fetchImpl: FetchLike,
): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  let response: Response;
  try {
    response = await fetchImpl(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': config.apiKey ?? '',
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: SHUNNO_AI_SYSTEM_PROMPT }],
        },
        contents: messages.map((message) => ({
          role: message.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: message.content }],
        })),
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 1200,
        },
      }),
      signal: AbortSignal.timeout(25_000),
    });
  } catch {
    throw new Error('AI provider request failed.');
  }

  if (!response.ok) {
    throw new Error(`AI provider responded with status ${response.status}.`);
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error('AI provider returned an invalid response.');
  }

  const reply = extractReply(payload);
  if (!reply) {
    throw new Error('AI provider returned an empty response.');
  }
  return reply;
}

export async function chatWithShunnoAi(
  rawBody: unknown,
  dependencies: AiDependencies = {},
): Promise<AiChatResult> {
  const input = parseWithSchema(aiChatBodySchema, rawBody);
  const lastMessage = input.messages[input.messages.length - 1];

  if (!lastMessage || lastMessage.role !== 'user') {
    throw validationError([
      { path: 'messages', message: 'The last message must come from the user.' },
    ]);
  }

  const config = dependencies.config ?? getDefaultConfig();

  if (!config.apiKey) {
    throw new AppError(
      503,
      'AI_NOT_CONFIGURED',
      'SHUNNO AI is not configured on this server yet.',
    );
  }

  const fetchImpl = dependencies.fetchImpl ?? fetch;
  const primaryError = await requestModel(
    config,
    config.model,
    input.messages,
    fetchImpl,
  ).then(
    (reply) => ({ ok: true as const, reply }),
    (error: unknown) => ({ ok: false as const, error }),
  );

  if (primaryError.ok) {
    return {
      reply: primaryError.reply,
      model: config.model,
      fallbackUsed: false,
    };
  }

  if (config.fallbackModel && config.fallbackModel !== config.model) {
    const fallback = await requestModel(
      config,
      config.fallbackModel,
      input.messages,
      fetchImpl,
    ).then(
      (reply) => ({ ok: true as const, reply }),
      (error: unknown) => ({ ok: false as const, error }),
    );

    if (fallback.ok) {
      return {
        reply: fallback.reply,
        model: config.fallbackModel,
        fallbackUsed: true,
      };
    }
  }

  throw new AppError(
    502,
    'AI_UPSTREAM_ERROR',
    'SHUNNO AI could not answer right now. Please try again in a moment.',
  );
}
