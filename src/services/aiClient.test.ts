import test from 'node:test';
import assert from 'node:assert/strict';
import { AiClientError, parseApiResponsePayload } from './aiClient';

test('parseApiResponsePayload unwraps valid success envelope', () => {
  const data = parseApiResponsePayload<{ recommendations: string[] }>({
    status: 200,
    ok: true,
    contentType: 'application/json; charset=utf-8',
    rawText: JSON.stringify({
      success: true,
      data: { recommendations: ['AI Engineer'] },
    }),
  });
  assert.deepEqual(data, { recommendations: ['AI Engineer'] });
});

test('parseApiResponsePayload throws AiClientError for structured error envelope', () => {
  assert.throws(
    () =>
      parseApiResponsePayload({
        status: 424,
        ok: false,
        contentType: 'application/json',
        rawText: JSON.stringify({
          success: false,
          error: {
            code: 'MODEL_BUSY',
            message: 'Gemini is temporarily experiencing high demand.',
          },
        }),
      }),
    (err: unknown) =>
      err instanceof AiClientError &&
      err.code === 'MODEL_BUSY' &&
      err.status === 424 &&
      err.message.includes('high demand')
  );
});

test('parseApiResponsePayload reports NON_JSON_RESPONSE on HTML warmup/error pages', () => {
  assert.throws(
    () =>
      parseApiResponsePayload({
        status: 503,
        ok: false,
        contentType: 'text/html',
        rawText: '<!doctype html><html><body>Service warming up</body></html>',
      }),
    (err: unknown) =>
      err instanceof AiClientError &&
      err.code === 'NON_JSON_RESPONSE' &&
      err.status === 503 &&
      err.message.includes('HTML page instead of JSON')
  );
});

test('parseApiResponsePayload reports MALFORMED_JSON on truncated JSON body', () => {
  assert.throws(
    () =>
      parseApiResponsePayload({
        status: 200,
        ok: true,
        contentType: 'application/json',
        rawText: '{"success": true, "data": {',
      }),
    (err: unknown) =>
      err instanceof AiClientError &&
      err.code === 'MALFORMED_JSON' &&
      err.message.includes('malformed JSON')
  );
});
