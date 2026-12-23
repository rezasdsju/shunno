import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { chatWithShunnoAi } from '../src/modules/ai/ai.service.js';
import { AppError } from '../src/shared/errors.js';

function createProviderResponse(text: string) {
  return new Response(
    JSON.stringify({
      candidates: [{ content: { parts: [{ text }] } }],
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } },
  );
}

describe('SHUNNO AI chat', () => {
  it('uses the primary Gemini model and returns the reply', async () => {
    const result = await chatWithShunnoAi(
      { messages: [{ role: 'user', content: 'Explain idioms.' }] },
      {
        config: {
          apiKey: 'test-key',
          model: 'primary-model',
          fallbackModel: 'fallback-model',
        },
        fetchImpl: async () => createProviderResponse('Here is the answer.'),
      },
    );

    assert.equal(result.reply, 'Here is the answer.');
    assert.equal(result.model, 'primary-model');
    assert.equal(result.fallbackUsed, false);
  });

  it('falls back to the secondary model when the primary fails', async () => {
    const calls: string[] = [];
    const result = await chatWithShunnoAi(
      { messages: [{ role: 'user', content: 'Explain prepositions.' }] },
      {
        config: {
          apiKey: 'test-key',
          model: 'primary-model',
          fallbackModel: 'fallback-model',
        },
        fetchImpl: async (input) => {
          const url = String(input);
          calls.push(url);
          if (url.includes('primary-model')) {
            return new Response('unavailable', { status: 503 });
          }
          return createProviderResponse('Fallback answer.');
        },
      },
    );

    assert.equal(result.reply, 'Fallback answer.');
    assert.equal(result.model, 'fallback-model');
    assert.equal(result.fallbackUsed, true);
    assert.equal(calls.length, 2);
  });

  it('fails safely when unconfigured or when the last message is not a user message', async () => {
    await assert.rejects(
      () =>
        chatWithShunnoAi(
          { messages: [{ role: 'user', content: 'Hello' }] },
          {
            config: { model: 'primary-model', fallbackModel: 'fallback-model' },
          },
        ),
      (error: unknown) =>
        error instanceof AppError && error.code === 'AI_NOT_CONFIGURED',
    );

    await assert.rejects(
      () =>
        chatWithShunnoAi(
          { messages: [{ role: 'assistant', content: 'Hello' }] },
          {
            config: {
              apiKey: 'test-key',
              model: 'primary-model',
              fallbackModel: 'fallback-model',
            },
          },
        ),
      (error: unknown) =>
        error instanceof AppError && error.code === 'VALIDATION_ERROR',
    );
  });
});
